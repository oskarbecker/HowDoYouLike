import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertItemSchema, 
  insertUserRatingSchema, 
  updateUserRatingSchema,
  insertUserToUserRatingSchema,
  updateUserToUserRatingSchema,
  insertFollowSchema
} from "@shared/schema";
import { z } from "zod";
import { BarcodeService } from "./barcode-service";

interface WikipediaSearchResult {
  title: string;
  snippet: string;
  size: number;
  wordcount: number;
  timestamp: string;
  imageUrl?: string;
}

async function searchWikipedia(query: string): Promise<WikipediaSearchResult[]> {
  try {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodedQuery}&format=json&origin=*&srlimit=5&srprop=snippet|size|wordcount|timestamp`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.query && data.query.search) {
      const results = await Promise.all(
        data.query.search.map(async (result: any) => {
          const imageUrl = await getWikipediaImage(result.title);
          return {
            title: result.title,
            snippet: result.snippet.replace(/<[^>]*>/g, ''), // Remove HTML tags
            size: result.size,
            wordcount: result.wordcount,
            timestamp: result.timestamp,
            imageUrl
          };
        })
      );
      return results;
    }
    
    return [];
  } catch (error) {
    console.error('Wikipedia search failed:', error);
    return [];
  }
}

async function getWikipediaImage(title: string): Promise<string | null> {
  try {
    const encodedTitle = encodeURIComponent(title);
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodedTitle}&prop=pageimages&format=json&pithumbsize=300&origin=*`;
    
    const response = await fetch(url);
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

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get all items with user ratings
  app.get("/api/items", isAuthenticated, async (req: any, res) => {
    try {
      const { search, random } = req.query;
      let items;
      
      if (random && typeof random === 'string') {
        const count = parseInt(random) || 10;
        const randomItems = await storage.getRandomItems(count);
        const ratings = await storage.getUserRatings();
        
        items = randomItems.map(item => {
          const userRating = ratings.find(rating => rating.itemId === item.id);
          return {
            ...item,
            userRating,
            hasRated: !!userRating
          };
        });
      } else if (search && typeof search === 'string') {
        const searchResults = await storage.searchItems(search);
        const ratings = await storage.getUserRatings();
        
        items = searchResults.map(item => {
          const userRating = ratings.find(rating => rating.itemId === item.id);
          return {
            ...item,
            userRating,
            hasRated: !!userRating
          };
        });
      } else {
        items = await storage.getItemsWithRatings();
      }
      
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch items" });
    }
  });

  // Get user's rated items only
  app.get("/api/my-ratings", async (req, res) => {
    try {
      const items = await storage.getRatedItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rated items" });
    }
  });

  // Get single item
  app.get("/api/items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      // Increment view count
      await storage.incrementItemViews(id);

      const item = await storage.getItem(id);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      let userRating: any = undefined;
      let averageRating: number | undefined = undefined;
      let totalRatings = 0;

      if (item.isUser && item.userId) {
        // For user items, get user-to-user rating (including self-rating)
        const userToUserRating = await storage.getUserToUserRating(1, item.userId);
        if (userToUserRating) {
          userRating = {
            id: userToUserRating.id,
            itemId: item.id,
            rating: userToUserRating.rating,
            createdAt: userToUserRating.createdAt,
            updatedAt: userToUserRating.updatedAt
          };
        }

        // Get all ratings for this user
        const allUserRatings = await storage.getUserToUserRatings();
        const userRatings = allUserRatings
          .filter((rating: any) => rating.ratedUserId === item.userId)
          .map((rating: any) => rating.rating);
        
        if (userRatings.length > 0) {
          averageRating = userRatings.reduce((sum: number, rating: number) => sum + rating, 0) / userRatings.length;
          totalRatings = userRatings.length;
        }
      } else {
        // For regular items, use regular item ratings
        userRating = await storage.getUserRating(id);
        
        const allRatings = await storage.getUserRatings();
        const itemRatings = allRatings
          .filter(rating => rating.itemId === id)
          .map(rating => rating.rating);
        
        if (itemRatings.length > 0) {
          averageRating = itemRatings.reduce((sum, rating) => sum + rating, 0) / itemRatings.length;
          totalRatings = itemRatings.length;
        }
      }

      // Get follow information
      const isFollowing = await storage.isUserFollowing(1, id);
      const followerCount = await storage.getFollowerCount(id);

      const itemWithRating = {
        ...item,
        userRating,
        hasRated: !!userRating,
        averageRating,
        totalRatings,
        isFollowing,
        followerCount
      };

      res.json(itemWithRating);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch item" });
    }
  });

  // Rate an item (create or update rating)
  app.post("/api/items/:id/rate", async (req, res) => {
    try {
      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const { rating } = req.body;
      if (typeof rating !== 'number' || rating < 0 || rating > 10) {
        return res.status(400).json({ message: "Rating must be a number between 0 and 10" });
      }

      // Check if item exists
      const item = await storage.getItem(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      let userRating;

      // If this is a user item, create/update user-to-user rating
      if (item.isUser && item.userId) {
        const existingUserRating = await storage.getUserToUserRating(1, item.userId);
        
        if (existingUserRating) {
          userRating = await storage.updateUserToUserRating(1, item.userId, { rating });
        } else {
          userRating = await storage.createUserToUserRating({
            raterId: 1,
            ratedUserId: item.userId,
            rating
          });
        }
      } else {
        // Regular item rating
        const existingRating = await storage.getUserRating(itemId);
        
        if (existingRating) {
          userRating = await storage.updateUserRating(itemId, { rating });
        } else {
          userRating = await storage.createUserRating({ itemId, rating });
        }
      }

      res.json(userRating);
    } catch (error) {
      res.status(500).json({ message: "Failed to rate item" });
    }
  });

  // Update an item with new images or data
  app.patch("/api/items/:id", async (req, res) => {
    try {
      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const updates = req.body;
      const updatedItem = await storage.updateItem(itemId, updates);
      
      if (!updatedItem) {
        return res.status(404).json({ message: "Item not found" });
      }

      res.json(updatedItem);
    } catch (error) {
      res.status(500).json({ message: "Failed to update item" });
    }
  });

  // Search Wikipedia
  app.get("/api/wikipedia/search", async (req, res) => {
    try {
      const { query } = req.query;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ message: "Search query is required" });
      }

      const results = await searchWikipedia(query);
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Failed to search Wikipedia" });
    }
  });

  // Create item from Wikipedia
  app.post("/api/items/from-wikipedia", async (req, res) => {
    try {
      const { title, snippet, imageUrl } = req.body;
      
      if (!title || !snippet) {
        return res.status(400).json({ message: "Title and snippet are required" });
      }

      // Check if item already exists
      const existingItems = await storage.searchItems(title);
      const existingItem = existingItems.find(item => 
        item.name.toLowerCase() === title.toLowerCase()
      );

      if (existingItem) {
        return res.status(409).json({ 
          message: "Item already exists", 
          item: existingItem 
        });
      }

      // Create new item
      const newItem = {
        name: title,
        description: snippet,
        imageUrl: imageUrl || null,
        wikipediaUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`
      };

      const validatedData = insertItemSchema.parse(newItem);
      const item = await storage.createItem(validatedData);
      
      // Return item with rating info
      const itemWithRating = {
        ...item,
        userRating: undefined,
        hasRated: false
      };
      
      res.status(201).json(itemWithRating);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create item from Wikipedia" });
    }
  });

  // Get current user with their average rating
  app.get("/api/user", async (req, res) => {
    try {
      const currentUser = await storage.getCurrentUser();
      const ratedItemsCount = await storage.getUserRatedItemsCount();
      res.json({ ...currentUser, ratedItemsCount });
    } catch (error) {
      res.status(500).json({ message: "Failed to get current user" });
    }
  });

  // Reset user progress
  app.post("/api/user/reset-progress", async (req, res) => {
    try {
      const currentUser = await storage.resetUserProgress(1); // Current user is always user 1
      const ratedItemsCount = await storage.getUserRatedItemsCount();
      res.json({ ...currentUser, ratedItemsCount });
    } catch (error) {
      res.status(500).json({ message: "Failed to reset user progress" });
    }
  });

  // Get all users
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to get users" });
    }
  });

  // Reset user progress (clear all ratings)
  app.post("/api/user/reset-progress", async (req, res) => {
    try {
      const userId = 1; // Current user ID in MemStorage
      
      // Reset all user ratings and user-to-user ratings
      await storage.resetUserProgress(userId);
      
      res.json({ success: true, message: "Progress reset successfully" });
    } catch (error) {
      console.error("Reset progress error:", error);
      res.status(500).json({ message: "Failed to reset progress" });
    }
  });

  // Rate a user (create or update user-to-user rating)
  app.post("/api/users/:id/rate", async (req, res) => {
    try {
      const ratedUserId = parseInt(req.params.id);
      if (isNaN(ratedUserId)) {
        return res.status(400).json({ message: "Invalid user ID" });
      }

      const validatedData = insertUserToUserRatingSchema.parse({
        ...req.body,
        ratedUserId,
        raterId: 1 // Current user is always user 1 in our MemStorage
      });

      // Check if user exists
      const user = await storage.getUser(ratedUserId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check if current user has already rated this user
      const existingRating = await storage.getUserToUserRating(1, ratedUserId);
      
      let userRating;
      if (existingRating) {
        // Update existing rating
        userRating = await storage.updateUserToUserRating(1, ratedUserId, { rating: validatedData.rating });
      } else {
        // Create new rating
        userRating = await storage.createUserToUserRating(validatedData);
      }

      res.json(userRating);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to rate user" });
    }
  });

  // Barcode lookup endpoint
  app.get("/api/barcode/:code", async (req, res) => {
    try {
      const { code } = req.params;
      
      if (!code || code.length < 8) {
        return res.status(400).json({ message: "Invalid barcode format" });
      }

      const productInfo = await BarcodeService.lookupProduct(code);
      
      if (!productInfo) {
        return res.status(404).json({ message: "Product not found" });
      }

      res.json(productInfo);
    } catch (error) {
      console.error("Barcode lookup error:", error);
      res.status(500).json({ message: "Failed to lookup barcode" });
    }
  });

  // Create item from barcode scan
  app.post("/api/items/from-barcode", async (req, res) => {
    try {
      const { barcode } = req.body;
      
      if (!barcode) {
        return res.status(400).json({ message: "Barcode is required" });
      }

      // First check if item with this barcode already exists
      const existingItem = await storage.findItemByBarcode(barcode);
      if (existingItem) {
        // Get user rating for existing item
        const userRating = await storage.getUserRating(existingItem.id);
        
        // Get average rating and total ratings for existing item
        const allRatings = await storage.getUserRatings();
        const itemRatings = allRatings
          .filter(rating => rating.itemId === existingItem.id)
          .map(rating => rating.rating);
        
        let averageRating: number | undefined = undefined;
        if (itemRatings.length > 0) {
          averageRating = itemRatings.reduce((sum, rating) => sum + rating, 0) / itemRatings.length;
        }

        const existingItemWithRating = {
          ...existingItem,
          userRating,
          hasRated: !!userRating,
          averageRating,
          totalRatings: itemRatings.length
        };

        return res.json(existingItemWithRating);
      }

      // Lookup product information
      const productInfo = await BarcodeService.lookupProduct(barcode);
      
      if (!productInfo) {
        return res.status(404).json({ message: "Product not found for barcode" });
      }

      // Create description that's more user-friendly
      let description = productInfo.description;
      if (productInfo.category === "Unknown Product") {
        // For unknown products, the description already includes helpful info
        description = productInfo.description;
      } else {
        // For known products, append barcode info
        description = `${productInfo.description} (Barcode: ${barcode})`;
      }

      // Create new item from product info
      const newItem = await storage.createItem({
        name: productInfo.name,
        description: description,
        imageUrl: productInfo.imageUrl || null,
        wikipediaUrl: null,
        isUser: false,
        userId: null
      });

      // Return item with rating info in the expected format
      const itemWithRating = {
        ...newItem,
        userRating: undefined,
        hasRated: false,
        averageRating: undefined,
        totalRatings: 0
      };

      res.json(itemWithRating);
    } catch (error) {
      console.error("Create item from barcode error:", error);
      res.status(500).json({ message: "Failed to create item from barcode" });
    }
  });

  // Fix unknown products by re-looking them up
  app.post("/api/fix-unknown-products", async (req, res) => {
    try {
      const allItems = await storage.getItems();
      const unknownItems = allItems.filter(item => item.name === "Unknown Product");
      const fixedItems = [];

      for (const item of unknownItems) {
        // Extract barcode from description
        const barcodeMatch = item.description?.match(/Barcode: (\d+)/);
        if (barcodeMatch) {
          const barcode = barcodeMatch[1];
          console.log(`Attempting to fix item ${item.id} with barcode ${barcode}`);
          
          // Lookup product info again
          const productInfo = await BarcodeService.lookupProduct(barcode);
          
          if (productInfo && productInfo.category !== "Unknown Product") {
            // Update the item with correct information
            const description = productInfo.category === "Unknown Product" 
              ? productInfo.description 
              : `${productInfo.description} (Barcode: ${barcode})`;

            const updatedItem = await storage.updateItem(item.id, {
              name: productInfo.name,
              description: description,
              imageUrl: productInfo.imageUrl,
            });
            
            if (updatedItem) {
              fixedItems.push(updatedItem);
              console.log(`Fixed item ${item.id}: ${productInfo.name}`);
            }
          }
        }
      }

      res.json({ 
        message: `Fixed ${fixedItems.length} unknown products`,
        fixedItems 
      });
    } catch (error) {
      console.error("Fix unknown products error:", error);
      res.status(500).json({ message: "Failed to fix unknown products" });
    }
  });

  // Test endpoint for barcode scanning
  app.post("/api/test-barcode", async (req, res) => {
    try {
      // Test with a common Coca-Cola barcode
      const testBarcode = "049000050096"; // Coca-Cola Classic 12oz can
      
      const productInfo = await BarcodeService.lookupProduct(testBarcode);
      
      if (productInfo) {
        // Create the test item
        const newItem = await storage.createItem({
          name: productInfo.name,
          description: `${productInfo.description} (Test Barcode: ${testBarcode})`,
          imageUrl: productInfo.imageUrl || null,
          wikipediaUrl: null,
          isUser: false,
          userId: null
        });
        
        res.json({ 
          success: true, 
          barcode: testBarcode, 
          productInfo, 
          createdItem: newItem 
        });
      } else {
        res.json({ 
          success: false, 
          barcode: testBarcode, 
          message: "Product lookup failed, but fallback item would be created" 
        });
      }
    } catch (error) {
      console.error("Test barcode error:", error);
      res.status(500).json({ 
        message: "Test failed", 
        error: error instanceof Error ? error.message : "Unknown error" 
      });
    }
  });

  // Follow/unfollow item
  app.post("/api/items/:id/follow", async (req, res) => {
    try {
      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const followerId = 1; // Current user ID in MemStorage

      // Check if item exists
      const item = await storage.getItem(itemId);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      // Check if already following
      const isAlreadyFollowing = await storage.isUserFollowing(followerId, itemId);
      if (isAlreadyFollowing) {
        return res.status(409).json({ message: "Already following this item" });
      }

      // Create follow relationship
      const follow = await storage.followItem({
        followerId,
        followedItemId: itemId
      });

      res.json({ success: true, follow });
    } catch (error) {
      console.error("Follow item error:", error);
      res.status(500).json({ message: "Failed to follow item" });
    }
  });

  app.delete("/api/items/:id/follow", async (req, res) => {
    try {
      const itemId = parseInt(req.params.id);
      if (isNaN(itemId)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const followerId = 1; // Current user ID in MemStorage

      // Unfollow the item
      const success = await storage.unfollowItem(followerId, itemId);
      
      if (!success) {
        return res.status(404).json({ message: "Not currently following this item" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Unfollow item error:", error);
      res.status(500).json({ message: "Failed to unfollow item" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
