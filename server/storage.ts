import { ratedItems, type RatedItem, type InsertRatedItem, type UpdateRatedItem } from "@shared/schema";

export interface IStorage {
  getRatedItems(): Promise<RatedItem[]>;
  getRatedItem(id: number): Promise<RatedItem | undefined>;
  createRatedItem(item: InsertRatedItem): Promise<RatedItem>;
  updateRatedItem(id: number, item: UpdateRatedItem): Promise<RatedItem | undefined>;
  deleteRatedItem(id: number): Promise<boolean>;
  searchRatedItems(query: string): Promise<RatedItem[]>;
}

export class MemStorage implements IStorage {
  private ratedItems: Map<number, RatedItem>;
  private currentId: number;

  constructor() {
    this.ratedItems = new Map();
    this.currentId = 1;
  }

  async getRatedItems(): Promise<RatedItem[]> {
    return Array.from(this.ratedItems.values()).sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getRatedItem(id: number): Promise<RatedItem | undefined> {
    return this.ratedItems.get(id);
  }

  async createRatedItem(insertItem: InsertRatedItem): Promise<RatedItem> {
    const now = new Date();
    const id = this.currentId++;
    const item: RatedItem = {
      ...insertItem,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.ratedItems.set(id, item);
    return item;
  }

  async updateRatedItem(id: number, updateItem: UpdateRatedItem): Promise<RatedItem | undefined> {
    const existingItem = this.ratedItems.get(id);
    if (!existingItem) {
      return undefined;
    }

    const updatedItem: RatedItem = {
      ...existingItem,
      ...updateItem,
      updatedAt: new Date(),
    };
    this.ratedItems.set(id, updatedItem);
    return updatedItem;
  }

  async deleteRatedItem(id: number): Promise<boolean> {
    return this.ratedItems.delete(id);
  }

  async searchRatedItems(query: string): Promise<RatedItem[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.ratedItems.values())
      .filter(item => 
        item.name.toLowerCase().includes(lowerQuery) ||
        (item.description && item.description.toLowerCase().includes(lowerQuery))
      )
      .sort((a, b) => 
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }
}

export const storage = new MemStorage();
