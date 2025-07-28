import bcrypt from "bcryptjs";
import crypto from "crypto";
import nodemailer from "nodemailer";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import type { Express, RequestHandler } from "express";
import { storage } from "./storage";
import type { User } from "@shared/schema";

// Email service configuration
const createEmailTransporter = () => {
  // For development, use Ethereal Email (fake SMTP service)
  // In production, you would configure with a real SMTP service like SendGrid, Mailgun, etc.
  // Use environment variables for SMTP configuration
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('SMTP configuration is incomplete');
  }

  // Use smtp.webspace.bz instead of mail.webspace.bz for TLS certificate compatibility
  const host = process.env.SMTP_HOST === 'mail.webspace.bz' ? 'smtp.webspace.bz' : process.env.SMTP_HOST;
  
  return nodemailer.createTransport({
    host: host,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    tls: {
      rejectUnauthorized: true
    }
  });
};

// Password hashing utilities
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 12;
  return await bcrypt.hash(password, saltRounds);
};

export const verifyPassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  return await bcrypt.compare(password, hashedPassword);
};

// Token generation
export const generateVerificationToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export const generateResetToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

// Email sending functions
export const sendVerificationEmail = async (email: string, token: string): Promise<void> => {
  const transporter = createEmailTransporter();
  
  // Use the Replit domain if APP_URL is not set
  const baseUrl = process.env.APP_URL || `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}` || 'http://localhost:5000';
  const verificationUrl = `${baseUrl}/verify-email?token=${token}`;
  
  const mailOptions = {
    from: process.env.FROM_EMAIL || '"Your App" <noreply@yourapp.com>',
    to: email,
    subject: "Verify your email address",
    html: `
      <h2>Welcome! Please verify your email address</h2>
      <p>Click the link below to verify your email address:</p>
      <a href="${verificationUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
      <p>If the button doesn't work, copy and paste this link into your browser:</p>
      <p>${verificationUrl}</p>
      <p>This link will expire in 24 hours.</p>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Verification email sent to ${email}`);
  } catch (error) {
    console.error("Error sending verification email:", error);
    // In development, don't throw error to allow testing without real email
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Failed to send verification email');
    }
  }
};

export const sendPasswordResetEmail = async (email: string, token: string): Promise<void> => {
  const transporter = createEmailTransporter();
  
  // Use the Replit domain if APP_URL is not set
  const baseUrl = process.env.APP_URL || `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}` || 'http://localhost:5000';
  const resetUrl = `${baseUrl}/reset-password?token=${token}`;
  
  const mailOptions = {
    from: process.env.FROM_EMAIL || '"Your App" <noreply@yourapp.com>',
    to: email,
    subject: "Reset your password",
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetUrl}" style="background-color: #dc3545; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
      <p>If the button doesn't work, copy and paste this link into your browser:</p>
      <p>${resetUrl}</p>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request this reset, please ignore this email.</p>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
  } catch (error) {
    console.error("Error sending password reset email:", error);
    // In development, don't throw error to allow testing without real email
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Failed to send password reset email');
    }
  }
};

// Passport local strategy for email/password authentication
export const setupEmailAuth = (app: Express) => {
  // Local strategy for email/password login
  passport.use(
    new LocalStrategy(
      {
        usernameField: 'email',
        passwordField: 'password',
      },
      async (email: string, password: string, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          
          if (!user) {
            return done(null, false, { message: 'No account found with this email address.' });
          }

          if (user.authProvider !== 'email') {
            return done(null, false, { message: 'This email is associated with a different login method.' });
          }

          if (!user.emailVerified) {
            return done(null, false, { message: 'Please verify your email address before logging in.' });
          }

          if (!user.passwordHash) {
            return done(null, false, { message: 'Invalid account configuration.' });
          }

          const isValidPassword = await verifyPassword(password, user.passwordHash);
          
          if (!isValidPassword) {
            return done(null, false, { message: 'Incorrect password.' });
          }

          // Create session object similar to Replit Auth
          const sessionUser = {
            id: user.id,
            email: user.email,
            authProvider: 'email',
            claims: {
              sub: user.id,
              email: user.email,
              first_name: user.firstName,
              last_name: user.lastName,
              profile_image_url: user.profileImageUrl,
            }
          };

          return done(null, sessionUser);
        } catch (error) {
          console.error('Error during authentication:', error);
          return done(error);
        }
      }
    )
  );
};

// Middleware to check if user is authenticated (works for both Replit and email auth)
export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = req.user as any;
  
  // For Replit Auth users, check token expiration
  if (user.expires_at) {
    const now = Math.floor(Date.now() / 1000);
    if (now > user.expires_at) {
      return res.status(401).json({ message: "Token expired" });
    }
  }

  // For both auth types, user is valid
  next();
};

// Helper to get user ID from request (works for both auth types)
export const getUserIdFromRequest = (req: any): string => {
  const user = req.user;
  if (user.claims?.sub) {
    // Replit Auth user
    return user.claims.sub;
  } else if (user.id) {
    // Email Auth user
    return user.id;
  }
  throw new Error('Unable to determine user ID');
};