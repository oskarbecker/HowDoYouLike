import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertRatedItemSchema, updateRatedItemSchema } from "@shared/schema";
import { z } from "zod";

interface WikipediaSearchResult {
  title: string;
  snippet: string;
  size: number;
  wordcount: number;
  timestamp: string;
}

async function searchWikipedia(query: string): Promise<WikipediaSearchResult[]> {
  try {
    const encodedQuery = encodeURIComponent(query);
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodedQuery}&format=json&origin=*&srlimit=5&srprop=snippet|size|wordcount|timestamp`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.query && data.query.search) {
      return data.query.search.map((result: any) => ({
        title: result.title,
        snippet: result.snippet.replace(/<[^>]*>/g, ''), // Remove HTML tags
        size: result.size,
        wordcount: result.wordcount,
        timestamp: result.timestamp
      }));
    }
    
    return [];
  } catch (error) {
    console.error('Wikipedia search failed:', error);
    return [];
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all rated items
  app.get("/api/rated-items", async (req, res) => {
    try {
      const { search } = req.query;
      let items;
      
      if (search && typeof search === 'string') {
        items = await storage.searchRatedItems(search);
      } else {
        items = await storage.getRatedItems();
      }
      
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rated items" });
    }
  });

  // Get single rated item
  app.get("/api/rated-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const item = await storage.getRatedItem(id);
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rated item" });
    }
  });

  // Create new rated item
  app.post("/api/rated-items", async (req, res) => {
    try {
      const validatedData = insertRatedItemSchema.parse(req.body);
      const item = await storage.createRatedItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create rated item" });
    }
  });

  // Update rated item
  app.put("/api/rated-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const validatedData = updateRatedItemSchema.parse(req.body);
      const item = await storage.updateRatedItem(id, validatedData);
      
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      res.json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update rated item" });
    }
  });

  // Delete rated item
  app.delete("/api/rated-items/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid item ID" });
      }

      const success = await storage.deleteRatedItem(id);
      if (!success) {
        return res.status(404).json({ message: "Item not found" });
      }

      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete rated item" });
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
  app.post("/api/rated-items/from-wikipedia", async (req, res) => {
    try {
      const { title, snippet } = req.body;
      
      if (!title || !snippet) {
        return res.status(400).json({ message: "Title and snippet are required" });
      }

      // Check if item already exists
      const existingItems = await storage.searchRatedItems(title);
      const existingItem = existingItems.find(item => 
        item.name.toLowerCase() === title.toLowerCase()
      );

      if (existingItem) {
        return res.status(409).json({ 
          message: "Item already exists", 
          item: existingItem 
        });
      }

      // Create new item with default rating
      const newItem = {
        name: title,
        description: snippet,
        rating: 5 // Default rating
      };

      const validatedData = insertRatedItemSchema.parse(newItem);
      const item = await storage.createRatedItem(validatedData);
      res.status(201).json(item);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create item from Wikipedia" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
