import type { Express } from "express";
import express from "express";
import passport from "passport";
import { createServer, type Server } from "http";
import { eq, and, desc, asc, ne, like, or, sql } from "drizzle-orm";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, getUserIdFromRequest } from "./replitAuth";
import { 
  insertItemSchema, 
  insertUserRatingSchema, 
  updateUserRatingSchema,
  insertUserToUserRatingSchema,
  updateUserToUserRatingSchema,
  insertFollowSchema,
  insertChatSchema,
  insertChatMessageSchema
} from "@shared/schema";
import { z } from "zod";
import { BarcodeService } from "./barcode-service";
import { WikipediaService } from "./wikipedia-service";
import { GeocodingService } from "./geocoding-service";
import { aiUsersService } from "./ai-users-service";
import multer from "multer";
import path from "path";
import fs from "fs";

// Wikipedia search function
async function searchWikipedia(query: string, maxResults = 10): Promise<any[]> {
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*&srlimit=${maxResults}&srprop=snippet|size|wordcount|timestamp`;
    const response = await fetch(searchUrl);
    
    if (!response.ok) {
      console.error('Wikipedia search failed:', response.status, response.statusText);
      return [];
    }
    
    const data = await response.json();
    
    if (data.query && data.query.search) {
      // Filter out disambiguation pages and link sites
      const filteredResults = data.query.search.filter((result: any) => {
        const title = result.title?.toLowerCase() || '';
        return !title.includes('(disambiguation)') && 
               !title.includes('disambiguation') &&
               !title.includes('list of') &&
               !title.includes('category:') &&
               !title.includes('template:') &&
               !result.snippet?.toLowerCase().includes('may refer to');
      });
      
      const results = await Promise.all(
        filteredResults.map(async (result: any) => {
          const imageUrl = await fetchWikipediaImage(result.title);
          
          // Get better description from page extract
          let description = result.snippet?.replace(/<[^>]*>/g, '') || '';
          
          // Try to get a better description from Wikipedia page extract
          try {
            const pageInfo = await fetch(
              `https://en.wikipedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(result.title)}&prop=extracts&exintro&explaintext&exsentences=3&origin=*`
            );
            if (pageInfo.ok) {
              const pageData = await pageInfo.json();
              const pages = Object.values(pageData.query?.pages || {}) as any[];
              const page = pages[0];
              if (page?.extract) {
                description = page.extract.trim();
              }
            }
          } catch (error) {
            console.log('Failed to get better description for:', result.title);
          }
          
          return {
            id: `wikipedia-${result.pageid}`,
            title: result.title,
            description,
            imageUrl,
            wikipediaUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(result.title.replace(/ /g, '_'))}`
          };
        })
      );
      return results;
    }
    
    return [];
  } catch (error) {
    console.error('Wikipedia search error:', error);
    return [];
  }
}

// Wikipedia image fetch function
async function fetchWikipediaImage(title: string): Promise<string | null> {
  try {
    const imageUrl = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&pithumbsize=300&origin=*`;
    const response = await fetch(imageUrl);
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    if (data.query && data.query.pages) {
      const pages = Object.values(data.query.pages) as any[];
      const page = pages[0];
      if (page && page.thumbnail && page.thumbnail.source) {
        return page.thumbnail.source;
      }
    }
    return null;
  } catch (error) {
    console.error('Wikipedia image fetch failed:', error);
    return null;
  }
}

