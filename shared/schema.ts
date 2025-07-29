import { pgTable, text, serial, real, timestamp, boolean, integer, varchar, jsonb, index, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sql } from 'drizzle-orm';

// Items table for discoverable content (includes both regular items and user items)
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  wikipediaUrl: text("wikipedia_url"),
  barcode: text("barcode"), // For scanned products
  isUser: boolean("is_user").default(false), // Flag to identify user items
  userId: varchar("user_id"), // Reference to user ID for user items
  views: integer("views").default(0), // Track item views
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User ratings table for items
export const userRatings = pgTable("user_ratings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  itemId: integer("item_id").notNull(),
  rating: real("rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  passwordHash: varchar("password_hash"), // For email-based authentication
  emailVerified: boolean("email_verified").default(false), // Email verification status
  emailVerificationToken: varchar("email_verification_token"), // For email verification
  resetPasswordToken: varchar("reset_password_token"), // For password reset
  resetPasswordExpires: timestamp("reset_password_expires"), // Password reset expiration
  authProvider: varchar("auth_provider").default('replit'), // 'replit' or 'email'
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  dateOfBirth: varchar("date_of_birth"), // YYYY-MM-DD format
  profileImageUrl: varchar("profile_image_url"),
  profileImages: jsonb("profile_images").$type<string[]>().default(sql`'[]'::jsonb`), // Array of image URLs
  gender: varchar("gender"), // 'male', 'female', 'divers'
  lookingFor: varchar("looking_for").default('everyone'), // 'everyone', 'men', 'women'
  location: varchar("location"), // User's city/location
  latitude: real("latitude"), // User's latitude
  longitude: real("longitude"), // User's longitude
  distanceLimit: integer("distance_limit").default(50), // Distance limit in km (10-100)
  minAge: integer("min_age").default(18), // Minimum age preference
  maxAge: integer("max_age").default(100), // Maximum age preference
  showLocation: boolean("show_location").default(true), // Privacy setting for location display
  isAI: boolean("is_ai").default(false), // Mark AI-generated users
  progressResetAt: timestamp("progress_reset_at"), // When user last reset progress for new matches
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User-to-user ratings table
export const userToUserRatings = pgTable("user_to_user_ratings", {
  id: serial("id").primaryKey(),
  raterId: varchar("rater_id").notNull(), // The user giving the rating
  ratedUserId: varchar("rated_user_id").notNull(), // The user being rated
  rating: real("rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Follows table for user following relationships
export const follows = pgTable("follows", {
  id: serial("id").primaryKey(),
  followerId: varchar("follower_id").notNull(), // The user doing the following
  followedItemId: integer("followed_item_id").notNull(), // The item being followed
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Chats table for user-to-user conversations
export const chats = pgTable("chats", {
  id: serial("id").primaryKey(),
  user1Id: varchar("user1_id").notNull(), // First user in chat
  user2Id: varchar("user2_id").notNull(), // Second user in chat
  suggestedTopic: text("suggested_topic"), // AI-generated conversation starter
  lastMessageAt: timestamp("last_message_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Chat messages table
export const chatMessages = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  chatId: integer("chat_id").notNull(),
  senderId: varchar("sender_id").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Blocked users table
export const blockedUsers = pgTable("blocked_users", {
  id: serial("id").primaryKey(),
  blockerId: varchar("blocker_id").notNull(), // The user doing the blocking
  blockedUserId: varchar("blocked_user_id").notNull(), // The user being blocked
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Stable matches table to store compatibility percentages
export const matches = pgTable("matches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user1Id: varchar("user1_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  user2Id: varchar("user2_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  compatibilityPercentage: integer("compatibility_percentage").notNull(),
  sharedRatings: integer("shared_ratings").notNull(),
  commonItems: jsonb("common_items").notNull().$type<Array<{
    id: number;
    name: string;
    userRating: number;
    matchRating: number;
  }>>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("matches_user1_idx").on(table.user1Id),
  index("matches_user2_idx").on(table.user2Id),
  index("matches_users_idx").on(table.user1Id, table.user2Id),
  // Add unique constraint for user pairs to prevent duplicates
  unique("unique_user_pair").on(table.user1Id, table.user2Id),
]);

export const insertItemSchema = createInsertSchema(items).omit({
  id: true,
  createdAt: true,
});

export const insertUserRatingSchema = createInsertSchema(userRatings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateUserRatingSchema = createInsertSchema(userRatings).omit({
  id: true,
  itemId: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string(),
});

export const updateUserProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  lookingFor: z.string().optional(),
  location: z.string().optional(),
  distanceLimit: z.number().optional(),
  minAge: z.number().optional(),
  maxAge: z.number().optional(),
  profileImageUrl: z.string().optional(),
  profileImages: z.array(z.string()).max(7, "Maximum 7 images allowed").optional(),
});

// Email registration schema
export const emailRegistrationSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters long")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Password must contain at least one lowercase letter, one uppercase letter, and one number"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
});

// Email login schema
export const emailLoginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

// Password reset request schema
export const passwordResetRequestSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

// Password reset schema
export const passwordResetSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters long")
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Password must contain at least one lowercase letter, one uppercase letter, and one number"),
});

// Email verification schema
export const emailVerificationSchema = z.object({
  token: z.string().min(1, "Verification token is required"),
});

export const insertUserToUserRatingSchema = createInsertSchema(userToUserRatings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateUserToUserRatingSchema = createInsertSchema(userToUserRatings).omit({
  id: true,
  raterId: true,
  ratedUserId: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export const insertFollowSchema = createInsertSchema(follows).omit({
  id: true,
  createdAt: true,
});

export const insertChatSchema = createInsertSchema(chats).omit({
  id: true,
  lastMessageAt: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

export const insertBlockedUserSchema = createInsertSchema(blockedUsers).omit({
  id: true,
  createdAt: true,
});

export type Item = typeof items.$inferSelect;
export type UserRating = typeof userRatings.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserToUserRating = typeof userToUserRatings.$inferSelect;
export type Follow = typeof follows.$inferSelect;
export type Chat = typeof chats.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type BlockedUser = typeof blockedUsers.$inferSelect;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type InsertUserRating = z.infer<typeof insertUserRatingSchema>;
export type UpdateUserRating = z.infer<typeof updateUserRatingSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type InsertUserToUserRating = z.infer<typeof insertUserToUserRatingSchema>;
export type UpdateUserToUserRating = z.infer<typeof updateUserToUserRatingSchema>;
export type InsertFollow = z.infer<typeof insertFollowSchema>;
export type InsertChat = z.infer<typeof insertChatSchema>;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type InsertBlockedUser = z.infer<typeof insertBlockedUserSchema>;

export const feedback = pgTable("feedback", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id", { length: 255 }).notNull().references(() => users.id),
  category: varchar("category", { length: 50 }).notNull(),
  subject: varchar("subject", { length: 200 }).notNull(),
  message: text("message").notNull(),
  userEmail: varchar("user_email", { length: 255 }).notNull(),
  userName: varchar("user_name", { length: 255 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const feedbackRelations = relations(feedback, ({ one }) => ({
  user: one(users, {
    fields: [feedback.userId],
    references: [users.id],
  }),
}));

export const insertFeedbackSchema = createInsertSchema(feedback).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Feedback = typeof feedback.$inferSelect;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type Match = typeof matches.$inferSelect;
export type InsertMatch = typeof matches.$inferInsert;

// Combined type for items with user ratings and average rating
export type ItemWithRating = Item & {
  userRating?: UserRating;
  hasRated: boolean;
  averageRating?: number;
  totalRatings?: number;
  isFollowing?: boolean;
  followerCount?: number;
  userLocation?: string; // Location of user (for user items only, when privacy allows)
  showLocation?: boolean; // Privacy setting for location display
  isAI?: boolean; // Whether this is an AI user (for user items)
};

// Combined type for users with their average rating
export type UserWithRating = User & {
  averageRating?: number;
  totalRatings?: number;
  ratedItemsCount?: number;
};

// Combined type for chats with user information
export type ChatWithUsers = Chat & {
  user1: User;
  user2: User;
  lastMessage?: ChatMessage;
  unreadCount?: number;
};
