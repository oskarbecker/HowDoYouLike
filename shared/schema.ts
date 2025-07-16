import { pgTable, text, serial, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const ratedItems = pgTable("rated_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  rating: real("rating").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertRatedItemSchema = createInsertSchema(ratedItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateRatedItemSchema = createInsertSchema(ratedItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial();

export type InsertRatedItem = z.infer<typeof insertRatedItemSchema>;
export type UpdateRatedItem = z.infer<typeof updateRatedItemSchema>;
export type RatedItem = typeof ratedItems.$inferSelect;