// Configure multer for file uploads
const storage_multer = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'public/uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const userId = (req as any).user?.claims?.sub;
    const ext = path.extname(file.originalname);
    cb(null, `profile-${userId}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage: storage_multer,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);
  
  // Serve uploaded files
  app.use('/uploads', express.static('public/uploads'));

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // User profile routes
  app.get('/api/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const user = await storage.getCurrentUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user profile:", error);
      res.status(500).json({ message: "Failed to fetch user profile" });
    }
  });

  // Get user profile by ID (public route for viewing profiles)
  app.get("/api/users/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Return public profile data only
      const publicProfile = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImageUrl: user.profileImageUrl,
        profileImages: user.profileImages,
        gender: user.gender,
        location: user.location,
        createdAt: user.createdAt
      };
      
      res.json(publicProfile);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.patch('/api/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { firstName, lastName, dateOfBirth, gender, lookingFor, location, distanceLimit, minAge, maxAge, showLocation } = req.body;
      
      // Validate input
      if (!firstName?.trim() || !lastName?.trim()) {
        return res.status(400).json({ message: "First name and last name are required" });
      }
      
      // Validate date of birth
      if (dateOfBirth) {
        const birthDate = new Date(dateOfBirth);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        
        if (age < 18) {
          return res.status(400).json({ message: "You must be at least 18 years old to use this app" });
        }
        
        if (birthDate > today) {
          return res.status(400).json({ message: "Date of birth cannot be in the future" });
        }
      }
      
      // Validate gender if provided
      if (gender && !['male', 'female', 'divers'].includes(gender)) {
        return res.status(400).json({ message: "Invalid gender value" });
      }
      
      // Validate lookingFor if provided
      if (lookingFor && !['everyone', 'men', 'women'].includes(lookingFor)) {
        return res.status(400).json({ message: "Invalid lookingFor value" });
      }
      
      // Validate distance limit if provided
      if (distanceLimit !== undefined && (distanceLimit < 10 || (distanceLimit > 100 && distanceLimit !== 999999))) {
        return res.status(400).json({ message: "Distance limit must be between 10 and 100 km or worldwide" });
      }
      
      // Validate age range if provided
      if (minAge !== undefined && (minAge < 18 || minAge > 100)) {
        return res.status(400).json({ message: "Minimum age must be between 18 and 100" });
      }
      if (maxAge !== undefined && (maxAge < 18 || maxAge > 100)) {
        return res.status(400).json({ message: "Maximum age must be between 18 and 100" });
      }
      if (minAge !== undefined && maxAge !== undefined && minAge > maxAge) {
        return res.status(400).json({ message: "Minimum age cannot be greater than maximum age" });
      }
      
      const updateData: any = { 
        firstName: firstName.trim(), 
        lastName: lastName.trim() 
      };
      
      // Add optional fields if provided
      if (dateOfBirth !== undefined) {
        updateData.dateOfBirth = dateOfBirth;
      }
      if (gender !== undefined) {
        updateData.gender = gender;
      }
      if (lookingFor !== undefined) {
        updateData.lookingFor = lookingFor;
      }
      if (location !== undefined) {
        updateData.location = location.trim();
        
        // Geocode the location to get coordinates
        if (location.trim()) {
          try {
            const geocodeResult = await GeocodingService.geocodeLocation(location.trim());
            if (geocodeResult.isValid) {
              updateData.latitude = geocodeResult.latitude;
              updateData.longitude = geocodeResult.longitude;
              // Update location with the standardized name from geocoding
              updateData.location = geocodeResult.displayName;
            } else {
              return res.status(400).json({ 
                message: "Location not found. Please enter a valid city, country, or address." 
              });
            }
          } catch (error) {
            console.error("Geocoding error:", error);
            return res.status(400).json({ 
              message: "Unable to validate location. Please check your internet connection and try again." 
            });
          }
        }
      }
      if (distanceLimit !== undefined) {
        updateData.distanceLimit = distanceLimit;
      }
      if (minAge !== undefined) {
        updateData.minAge = minAge;
      }
      if (maxAge !== undefined) {
        updateData.maxAge = maxAge;
      }
      if (showLocation !== undefined) {
        updateData.showLocation = showLocation;
      }
      
      const updatedUser = await storage.updateUser(userId, updateData);
      
      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating user profile:", error);
      res.status(500).json({ message: "Failed to update user profile" });
    }
  });

  // Upload multiple profile images
  app.post('/api/user/upload-profile-images', isAuthenticated, upload.array('profileImages', 7), async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      
      if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
        return res.status(400).json({ message: "No image files provided" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get current profile images or initialize empty array
      const currentImages = user.profileImages || [];
      
      // Check if adding new images would exceed the limit
      if (currentImages.length + req.files.length > 7) {
        return res.status(400).json({ 
          message: `Cannot upload ${req.files.length} images. Maximum 7 images allowed. You currently have ${currentImages.length} images.` 
        });
      }
      
      // Create URLs for new images
      const newImageUrls = req.files.map((file: any) => `/uploads/${file.filename}`);
      
      // Combine current images with new ones
      const updatedImages = [...currentImages, ...newImageUrls];
      
      // Update user with new profile images array
      const updatedUser = await storage.updateUser(userId, { 
        profileImages: updatedImages,
        profileImageUrl: updatedImages[0] // Keep first image as main profile image for backward compatibility
      });
      
      res.json({ 
        profileImages: updatedImages,
        message: `${req.files.length} profile image(s) uploaded successfully` 
      });
    } catch (error) {
      console.error("Error uploading profile images:", error);
      res.status(500).json({ message: "Failed to upload profile images" });
    }
  });

  // Delete specific profile image
  app.delete('/api/user/profile-image/:index', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const imageIndex = parseInt(req.params.index);
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const currentImages = user.profileImages || [];
      
      if (imageIndex < 0 || imageIndex >= currentImages.length) {
        return res.status(400).json({ message: "Invalid image index" });
      }
      
      const imageToDelete = currentImages[imageIndex];
      
      // Delete the image file if it exists
      if (imageToDelete && imageToDelete.startsWith('/uploads/')) {
        const filePath = path.join('public', imageToDelete);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      
      // Remove image from array
      const updatedImages = currentImages.filter((_, index) => index !== imageIndex);
      
      // Update user with new profile images array
      const updatedUser = await storage.updateUser(userId, { 
        profileImages: updatedImages,
        profileImageUrl: updatedImages.length > 0 ? updatedImages[0] : null // Update main profile image
      });
      
      res.json({ 
        profileImages: updatedImages,
        message: "Profile image deleted successfully" 
      });
    } catch (error) {
      console.error("Error deleting profile image:", error);
      res.status(500).json({ message: "Failed to delete profile image" });
    }
  });

  // Reorder profile images
  app.patch('/api/user/profile-images/reorder', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { imageOrder } = req.body;
      
      if (!Array.isArray(imageOrder)) {
        return res.status(400).json({ message: "Image order must be an array" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const currentImages = user.profileImages || [];
      
      // Validate that all current images are included in the new order
      if (imageOrder.length !== currentImages.length || 
          !imageOrder.every(url => currentImages.includes(url))) {
        return res.status(400).json({ message: "Invalid image order" });
      }
      
      // Update user with new image order
      const updatedUser = await storage.updateUser(userId, { 
        profileImages: imageOrder,
        profileImageUrl: imageOrder.length > 0 ? imageOrder[0] : null // Update main profile image
      });
      
      res.json({ 
        profileImages: imageOrder,
        message: "Profile images reordered successfully" 
      });
    } catch (error) {
      console.error("Error reordering profile images:", error);
      res.status(500).json({ message: "Failed to reorder profile images" });
    }
  });

  app.delete('/api/user/profile-image', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Delete the old image file if it exists
      if (user.profileImageUrl && user.profileImageUrl.startsWith('/uploads/')) {
        const filePath = path.join('public', user.profileImageUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      
      // Update user to remove profile image URL
      const updatedUser = await storage.updateUser(userId, { profileImageUrl: null });
      
      res.json({ message: "Profile image deleted successfully" });
    } catch (error) {
      console.error("Error deleting profile image:", error);
      res.status(500).json({ message: "Failed to delete profile image" });
    }
  });

  // Delete user account completely
  app.delete('/api/user/account', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Delete profile image file if it exists
      if (user.profileImageUrl && user.profileImageUrl.startsWith('/uploads/')) {
        const filePath = path.join('public', user.profileImageUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      
      // Delete all user data
      await storage.deleteUser(userId);
      
      // Clear the session
      req.session.destroy((err: any) => {
        if (err) {
          console.error('Error destroying session:', err);
        }
      });
      
      res.json({ message: "Account deleted successfully" });
    } catch (error) {
      console.error("Error deleting user account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Feedback submission endpoint
  app.post('/api/feedback', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { category, subject, message } = req.body;
      
      // Validate input
      if (!category || !subject?.trim() || !message?.trim()) {
        return res.status(400).json({ message: "Category, subject, and message are required" });
      }
      
      if (message.trim().length < 10) {
        return res.status(400).json({ message: "Message must be at least 10 characters long" });
      }
      
      // Get user info for context
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Create feedback record
      const feedback = await storage.createFeedback({
        userId,
        category: category.trim(),
        subject: subject.trim(),
        message: message.trim(),
        userEmail: user.email || '',
        userName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Anonymous'
      });
      
      // Log feedback for development (in production, this would be stored in database)
      console.log('New feedback received:', {
        id: feedback.id,
        from: feedback.userName,
        email: feedback.userEmail,
        category: feedback.category,
        subject: feedback.subject,
        message: feedback.message,
        timestamp: feedback.createdAt
      });
      
      res.json({ 
        message: "Feedback submitted successfully",
        feedbackId: feedback.id
      });
    } catch (error) {
      console.error("Error submitting feedback:", error);
      res.status(500).json({ message: "Failed to submit feedback" });
    }
  });

  // Anonymous report submission endpoint
  app.post('/api/reports', async (req: any, res) => {
    try {
      const { subject, commentary } = req.body;
      
      // Validate input
      if (!subject?.trim() || !commentary?.trim()) {
        return res.status(400).json({ message: "Subject and commentary are required" });
      }
      
      if (commentary.trim().length < 10) {
        return res.status(400).json({ message: "Commentary must be at least 10 characters long" });
      }
      
      // Create anonymous report record
      const reportId = Date.now();
      const report = {
        id: reportId,
        subject: subject.trim(),
        commentary: commentary.trim(),
        timestamp: new Date(),
        type: 'anonymous_report'
      };
      
      // Log report for moderation team (in production, this would be stored in database)
      console.log('Anonymous report received:', {
        id: report.id,
        subject: report.subject,
        commentary: report.commentary,
        timestamp: report.timestamp,
        type: report.type
      });
      
      res.json({
        message: "Report submitted successfully",
        reportId: report.id
      });
    } catch (error) {
      console.error("Error submitting report:", error);
      res.status(500).json({ message: "Failed to submit report" });
    }
  });

  // Get all items with user ratings (optimized with caching)
  app.get("/api/items", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const filter = req.query.filter as string;
      const sort = req.query.sort as string;
      const search = req.query.search as string;
      const random = req.query.random === 'true';

      // Set cache headers for better performance
      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
      res.set('ETag', `"items-${userId}-${Date.now()}"`.slice(0, 32));

      let items;
      
      if (random) {
        // Get random items
        items = await storage.getRandomItems(15);
        // Convert to ItemWithRating format by checking user ratings
        items = await Promise.all(
          items.map(async (item) => {
            const itemsWithRatings = await storage.getItemsWithRatings(userId);
            const itemWithRating = itemsWithRatings.find(i => i.id === item.id);
            return itemWithRating || { ...item, hasRated: false };
          })
        );
      } else if (search) {
        // Search items
        items = await storage.searchItems(search);
        // Convert to ItemWithRating format
        items = await Promise.all(
          items.map(async (item) => {
            const itemsWithRatings = await storage.getItemsWithRatings(userId);
            const itemWithRating = itemsWithRatings.find(i => i.id === item.id);
            return itemWithRating || { ...item, hasRated: false };
          })
        );
      } else {
        // Get items with ratings based on filter
        if (filter === 'rated') {
          items = await storage.getRatedItems(userId);
        } else {
          items = await storage.getItemsWithRatings(userId);
        }
      }

      // Apply filtering
      if (filter === 'unrated') {
        items = items.filter(item => !item.hasRated);
      } else if (filter === 'users') {
        items = items.filter(item => item.isUser);
      }

      // Apply sorting
      if (sort === 'oldest') {
        items.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      } else if (sort === 'rating-high-low') {
        items.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
      } else if (sort === 'rating-low-high') {
        items.sort((a, b) => (a.averageRating || 0) - (b.averageRating || 0));
      } else if (sort === 'name-a-z') {
        items.sort((a, b) => a.name.localeCompare(b.name));
      } else if (sort === 'name-z-a') {
        items.sort((a, b) => b.name.localeCompare(a.name));
      } else {
        // Default: recent (newest first)
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }



      res.json(items);
    } catch (error) {
      console.error("Error fetching items:", error);
      res.status(500).json({ message: "Failed to fetch items" });
    }
  });

  // Get user's rated items only
  app.get("/api/my-ratings", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const items = await storage.getRatedItems(userId);
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rated items" });
    }
  });

  // Get single item
  app.get("/api/items/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const idParam = req.params.id;
      
      let item: any = undefined;
      let actualItemId: number | undefined = undefined;
      
      // First try to find user item by userId (for user profile pages)
      const userItem = await storage.getUserItem(idParam);
      
      if (userItem) {
        // Found a user item
        item = userItem;
        actualItemId = userItem.id;
      } else {
        // Not a user ID, try as a numeric item ID
        const numericId = parseInt(idParam);
        if (!isNaN(numericId)) {
          item = await storage.getItem(numericId);
          actualItemId = numericId;
        }
      }
      
      if (!item || actualItemId === undefined) {
        return res.status(404).json({ message: "Item not found" });
      }

      // Increment view count
      await storage.incrementItemViews(actualItemId);

      let userRating: any = undefined;
      let averageRating: number | undefined = undefined;
      let totalRatings = 0;

      if (item.isUser && item.userId) {
        // For user items, get user-to-user rating (including self-rating)
        const userToUserRating = await storage.getUserToUserRating(userId, item.userId);
        if (userToUserRating) {
          userRating = {
            id: userToUserRating.id,
            itemId: item.id,
            rating: userToUserRating.rating,
            createdAt: userToUserRating.createdAt,
            updatedAt: userToUserRating.updatedAt
          };
        }

        // Get all user-to-user ratings for this user item to calculate average
        const allUserRatings = await storage.getUserRatingsReceived(item.userId);
        if (allUserRatings.length > 0) {
          const sum = allUserRatings.reduce((acc, rating) => acc + rating.rating, 0);
          averageRating = sum / allUserRatings.length;
          totalRatings = allUserRatings.length;
        }
      } else {
        // For regular items, get regular rating
        userRating = await storage.getUserRating(userId, item.id);

        // Get all ratings for this item to calculate average
        const allRatings = await storage.getUserRatings();
        const itemRatings = allRatings.filter(rating => rating.itemId === item.id);
        if (itemRatings.length > 0) {
          const sum = itemRatings.reduce((acc, rating) => acc + rating.rating, 0);
          averageRating = sum / itemRatings.length;
          totalRatings = itemRatings.length;
        }
      }

      // Check if user is following this item
      const isFollowing = await storage.isUserFollowing(userId, item.id);
      const followerCount = await storage.getFollowerCount(item.id);
      
      // Get user location data for user items (if privacy allows)
      let userLocation: string | undefined = undefined;
      let showLocation: boolean | undefined = undefined;
      let isAI: boolean | undefined = undefined;
      if (item.isUser && item.userId) {
        const userProfile = await storage.getUser(item.userId);
        if (userProfile) {
          showLocation = userProfile.showLocation !== false; // Default to true if undefined
          if (showLocation && userProfile.location) {
            userLocation = userProfile.location;
          }
          isAI = userProfile.isAI || false;
        }
      }
      
      const itemWithRating = {
        ...item,
        userRating,
        hasRated: !!userRating,
        averageRating,
        totalRatings,
        isFollowing,
        followerCount,
        userLocation,
        showLocation,
        isAI
      };

      res.json(itemWithRating);
    } catch (error) {
      console.error("Error fetching item:", error);
      res.status(500).json({ message: "Failed to fetch item" });
    }
  });

  // Rate an item (optimized for speed)
  app.post("/api/items/:id/rate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const itemId = parseInt(req.params.id);
      const { rating } = req.body;
      
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      // Validate rating
      if (typeof rating !== 'number' || rating < 0 || rating > 10) {
        return res.status(400).json({ message: "Rating must be between 0 and 10" });
      }

      // Use optimized rating method for faster processing
      const result = await storage.rateItemOptimized(userId, itemId, rating);
      
      if (!result) {
        return res.status(404).json({ message: "Item not found" });
      }

      res.json(result);
    } catch (error) {
      console.error("Error rating item:", error);
      res.status(500).json({ message: "Failed to rate item" });
    }
  });

  // Delete a rating
  app.delete("/api/items/:id/rate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const itemId = parseInt(req.params.id);
      
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const item = await storage.getItem(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      if (item.isUser && item.userId) {
        // Handle user-to-user rating deletion
        await storage.updateUserToUserRating(userId, item.userId, { rating: 0 });
      } else {
        // Handle regular item rating deletion  
        await storage.updateUserRating(userId, itemId, { rating: 0 });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting rating:", error);
      res.status(500).json({ message: "Failed to delete rating" });
    }
  });

  // Wikipedia search endpoint
  app.get("/api/wikipedia/search", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.query as string;
      if (!query) {
        return res.status(400).json({ message: "Query parameter is required" });
      }

      const results = await searchWikipedia(query, 5);
      res.json(results);
    } catch (error) {
      console.error("Wikipedia search error:", error);
      res.status(500).json({ message: "Failed to search Wikipedia" });
    }
  });

  // Create item from Wikipedia
  // Repair missing images endpoint
  app.post("/api/repair-images", isAuthenticated, async (req, res) => {
    try {
      console.log('Starting image repair process...');
      
      // Get items with missing images
      const itemsWithMissingImages = await storage.getItemsWithMissingImages(20);
      console.log(`Found ${itemsWithMissingImages.length} items with missing images`);
      
      let repaired = 0;
      const failed: string[] = [];
      
      for (const item of itemsWithMissingImages) {
        try {
          console.log(`Attempting to repair image for: ${item.name}`);
          
          // Try to get Wikipedia data for this item
          const wikipediaData = await WikipediaService.enrichItemWithWikipediaData(item.name);
          
          if (wikipediaData?.imageUrl) {
            // Verify the image URL works
            const imageResponse = await fetch(wikipediaData.imageUrl, { method: 'HEAD' });
            if (imageResponse.ok) {
              // Update the item with the image
              await storage.updateItem(item.id, { imageUrl: wikipediaData.imageUrl });
              console.log(`✓ Repaired image for: ${item.name} -> ${wikipediaData.imageUrl}`);
              repaired++;
            } else {
              console.log(`✗ Image URL not accessible for: ${item.name}`);
              failed.push(item.name);
            }
          } else {
            console.log(`✗ No image found for: ${item.name}`);
            failed.push(item.name);
          }
          
          // Small delay to be respectful to Wikipedia API
          await new Promise(resolve => setTimeout(resolve, 200));
          
        } catch (error) {
          console.error(`Error repairing image for ${item.name}:`, error);
          failed.push(item.name);
        }
      }
      
      console.log(`Image repair completed: ${repaired} repaired, ${failed.length} failed`);
      
      res.json({
        repaired,
        failed,
        total: itemsWithMissingImages.length
      });
    } catch (error) {
      console.error("Error in image repair:", error);
      res.status(500).json({ message: "Failed to repair images" });
    }
  });

  app.post("/api/items/from-wikipedia", isAuthenticated, async (req, res) => {
    try {
      const { title, description, imageUrl, wikipediaUrl } = req.body;
      
      if (!title) {
        return res.status(400).json({ message: "Title is required" });
      }

      // Check if item with this name already exists
      const existingItems = await storage.searchItems(title);
      const exactMatch = existingItems.find(item => 
        item.name.toLowerCase().trim() === title.toLowerCase().trim()
      );
      
      if (exactMatch) {
        console.log(`Item "${title}" already exists with ID ${exactMatch.id}, returning existing item`);
        return res.json(exactMatch);
      }

      // Try to get better Wikipedia description if the current one is generic
      let finalDescription = description || '';
      if (!description || description === 'Wikipedia article') {
        try {
          const wikipediaData = await WikipediaService.enrichItemWithWikipediaData(title);
          if (wikipediaData?.description) {
            finalDescription = wikipediaData.description;
          }
        } catch (error) {
          console.log('Could not enhance Wikipedia description:', error);
        }
      }

      const itemData = insertItemSchema.parse({
        name: title,
        description: finalDescription,
        imageUrl: imageUrl || null,
        wikipediaUrl: wikipediaUrl || null,
        isUser: false,
        userId: null
      });

      const newItem = await storage.createItem(itemData);
      res.json(newItem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid item data", errors: error.errors });
      }
      console.error("Error creating item from Wikipedia:", error);
      res.status(500).json({ message: "Failed to create item" });
    }
  });



  // Generate bulk AI users
  app.post("/api/admin/generate-ai-users", isAuthenticated, async (req: any, res) => {
    try {
      const { maleCount = 200, femaleCount = 200 } = req.body;
      
      console.log(`Starting bulk AI user generation: ${maleCount} males, ${femaleCount} females`);
      const result = await aiUsersService.generateBulkAIUsers(maleCount, femaleCount);
      
      res.json({
        message: `Bulk AI user generation completed`,
        created: result.created,
        existing: result.existing,
        total: result.created + result.existing
      });
    } catch (error) {
      console.error("Error generating bulk AI users:", error);
      res.status(500).json({ message: "Failed to generate AI users" });
    }
  });

  // Initialize bulk AI users on startup (public endpoint for testing)
  app.post("/api/init-ai-users", async (req, res) => {
    try {
      console.log("Initializing 400 AI users...");
      const result = await aiUsersService.generateBulkAIUsers(200, 200);
      
      res.json({
        message: "AI users initialization completed",
        created: result.created,
        existing: result.existing,
        total: result.created + result.existing
      });
    } catch (error) {
      console.error("Error initializing AI users:", error);
      res.status(500).json({ message: "Failed to initialize AI users" });
    }
  });

  // Note: Main reset-progress endpoint is below (line ~1810)

  // Follow/unfollow an item
  app.post("/api/items/:id/follow", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const itemId = parseInt(req.params.id);
      
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const item = await storage.getItem(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      const isCurrentlyFollowing = await storage.isUserFollowing(userId, itemId);
      
      if (isCurrentlyFollowing) {
        await storage.unfollowItem(userId, itemId);
      } else {
        await storage.followItem({
          followerId: userId,
          followedItemId: itemId
        });
      }

      const followerCount = await storage.getFollowerCount(itemId);
      
      res.json({ 
        isFollowing: !isCurrentlyFollowing,
        followerCount 
      });
    } catch (error) {
      console.error("Error following/unfollowing item:", error);
      res.status(500).json({ message: "Failed to update follow status" });
    }
  });

  // Location search endpoint for autocomplete
  app.get("/api/location/search", isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query || query.length < 2) {
        return res.json([]);
      }

      const suggestions = await GeocodingService.searchLocations(query, 5);
      res.json(suggestions);
    } catch (error) {
      console.error("Error searching locations:", error);
      res.status(500).json({ message: "Failed to search locations" });
    }
  });

  // Barcode lookup endpoint
  app.get("/api/barcode/:code", isAuthenticated, async (req, res) => {
    try {
      const { code } = req.params;
      
      if (!code || code.length < 6) {
        return res.status(400).json({ message: "Invalid barcode" });
      }

      // Check if item with this barcode already exists
      const existingItem = await storage.findItemByBarcode(code);
      if (existingItem) {
        return res.json({
          exists: true,
          item: existingItem
        });
      }

      // Look up product information
      const productInfo = await BarcodeService.lookupProduct(code);
      
      if (!productInfo) {
        return res.json({
          exists: false,
          message: "Product not found"
        });
      }

      res.json({
        exists: false,
        productInfo
      });
    } catch (error) {
      console.error("Error looking up barcode:", error);
      res.status(500).json({ message: "Failed to lookup barcode" });
    }
  });

  // Repair single item image
  app.post("/api/repair-image/:id", isAuthenticated, async (req: any, res) => {
    try {
      const itemId = parseInt(req.params.id);
      const item = await storage.getItem(itemId);
      
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }
      
      console.log(`Attempting to repair image for: ${item.name}`);
      
      const pageInfoUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.name)}`;
      const response = await fetch(pageInfoUrl);
      
      if (response.ok) {
        const data = await response.json();
        if (data.thumbnail?.source) {
          await storage.updateItem(itemId, { imageUrl: data.thumbnail.source });
          console.log(`✓ Repaired image for: ${item.name}`);
          return res.json({ imageUrl: data.thumbnail.source });
        }
      }
      
      res.status(404).json({ message: "No image found" });
    } catch (error) {
      console.error("Error repairing image:", error);
      res.status(500).json({ message: "Failed to repair image" });
    }
  });

  // Create item from barcode
  app.post("/api/items/from-barcode", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { barcode, name, description, imageUrl } = req.body;
      
      if (!barcode || !name) {
        return res.status(400).json({ message: "Barcode and name are required" });
      }

      // Check if item with this barcode already exists
      const existingItem = await storage.findItemByBarcode(barcode);
      if (existingItem) {
        return res.status(409).json({ 
          message: "Item with this barcode already exists",
          item: existingItem 
        });
      }

      const itemData = insertItemSchema.parse({
        name,
        description: description || '',
        imageUrl: imageUrl || null,
        barcode,
        wikipediaUrl: null,
        isUser: false,
        userId: null
      });

      const newItem = await storage.createItem(itemData);
      
      // Return item with rating structure for immediate display
      const userRating = await storage.getUserRating(userId, newItem.id);
      const isFollowing = await storage.isUserFollowing(userId, newItem.id);
      const followerCount = await storage.getFollowerCount(newItem.id);

      const response = {
        ...newItem,
        userRating,
        hasRated: !!userRating,
        averageRating: undefined,
        totalRatings: 0,
        isFollowing,
        followerCount
      };

      res.json(response);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid item data", errors: error.errors });
      }
      console.error("Error creating item from barcode:", error);
      res.status(500).json({ message: "Failed to create item" });
    }
  });

  // Migrate single profile image to array format
  app.post('/api/user/migrate-profile-image', isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // If user has profileImageUrl but no profileImages array, migrate it
      if (user.profileImageUrl && (!user.profileImages || user.profileImages.length === 0)) {
        const updatedUser = await storage.updateUser(userId, { 
          profileImages: [user.profileImageUrl]
        });
        
        res.json({ 
          profileImages: [user.profileImageUrl],
          message: "Profile image migrated successfully" 
        });
      } else {
        res.json({ 
          profileImages: user.profileImages || [],
          message: "No migration needed" 
        });
      }
    } catch (error) {
      console.error("Error migrating profile image:", error);
      res.status(500).json({ message: "Failed to migrate profile image" });
    }
  });

  // Get user matches based on rating similarity
  app.get("/api/matches", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const currentUser = await storage.getUser(userId);
      
      if (!currentUser) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if user recently reset progress to prevent caching
      const progressResetAt = currentUser.progressResetAt;
      const recentlyReset = progressResetAt && (Date.now() - new Date(progressResetAt).getTime()) < 60000; // 1 minute
      
      // Prevent caching for recently reset users
      if (recentlyReset) {
        res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
      }

      // Get all users except current user
      const allUsers = await storage.getAllUsers();
      const otherUsers = allUsers.filter(user => user.id !== userId);
      
      // Get blocked users to exclude from matches
      const blockedUsers = await storage.getBlockedUsers(userId);
      const blockedUserIds = new Set(blockedUsers.map(block => block.blockedUserId));
      
      // Filter out blocked users and users who have blocked current user
      const eligibleUsers = [];
      for (const user of otherUsers) {
        // Skip if current user has blocked this user
        if (blockedUserIds.has(user.id)) continue;
        
        // Skip if this user has blocked current user
        const isBlockedByUser = await storage.isUserBlocked(user.id, userId);
        if (isBlockedByUser) continue;
        
        // Filter by gender preference (mutual matching)
        if (currentUser.lookingFor && currentUser.lookingFor !== 'everyone') {
          if (currentUser.lookingFor === 'men' && user.gender !== 'male') continue;
          if (currentUser.lookingFor === 'women' && user.gender !== 'female') continue;
        }
        
        // Check if the other user would also be interested in current user
        if (user.lookingFor && user.lookingFor !== 'everyone') {
          if (user.lookingFor === 'men' && currentUser.gender !== 'male') continue;
          if (user.lookingFor === 'women' && currentUser.gender !== 'female') continue;
        }
        
        // Filter by age preference (mutual matching)
        if (currentUser.minAge || currentUser.maxAge) {
          if (!user.dateOfBirth) continue; // Skip users without date of birth
          
          // Calculate user's age
          const birthDate = new Date(user.dateOfBirth);
          const today = new Date();
          let age = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
          }
          
          // Skip if user is outside current user's age preferences
          if (currentUser.minAge && age < currentUser.minAge) continue;
          if (currentUser.maxAge && age > currentUser.maxAge) continue;
        }
        
        // Check if current user fits other user's age preferences
        if ((user.minAge || user.maxAge) && currentUser.dateOfBirth) {
          // Calculate current user's age
          const currentUserBirthDate = new Date(currentUser.dateOfBirth);
          const today = new Date();
          let currentUserAge = today.getFullYear() - currentUserBirthDate.getFullYear();
          const monthDiff = today.getMonth() - currentUserBirthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < currentUserBirthDate.getDate())) {
            currentUserAge--;
          }
          
          // Skip if current user is outside other user's age preferences
          if (user.minAge && currentUserAge < user.minAge) continue;
          if (user.maxAge && currentUserAge > user.maxAge) continue;
        }
        
        // Filter by distance if user has valid coordinates and distance limit is not worldwide
        if (currentUser.latitude && currentUser.longitude && currentUser.distanceLimit && currentUser.distanceLimit !== 999999) {
          // Skip users without valid coordinates
          if (!user.latitude || !user.longitude) {
            continue;
          }
          
          // Calculate distance between users
          const distance = GeocodingService.calculateDistance(
            currentUser.latitude,
            currentUser.longitude,
            user.latitude,
            user.longitude
          );
          
          // Skip if user is beyond distance limit
          if (distance > currentUser.distanceLimit) {
            continue;
          }
        }
        
        eligibleUsers.push(user);
      }

      // If not enough eligible users, add AI users to increase matching options
      if (eligibleUsers.length < 15) {
        console.log(`Only ${eligibleUsers.length} eligible users found, adding AI users...`);
        
        // Ensure AI users exist
        await aiUsersService.ensureAIUsersExist();
        
        let aiUsers = await aiUsersService.getAIUsersForMatching(userId, {
          gender: currentUser.lookingFor === 'everyone' ? undefined : 
                  currentUser.lookingFor === 'men' ? 'male' : 
                  currentUser.lookingFor === 'women' ? 'female' : undefined,
          minAge: currentUser.minAge || 18,
          maxAge: currentUser.maxAge || 100,
          location: currentUser.latitude && currentUser.longitude 
            ? { lat: currentUser.latitude, lng: currentUser.longitude } 
            : undefined,
          distanceLimit: currentUser.distanceLimit || 50
        });
        
        // Shuffle AI users to get different order each time  
        if (aiUsers.length > 0) {
          for (let i = aiUsers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [aiUsers[i], aiUsers[j]] = [aiUsers[j], aiUsers[i]];
          }
        }
        
        // Add AI users to eligible users list
        eligibleUsers.push(...aiUsers);
        console.log(`Added ${aiUsers.length} AI users, total eligible users: ${eligibleUsers.length}`);
      }
      
      // Get current user's ratings
      const currentUserRatings = await storage.getUserRatingsForUser(userId);
      
      // Calculate available matches (5 per 25 ratings)
      const ratedItemsCount = currentUserRatings.length;
      const availableMatches = Math.floor(ratedItemsCount / 25) * 5;
      
      // Check if user recently reset their progress (within last minute)
      // (recentlyReset already declared earlier in function)
      
      // If user recently reset and has 0 ratings, still provide matches from stored data
      if (availableMatches === 0 && !recentlyReset) {
        return res.json([]);
      }
      
      // If user recently reset, provide 5 matches regardless of current rating count
      const targetMatches = recentlyReset ? 5 : Math.min(availableMatches, 5);

      // If recently reset, shuffle eligible users to get different matches
      if (recentlyReset) {
        for (let i = eligibleUsers.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [eligibleUsers[i], eligibleUsers[j]] = [eligibleUsers[j], eligibleUsers[i]];
        }
      }

      // Optimize performance: Limit processing to maximum 50 users for new matches, prioritize newer AI users
      const maxUsersToProcess = recentlyReset ? 50 : 100;
      const usersToProcess = eligibleUsers.slice(0, maxUsersToProcess);
      
      console.log(`Processing ${usersToProcess.length} out of ${eligibleUsers.length} eligible users for performance`);

      // Calculate compatibility with each user - using stored matches for stability
      const userCompatibilities = [];
      
      for (const otherUser of usersToProcess) {
        // If user recently reset, skip stored matches and force fresh calculation
        let existingMatch = null;
        if (!recentlyReset) {
          existingMatch = await storage.getMatchBetweenUsers(userId, otherUser.id);
        }
        
        if (existingMatch) {
          // Use stored compatibility percentage - this ensures stability
          console.log(`Using stored match for ${otherUser.firstName}: ${existingMatch.compatibilityPercentage}%`);
          
          const allUserRatings = await storage.getUserRatingsReceived(otherUser.id);
          let averageRating = null;
          if (allUserRatings.length > 0) {
            const sum = allUserRatings.reduce((acc, rating) => acc + rating.rating, 0);
            averageRating = sum / allUserRatings.length;
          }
          
          userCompatibilities.push({
            id: otherUser.id,
            firstName: otherUser.firstName,
            lastName: otherUser.lastName,
            profileImageUrl: otherUser.profileImageUrl,
            compatibilityPercentage: existingMatch.compatibilityPercentage,
            sharedRatings: existingMatch.sharedRatings,
            averageRating,
            totalRatings: allUserRatings.length,
            isAI: otherUser.isAI || false,
            commonItems: existingMatch.commonItems || []
          });
          
          // Early termination: Stop processing if we have enough matches for better performance
          if (userCompatibilities.length >= targetMatches * 2) {
            console.log(`Early termination: Found ${userCompatibilities.length} matches, stopping processing`);
            break;
          }
          continue;
        }
        
        // If no stored match exists, calculate compatibility and store it
        let otherUserRatings = await storage.getUserRatingsForUser(otherUser.id);
        
        // For AI users without ratings, generate some random ratings for compatibility calculation
        if (otherUserRatings.length === 0 && otherUser.isAI) {
          // Ensure AI users have ratings for conversation starters
          await aiUsersService.generateAIUserRatings(otherUser.id);
          otherUserRatings = await storage.getUserRatingsForUser(otherUser.id);
        }
        
        if (otherUserRatings.length === 0) continue;
        
        // Find common rated items
        const commonItems = [];
        let totalDifference = 0;
        let sharedRatings = 0;
        
        for (const currentRating of currentUserRatings) {
          const otherRating = otherUserRatings.find((r: any) => r.itemId === currentRating.itemId);
          if (otherRating) {
            const difference = Math.abs(currentRating.rating - otherRating.rating);
            totalDifference += difference;
            sharedRatings++;
            
            // Get item details for common items display
            const item = await storage.getItem(currentRating.itemId);
            if (item) {
              commonItems.push({
                id: item.id,
                name: item.name,
                userRating: currentRating.rating,
                matchRating: otherRating.rating
              });
            }
          }
        }
        
        // Only consider users with at least 3 shared ratings
        if (sharedRatings >= 3) {
          // Calculate compatibility percentage (inverse of average difference)
          const averageDifference = totalDifference / sharedRatings;
          let compatibilityPercentage = Math.max(0, Math.round((10 - averageDifference) * 10));
          
          // Add some randomization when recently reset to ensure fresh percentages
          if (recentlyReset) {
            const randomVariation = Math.floor(Math.random() * 21) - 10; // -10 to +10
            compatibilityPercentage = Math.max(10, Math.min(100, compatibilityPercentage + randomVariation));
          }
          
          // Store this match for future stability (but not if recently reset)
          if (!recentlyReset) {
            await storage.createOrUpdateMatch(
              userId, 
              otherUser.id, 
              compatibilityPercentage, 
              sharedRatings, 
              commonItems.sort((a, b) => 
                Math.abs(a.userRating - a.matchRating) - Math.abs(b.userRating - b.matchRating)
              ).slice(0, 5)
            );
          }
          
          // Get user's average rating and total ratings
          const allUserRatings = await storage.getUserRatingsReceived(otherUser.id);
          let averageRating = null;
          if (allUserRatings.length > 0) {
            const sum = allUserRatings.reduce((acc, rating) => acc + rating.rating, 0);
            averageRating = sum / allUserRatings.length;
          }
          
          console.log(`Calculated new match for ${otherUser.firstName}: ${compatibilityPercentage}%`);
          
          userCompatibilities.push({
            id: otherUser.id,
            firstName: otherUser.firstName,
            lastName: otherUser.lastName,
            profileImageUrl: otherUser.profileImageUrl,
            compatibilityPercentage,
            sharedRatings,
            averageRating,
            totalRatings: allUserRatings.length,
            isAI: otherUser.isAI || false,
            commonItems: commonItems.sort((a, b) => 
              Math.abs(a.userRating - a.matchRating) - Math.abs(b.userRating - b.matchRating)
            ).slice(0, 5)
          });
          
          // Early termination: Stop processing if we have enough matches for better performance
          if (userCompatibilities.length >= targetMatches * 2) {
            console.log(`Early termination: Found ${userCompatibilities.length} matches, stopping processing`);
            break;
          }
        }
      }
      


      // Sort by match creation date (newest first) so fresh matches appear on the left
      // Get match creation dates and add them to the compatibility data
      for (const compatibility of userCompatibilities) {
        const match = await storage.getMatchBetweenUsers(userId, compatibility.id);
        compatibility.matchCreatedAt = match?.createdAt || new Date();
      }
      
      const topMatches = userCompatibilities
        .sort((a, b) => new Date(b.matchCreatedAt).getTime() - new Date(a.matchCreatedAt).getTime())
        .slice(0, targetMatches);
      
      console.log(`Returning ${topMatches.length} matches out of ${userCompatibilities.length} calculated (target: ${targetMatches})`);
      res.json(topMatches);
    } catch (error) {
      console.error("Error fetching matches:", error);
      res.status(500).json({ message: "Failed to fetch matches" });
    }
  });

  // Generate conversation starter based on user's ratings
  function generateConversationStarter(currentUser: any, otherUser: any, commonItems: any[], currentUserRatings: any[] = []): string {
    // For AI users, base conversation starters on the real user's ratings
    if (otherUser.isAI && currentUserRatings.length > 0) {
      // Find highly rated items (8-10)
      const highRatedItems = [];
      const lowRatedItems = [];
      
      for (const rating of currentUserRatings) {
        if (rating.rating >= 8) {
          highRatedItems.push(rating);
        } else if (rating.rating <= 3) {
          lowRatedItems.push(rating);
        }
      }
      
      // Get item details for conversation starters
      if (highRatedItems.length > 0) {
        const randomHighRating = highRatedItems[Math.floor(Math.random() * highRatedItems.length)];
        // We need to get the item name - let's return a generic high rating starter for now
        return `Hi! I noticed you've been rating some things really highly. What's something you'd give a perfect 10 and why?`;
      } else if (lowRatedItems.length > 0) {
        return `Hi! I see you're not afraid to give low ratings when something doesn't impress you. What's something that really disappointed you recently?`;
      } else {
        // User has ratings but they're all middle range
        return `Hi! I noticed you're pretty thoughtful with your ratings. What's your process for deciding how to rate something?`;
      }
    }
    
    // For real users, use rating-based logic with shared items
    if (commonItems.length === 0) return "Hi! I noticed we're both active on this app. What's been your favorite discovery so far?";
    
    const similarItems = commonItems.filter(item => Math.abs(item.userRating - item.matchRating) <= 1);
    const differentItems = commonItems.filter(item => Math.abs(item.userRating - item.matchRating) > 3);
    
    if (similarItems.length > 0) {
      const item = similarItems[0];
      return `Hi! I saw we both rated "${item.name}" similarly (you: ${item.matchRating}/10, me: ${item.userRating}/10). What did you think about it?`;
    } else if (differentItems.length > 0) {
      const item = differentItems[0];
      return `Hi! I noticed we had very different opinions on "${item.name}" (you: ${item.matchRating}/10, me: ${item.userRating}/10). I'd love to hear your perspective on it!`;
    } else {
      const item = commonItems[0];
      return `Hi! I see we both rated "${item.name}". What are your thoughts on it?`;
    }
  }

  // Create or get existing chat
  app.post("/api/chats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { otherUserId } = req.body;
      
      if (!otherUserId) {
        return res.status(400).json({ message: "Other user ID is required" });
      }



      // Check if chat already exists
      const existingChat = await storage.getChatBetweenUsers(userId, otherUserId);
      if (existingChat) {
        return res.json(existingChat);
      }

      // Get both users to generate conversation starter
      const [currentUser, otherUser] = await Promise.all([
        storage.getUser(userId),
        storage.getUser(otherUserId)
      ]);

      if (!currentUser || !otherUser) {
        return res.status(404).json({ message: "User not found" });
      }

      // Ensure AI users have ratings for conversation starters
      if (otherUser.isAI) {
        const existingRatings = await storage.getUserRatingsForUser(otherUserId);
        if (existingRatings.length === 0) {
          console.log(`Generating ratings for AI user ${otherUser.firstName}...`);
          await aiUsersService.generateRatingsForExistingAIUser(otherUserId);
        }
      }

      // Get rating data for conversation starter
      const [currentUserRatings, otherUserRatings] = await Promise.all([
        storage.getUserRatingsForUser(userId),
        storage.getUserRatingsForUser(otherUserId)
      ]);

      // Find common items
      const commonItems = [];
      for (const currentRating of currentUserRatings) {
        const otherRating = otherUserRatings.find((r: any) => r.itemId === currentRating.itemId);
        if (otherRating) {
          const item = await storage.getItem(currentRating.itemId);
          if (item) {
            commonItems.push({
              id: item.id,
              name: item.name,
              userRating: currentRating.rating,
              matchRating: otherRating.rating
            });
          }
        }
      }

      // Generate conversation starter
      console.log(`Found ${commonItems.length} common items between ${currentUser.firstName} and ${otherUser.firstName}`);
      if (commonItems.length > 0) {
        console.log('Common items:', commonItems.map(item => `${item.name} (${item.userRating} vs ${item.matchRating})`));
      }
      console.log(`User has ${currentUserRatings.length} total ratings`);
      const suggestedTopic = generateConversationStarter(currentUser, otherUser, commonItems, currentUserRatings);
      console.log(`Generated conversation starter: "${suggestedTopic}"`);

      // Create new chat
      const chatData = insertChatSchema.parse({
        user1Id: userId,
        user2Id: otherUserId,
        suggestedTopic
      });

      const newChat = await storage.createChat(chatData);
      
      // Return chat with user info
      const chatWithUsers = {
        ...newChat,
        user1: currentUser,
        user2: otherUser
      };

      res.json(chatWithUsers);
    } catch (error) {
      console.error("Error creating chat:", error);
      res.status(500).json({ message: "Failed to create chat" });
    }
  });

  // Get chat by ID
  app.get("/api/chats/:chatId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { chatId } = req.params;

      const numericChatId = parseInt(chatId);
      const chat = await storage.getChatById(numericChatId);
      if (!chat) {
        return res.status(404).json({ message: "Chat not found" });
      }

      // Verify user is part of this chat
      if (chat.user1Id !== userId && chat.user2Id !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      // Get chat with user information (handles trial users)
      const chatWithUsers = await storage.getChatBetweenUsers(chat.user1Id, chat.user2Id);
      
      res.json(chatWithUsers);
    } catch (error) {
      console.error("Error fetching chat:", error);
      res.status(500).json({ message: "Failed to fetch chat" });
    }
  });

  // Get chat messages
  app.get("/api/chats/:chatId/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { chatId } = req.params;
      const numericChatId = parseInt(chatId);

      // Verify user has access to this chat
      const chat = await storage.getChatById(numericChatId);
      if (!chat || (chat.user1Id !== userId && chat.user2Id !== userId)) {
        return res.status(403).json({ message: "Access denied" });
      }

      const messages = await storage.getChatMessages(numericChatId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Send message
  app.post("/api/chats/:chatId/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const { chatId } = req.params;
      const { message } = req.body;

      if (!message?.trim()) {
        return res.status(400).json({ message: "Message cannot be empty" });
      }

      const numericChatId = parseInt(chatId);

      // Verify user has access to this chat
      const chat = await storage.getChatById(numericChatId);
      if (!chat || (chat.user1Id !== userId && chat.user2Id !== userId)) {
        return res.status(403).json({ message: "Access denied" });
      }

      const messageData = insertChatMessageSchema.parse({
        chatId: numericChatId,
        senderId: userId,
        message: message.trim()
      });

      const newMessage = await storage.createChatMessage(messageData);
      
      // Update chat's last message timestamp
      await storage.updateChatLastMessage(numericChatId);

      res.json(newMessage);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Get user's chats
  app.get("/api/user/chats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      const chats = await storage.getUserChats(userId);
      
      // Get blocked users to filter out chats
      const blockedUsers = await storage.getBlockedUsers(userId);
      const blockedUserIds = new Set(blockedUsers.map(block => block.blockedUserId));
      
      // Filter out chats with blocked users
      const eligibleChats = [];
      for (const chat of chats) {
        const otherUserId = chat.user1Id === userId ? chat.user2Id : chat.user1Id;
        
        // Skip if current user has blocked the other user
        if (blockedUserIds.has(otherUserId)) continue;
        
        // Skip if the other user has blocked current user
        const isBlockedByUser = await storage.isUserBlocked(otherUserId, userId);
        if (isBlockedByUser) continue;
        
        eligibleChats.push(chat);
      }
      
      const chatsWithUsers = await Promise.all(
        eligibleChats.map(async (chat) => {
          const [user1, user2] = await Promise.all([
            storage.getUser(chat.user1Id),
            storage.getUser(chat.user2Id)
          ]);
          
          // Get last message
          const messages = await storage.getChatMessages(chat.id);
          const lastMessage = messages.length > 0 ? messages[messages.length - 1] : undefined;
          
          return {
            ...chat,
            user1: user1!,
            user2: user2!,
            lastMessage
          };
        })
      );
      
      res.json(chatsWithUsers);
    } catch (error) {
      console.error("Error fetching user chats:", error);
      res.status(500).json({ message: "Failed to fetch chats" });
    }
  });

  // Reset user progress (clear all ratings) and generate new matches
  app.post("/api/user/reset-progress", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      
      // Get current user to check if they have 25+ ratings (100%)
      const currentUser = await storage.getCurrentUser(userId);
      const isAtMaxProgress = (currentUser.ratedItemsCount || 0) >= 25;
      
      // Reset all user ratings and user-to-user ratings
      const updatedUser = await storage.resetUserProgress(userId);
      
      // Note: We preserve existing matches - new ones will be added to the collection
      
      // If user was at max progress, this indicates they're claiming their 5 new matches
      let message = "Progress reset successfully";
      if (isAtMaxProgress) {
        message = "Progress reset successfully! 5 new matches have been generated for you.";
      }
      
      res.json({ 
        success: true, 
        message,
        user: updatedUser,
        wasAtMaxProgress: isAtMaxProgress 
      });
    } catch (error) {
      console.error("Reset progress error:", error);
      res.status(500).json({ message: "Failed to reset progress" });
    }
  });

  // Block user endpoint
  app.post("/api/users/:userId/block", isAuthenticated, async (req: any, res) => {
    try {
      const { userId: blockedUserId } = req.params;
      const blockerId = getUserIdFromRequest(req);

      if (blockerId === blockedUserId) {
        return res.status(400).json({ message: "Cannot block yourself" });
      }

      // Check if already blocked
      const isBlocked = await storage.isUserBlocked(blockerId, blockedUserId);
      if (isBlocked) {
        return res.status(400).json({ message: "User is already blocked" });
      }

      // Block the user
      await storage.blockUser({
        blockerId,
        blockedUserId
      });

      res.json({ message: "User blocked successfully" });
    } catch (error) {
      console.error("Error blocking user:", error);
      res.status(500).json({ message: "Failed to block user" });
    }
  });

  // User cleanup endpoints (admin/system use)
  app.post("/api/admin/cleanup-unverified", async (req, res) => {
    try {
      // Optional security check - you could require admin auth here
      const result = await storage.cleanupUnverifiedUsers();
      res.json({
        message: `Successfully cleaned up ${result.deletedCount} unverified users`,
        deletedCount: result.deletedCount,
        userIds: result.userIds,
        // Add cache invalidation hint for frontend
        invalidateCache: true
      });
    } catch (error) {
      console.error("Error during cleanup:", error);
      res.status(500).json({ message: "Failed to cleanup unverified users" });
    }
  });

  app.post("/api/admin/clear-cache", async (req, res) => {
    try {
      // This endpoint signals frontend to clear all caches
      res.json({
        message: "Cache clear signal sent",
        timestamp: new Date().toISOString(),
        clearAll: true
      });
    } catch (error) {
      console.error("Error sending cache clear signal:", error);
      res.status(500).json({ message: "Failed to send cache clear signal" });
    }
  });

  app.get("/api/admin/unverified-users", async (req, res) => {
    try {
      const hoursParam = req.query.hours as string;
      const hours = hoursParam ? parseInt(hoursParam) : 24;
      const unverifiedUsers = await storage.getUnverifiedUsers(hours);
      
      // Return sanitized user info (no sensitive data)
      const sanitizedUsers = unverifiedUsers.map(user => ({
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        createdAt: user.createdAt,
        authProvider: user.authProvider
      }));
      
      res.json({
        users: sanitizedUsers,
        count: sanitizedUsers.length,
        olderThanHours: hours
      });
    } catch (error) {
      console.error("Error fetching unverified users:", error);
      res.status(500).json({ message: "Failed to fetch unverified users" });
    }
  });

  app.delete("/api/admin/users/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const success = await storage.cleanupUserData(userId);
      
      if (success) {
        res.json({ 
          message: "User and all associated data deleted successfully",
          // Add cache invalidation hint for frontend
          invalidateCache: true
        });
      } else {
        res.status(500).json({ message: "Failed to delete user data" });
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      res.status(500).json({ message: "Failed to delete user" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}