import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertRatedItemSchema, updateRatedItemSchema } from "@shared/schema";
import { z } from "zod";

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

  const httpServer = createServer(app);
  return httpServer;
}
