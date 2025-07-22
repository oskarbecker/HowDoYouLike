import { pgTable, text, serial, real, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Items table for discoverable content
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  wikipediaUrl: text("wikipedia_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User ratings table
export const userRatings = pgTable("user_ratings", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull(),
  rating: real("rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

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

export type Item = typeof items.$inferSelect;
export type UserRating = typeof userRatings.$inferSelect;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type InsertUserRating = z.infer<typeof insertUserRatingSchema>;
export type UpdateUserRating = z.infer<typeof updateUserRatingSchema>;

// Combined type for items with user ratings and average rating
export type ItemWithRating = Item & {
  userRating?: UserRating;
  hasRated: boolean;
  averageRating?: number;
  totalRatings?: number;
};
