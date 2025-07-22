import { 
  items, 
  userRatings, 
  type Item, 
  type UserRating, 
  type InsertItem, 
  type InsertUserRating, 
  type UpdateUserRating,
  type ItemWithRating 
} from "@shared/schema";

export interface IStorage {
  // Items management
  getItems(): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(item: InsertItem): Promise<Item>;
  searchItems(query: string): Promise<Item[]>;
  getRandomItems(count: number): Promise<Item[]>;
  
  // User ratings management
  getUserRatings(): Promise<UserRating[]>;
  getUserRating(itemId: number): Promise<UserRating | undefined>;
  createUserRating(rating: InsertUserRating): Promise<UserRating>;
  updateUserRating(itemId: number, rating: UpdateUserRating): Promise<UserRating | undefined>;
  
  // Combined operations
  getItemsWithRatings(): Promise<ItemWithRating[]>;
  getRatedItems(): Promise<ItemWithRating[]>;
}

export class MemStorage implements IStorage {
  private items: Map<number, Item>;
  private userRatings: Map<number, UserRating>;
  private currentItemId: number;
  private currentRatingId: number;

  constructor() {
    this.items = new Map();
    this.userRatings = new Map();
    this.currentItemId = 1;
    this.currentRatingId = 1;
    this.initializeDefaultItems();
  }

  private initializeDefaultItems() {
    const defaultItems: InsertItem[] = [
      {
        name: "Pizza",
        description: "Italian dish with dough, cheese, and toppings",
        imageUrl: null,
        wikipediaUrl: "https://en.wikipedia.org/wiki/Pizza"
      },
      {
        name: "Artificial Intelligence",
        description: "Technology that enables machines to simulate human intelligence",
        imageUrl: null,
        wikipediaUrl: "https://en.wikipedia.org/wiki/Artificial_intelligence"
      },
      {
        name: "The Beatles",
        description: "Legendary British rock band from Liverpool",
        imageUrl: null,
        wikipediaUrl: "https://en.wikipedia.org/wiki/The_Beatles"
      },
      {
        name: "Tokyo",
        description: "Capital city of Japan and largest metropolitan area",
        imageUrl: null,
        wikipediaUrl: "https://en.wikipedia.org/wiki/Tokyo"
      },
      {
        name: "Coffee",
        description: "Popular caffeinated beverage made from roasted beans",
        imageUrl: null,
        wikipediaUrl: "https://en.wikipedia.org/wiki/Coffee"
      },
      {
        name: "Leonardo da Vinci",
        description: "Renaissance polymath, artist, and inventor",
        imageUrl: null,
        wikipediaUrl: "https://en.wikipedia.org/wiki/Leonardo_da_Vinci"
      }
    ];

    defaultItems.forEach(item => this.createItem(item));
  }

  // Items management
  async getItems(): Promise<Item[]> {
    return Array.from(this.items.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getItem(id: number): Promise<Item | undefined> {
    return this.items.get(id);
  }

  async createItem(insertItem: InsertItem): Promise<Item> {
    const now = new Date();
    const id = this.currentItemId++;
    const item: Item = {
      id,
      name: insertItem.name,
      description: insertItem.description || null,
      imageUrl: insertItem.imageUrl || null,
      wikipediaUrl: insertItem.wikipediaUrl || null,
      createdAt: now,
    };
    this.items.set(id, item);
    return item;
  }

  async searchItems(query: string): Promise<Item[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.items.values())
      .filter(item => 
        item.name.toLowerCase().includes(lowerQuery) ||
        (item.description && item.description.toLowerCase().includes(lowerQuery))
      )
      .sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  async getRandomItems(count: number): Promise<Item[]> {
    const allItems = Array.from(this.items.values());
    const shuffled = [...allItems].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  // User ratings management
  async getUserRatings(): Promise<UserRating[]> {
    return Array.from(this.userRatings.values()).sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getUserRating(itemId: number): Promise<UserRating | undefined> {
    return Array.from(this.userRatings.values()).find(rating => rating.itemId === itemId);
  }

  async createUserRating(insertRating: InsertUserRating): Promise<UserRating> {
    const now = new Date();
    const id = this.currentRatingId++;
    const rating: UserRating = {
      id,
      itemId: insertRating.itemId,
      rating: insertRating.rating,
      createdAt: now,
      updatedAt: now,
    };
    this.userRatings.set(id, rating);
    return rating;
  }

  async updateUserRating(itemId: number, updateRating: UpdateUserRating): Promise<UserRating | undefined> {
    const existingRating = await this.getUserRating(itemId);
    if (!existingRating) {
      return undefined;
    }

    const updatedRating: UserRating = {
      ...existingRating,
      ...updateRating,
      updatedAt: new Date(),
    };
    this.userRatings.set(existingRating.id, updatedRating);
    return updatedRating;
  }

  // Combined operations
  async getItemsWithRatings(): Promise<ItemWithRating[]> {
    const allItems = await this.getItems();
    const allRatings = await this.getUserRatings();
    
    return allItems.map(item => {
      const userRating = allRatings.find(rating => rating.itemId === item.id);
      
      // Calculate average rating for this item across all users
      const itemRatings = allRatings.filter(rating => rating.itemId === item.id);
      const averageRating = itemRatings.length > 0 
        ? itemRatings.reduce((sum, rating) => sum + rating.rating, 0) / itemRatings.length
        : undefined;
      
      return {
        ...item,
        userRating,
        hasRated: !!userRating,
        averageRating,
        totalRatings: itemRatings.length
      };
    });
  }

  async getRatedItems(): Promise<ItemWithRating[]> {
    const itemsWithRatings = await this.getItemsWithRatings();
    return itemsWithRatings.filter(item => item.hasRated);
  }
}

export const storage = new MemStorage();
