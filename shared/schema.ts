import { pgTable, text, serial, real, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Items table for discoverable content (includes both regular items and user items)
export const items = pgTable("items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  wikipediaUrl: text("wikipedia_url"),
  isUser: boolean("is_user").default(false), // Flag to identify user items
  userId: integer("user_id"), // Reference to user ID for user items
  views: integer("views").default(0), // Track item views
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User ratings table for items
export const userRatings = pgTable("user_ratings", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").notNull(),
  rating: real("rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Users table (simplified - each user has a unique ID)
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// User-to-user ratings table
export const userToUserRatings = pgTable("user_to_user_ratings", {
  id: serial("id").primaryKey(),
  raterId: integer("rater_id").notNull(), // The user giving the rating
  ratedUserId: integer("rated_user_id").notNull(), // The user being rated
  rating: real("rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Follows table for user following relationships
export const follows = pgTable("follows", {
  id: serial("id").primaryKey(),
  followerId: integer("follower_id").notNull(), // The user doing the following
  followedItemId: integer("followed_item_id").notNull(), // The item being followed
  createdAt: timestamp("created_at").defaultNow().notNull(),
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

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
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

export type Item = typeof items.$inferSelect;
export type UserRating = typeof userRatings.$inferSelect;
export type User = typeof users.$inferSelect;
export type UserToUserRating = typeof userToUserRatings.$inferSelect;
export type Follow = typeof follows.$inferSelect;
export type InsertItem = z.infer<typeof insertItemSchema>;
export type InsertUserRating = z.infer<typeof insertUserRatingSchema>;
export type UpdateUserRating = z.infer<typeof updateUserRatingSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertUserToUserRating = z.infer<typeof insertUserToUserRatingSchema>;
export type UpdateUserToUserRating = z.infer<typeof updateUserToUserRatingSchema>;
export type InsertFollow = z.infer<typeof insertFollowSchema>;

// Combined type for items with user ratings and average rating
export type ItemWithRating = Item & {
  userRating?: UserRating;
  hasRated: boolean;
  averageRating?: number;
  totalRatings?: number;
  isFollowing?: boolean;
  followerCount?: number;
};

// Combined type for users with their average rating
export type UserWithRating = User & {
  averageRating?: number;
  totalRatings?: number;
  ratedItemsCount?: number;
};
