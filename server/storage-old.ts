import { 
  items, 
  userRatings, 
  users,
  userToUserRatings,
  follows,
  type Item, 
  type UserRating, 
  type User,
  type UserToUserRating,
  type Follow,
  type InsertItem, 
  type InsertUserRating, 
  type UpdateUserRating,
  type InsertUser,
  type UpsertUser,
  type InsertUserToUserRating,
  type UpdateUserToUserRating,
  type InsertFollow,
  type ItemWithRating,
  type UserWithRating
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, sql } from "drizzle-orm";

export interface IStorage {
  // Items management
  getItems(): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(item: InsertItem): Promise<Item>;
  updateItem(id: number, updates: Partial<InsertItem>): Promise<Item | undefined>;
  searchItems(query: string): Promise<Item[]>;
  getRandomItems(count: number): Promise<Item[]>;
  findItemByBarcode(barcode: string): Promise<Item | undefined>;
  
  // User ratings management
  getUserRatings(userId?: string): Promise<UserRating[]>;
  getUserRating(userId: string, itemId: number): Promise<UserRating | undefined>;
  createUserRating(rating: InsertUserRating): Promise<UserRating>;
  updateUserRating(userId: string, itemId: number, rating: UpdateUserRating): Promise<UserRating | undefined>;
  
  // User management
  getUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  getCurrentUser(userId: string): Promise<UserWithRating>;
  getUserRatedItemsCount(userId: string): Promise<number>;
  
  // User-to-user ratings
  getUserToUserRating(raterId: string, ratedUserId: string): Promise<UserToUserRating | undefined>;
  createUserToUserRating(rating: InsertUserToUserRating): Promise<UserToUserRating>;
  updateUserToUserRating(raterId: string, ratedUserId: string, rating: UpdateUserToUserRating): Promise<UserToUserRating | undefined>;
  getUserRatingsReceived(userId: string): Promise<UserToUserRating[]>;
  
  // Follow management
  isUserFollowing(followerId: string, itemId: number): Promise<boolean>;
  followItem(follow: InsertFollow): Promise<Follow>;
  unfollowItem(followerId: string, itemId: number): Promise<boolean>;
  getFollowerCount(itemId: number): Promise<number>;
  
  // View tracking
  incrementItemViews(itemId: number): Promise<void>;
  
  // Combined operations
  getItemsWithRatings(userId: string): Promise<ItemWithRating[]>;
  getRatedItems(userId: string): Promise<ItemWithRating[]>;
  
  // Progress management
  resetUserProgress(userId: string): Promise<UserWithRating>;
}

export class DatabaseStorage implements IStorage {
  private items: Map<number, Item>;
  private userRatings: Map<number, UserRating>;
  private users: Map<number, User>;
  private userToUserRatings: Map<number, UserToUserRating>;
  private follows: Map<number, Follow>;
  private currentItemId: number;
  private currentRatingId: number;
  private currentUserId: number;
  private currentUserToUserRatingId: number;
  private currentFollowId: number;
  private currentUserIndex: number = 1; // Simulates current logged-in user

  constructor() {
    this.items = new Map();
    this.userRatings = new Map();
    this.users = new Map();
    this.userToUserRatings = new Map();
    this.follows = new Map();
    this.currentItemId = 1;
    this.currentRatingId = 1;
    this.currentUserId = 1;
    this.currentUserToUserRatingId = 1;
    this.currentFollowId = 1;
    this.initializeDefaultData();
  }

  private initializeDefaultData() {
    // Initialize default users
    const defaultUsers: InsertUser[] = [
      { name: "You" },
      { name: "Alice" },
      { name: "Bob" },
      { name: "Carol" }
    ];
    defaultUsers.forEach(user => this.createUser(user));

    // Create user items for discovery
    this.createUserItems();

    // Initialize default items
    const defaultItems: InsertItem[] = [
      {
        name: "Pizza",
        description: "Italian dish with dough, cheese, and toppings",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Eq_it-na_pizza-margherita_sep2005_sml.jpg/1200px-Eq_it-na_pizza-margherita_sep2005_sml.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Pizza",
        isUser: false,
        userId: null
      },
      {
        name: "Artificial Intelligence",
        description: "Technology that enables machines to simulate human intelligence",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Artificial-Intelligence.jpg/800px-Artificial-Intelligence.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Artificial_intelligence",
        isUser: false,
        userId: null
      },
      {
        name: "The Beatles",
        description: "Legendary British rock band from Liverpool",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/The_Beatles_members_at_New_York_City_in_1964.jpg/800px-The_Beatles_members_at_New_York_City_in_1964.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/The_Beatles",
        isUser: false,
        userId: null
      },
      {
        name: "Tokyo",
        description: "Capital city of Japan and largest metropolitan area",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/5/5c/Tokyo-skyline.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Tokyo",
        isUser: false,
        userId: null
      },
      {
        name: "Coffee",
        description: "Popular caffeinated beverage made from roasted beans",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/A_small_cup_of_coffee.JPG/1200px-A_small_cup_of_coffee.JPG",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Coffee",
        isUser: false,
        userId: null
      },
      {
        name: "Leonardo da Vinci",
        description: "Renaissance polymath, artist, and inventor",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Leonardo_da_Vinci_-_presumed_self-portrait_-_WGA12798.jpg/800px-Leonardo_da_Vinci_-_presumed_self-portrait_-_WGA12798.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Leonardo_da_Vinci",
        isUser: false,
        userId: null
      }
    ];
    defaultItems.forEach(item => this.createItem(item));
  }

  private createUserItems() {
    // Create items for all users to make them discoverable
    const users = Array.from(this.users.values());
    users.forEach(user => {
      const userItem: InsertItem = {
        name: user.name,
        description: user.id === 1 
          ? `Rate yourself on your overall quality and contribution`
          : `Rate this user on their overall quality and contribution`,
        imageUrl: null,
        wikipediaUrl: null,
        isUser: true,
        userId: user.id
      };
      this.createItem(userItem);
    });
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
      isUser: insertItem.isUser || false,
      userId: insertItem.userId || null,
      views: 0,
      createdAt: now,
    };
    this.items.set(id, item);
    return item;
  }

  async findItemByBarcode(barcode: string): Promise<Item | undefined> {
    return Array.from(this.items.values()).find(item => 
      item.description?.includes(`Barcode: ${barcode}`) || 
      item.description?.includes(`Test Barcode: ${barcode}`) ||
      item.name.includes(barcode)
    );
  }

  async updateItem(id: number, updates: Partial<InsertItem>): Promise<Item | undefined> {
    const existingItem = this.items.get(id);
    if (!existingItem) return undefined;
    
    const updatedItem: Item = {
      ...existingItem,
      ...updates,
      id: existingItem.id,  // Preserve ID
      createdAt: existingItem.createdAt  // Preserve creation date
    };
    
    this.items.set(id, updatedItem);
    return updatedItem;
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
    
    return allItems.map(item => {
      let userRating: UserRating | undefined;
      let ratingsArray: number[] = [];

      if (item.isUser && item.userId) {
        // For user items, get user-to-user ratings (including self-rating)
        const userToUserRating = Array.from(this.userToUserRatings.values())
          .find(rating => rating.raterId === 1 && rating.ratedUserId === item.userId);
        
        // Create a UserRating-like object for consistency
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
        ratingsArray = Array.from(this.userToUserRatings.values())
          .filter(rating => rating.ratedUserId === item.userId)
          .map(rating => rating.rating);
      } else {
        // For regular items, use regular item ratings
        const allRatings = Array.from(this.userRatings.values());
        userRating = allRatings.find(rating => rating.itemId === item.id);
        ratingsArray = allRatings
          .filter(rating => rating.itemId === item.id)
          .map(rating => rating.rating);
      }
      
      const averageRating = ratingsArray.length > 0 
        ? ratingsArray.reduce((sum, rating) => sum + rating, 0) / ratingsArray.length
        : undefined;
      
      // Check if current user is following this item
      const isFollowing = Array.from(this.follows.values())
        .some(follow => follow.followerId === 1 && follow.followedItemId === item.id);

      // Get follower count
      const followerCount = Array.from(this.follows.values())
        .filter(follow => follow.followedItemId === item.id).length;

      return {
        ...item,
        userRating,
        hasRated: !!userRating,
        averageRating,
        totalRatings: ratingsArray.length,
        isFollowing,
        followerCount
      };
    });
  }

  async getRatedItems(): Promise<ItemWithRating[]> {
    const itemsWithRatings = await this.getItemsWithRatings();
    return itemsWithRatings.filter(item => item.hasRated);
  }

  // User management
  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values()).sort((a, b) => 
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const now = new Date();
    const id = this.currentUserId++;
    const user: User = {
      id,
      name: insertUser.name,
      createdAt: now,
    };
    this.users.set(id, user);
    return user;
  }

  async getCurrentUser(): Promise<UserWithRating> {
    const currentUser = this.users.get(this.currentUserIndex);
    if (!currentUser) {
      throw new Error("Current user not found");
    }

    // Calculate average rating for the current user
    const ratings = Array.from(this.userToUserRatings.values())
      .filter(rating => rating.ratedUserId === this.currentUserIndex);
    
    const averageRating = ratings.length > 0 
      ? ratings.reduce((sum, rating) => sum + rating.rating, 0) / ratings.length
      : undefined;

    // Get total rated items count
    const ratedItemsCount = await this.getUserRatedItemsCount();

    return {
      ...currentUser,
      averageRating,
      totalRatings: ratings.length,
      ratedItemsCount
    };
  }

  async getUserRatedItemsCount(): Promise<number> {
    // Count regular item ratings
    const regularRatings = Array.from(this.userRatings.values()).length;
    
    // Count user-to-user ratings made by current user
    const userToUserRatings = Array.from(this.userToUserRatings.values())
      .filter(rating => rating.raterId === this.currentUserIndex).length;
    
    return regularRatings + userToUserRatings;
  }

  // User-to-user ratings
  async getUserToUserRatings(): Promise<UserToUserRating[]> {
    return Array.from(this.userToUserRatings.values()).sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getUserToUserRating(raterId: number, ratedUserId: number): Promise<UserToUserRating | undefined> {
    return Array.from(this.userToUserRatings.values())
      .find(rating => rating.raterId === raterId && rating.ratedUserId === ratedUserId);
  }

  async createUserToUserRating(insertRating: InsertUserToUserRating): Promise<UserToUserRating> {
    const now = new Date();
    const id = this.currentUserToUserRatingId++;
    const rating: UserToUserRating = {
      id,
      raterId: insertRating.raterId,
      ratedUserId: insertRating.ratedUserId,
      rating: insertRating.rating,
      createdAt: now,
      updatedAt: now,
    };
    this.userToUserRatings.set(id, rating);
    return rating;
  }

  async updateUserToUserRating(raterId: number, ratedUserId: number, updateRating: UpdateUserToUserRating): Promise<UserToUserRating | undefined> {
    const existingRating = await this.getUserToUserRating(raterId, ratedUserId);
    if (!existingRating) {
      return undefined;
    }

    const updatedRating: UserToUserRating = {
      ...existingRating,
      ...updateRating,
      updatedAt: new Date(),
    };
    this.userToUserRatings.set(existingRating.id, updatedRating);
    return updatedRating;
  }

  async getUserRatingsReceived(userId: number): Promise<UserToUserRating[]> {
    return Array.from(this.userToUserRatings.values())
      .filter(rating => rating.ratedUserId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }

  // Follow management
  async isUserFollowing(followerId: number, itemId: number): Promise<boolean> {
    return Array.from(this.follows.values())
      .some(follow => follow.followerId === followerId && follow.followedItemId === itemId);
  }

  async followItem(insertFollow: InsertFollow): Promise<Follow> {
    const id = this.currentFollowId++;
    const follow: Follow = {
      id,
      followerId: insertFollow.followerId,
      followedItemId: insertFollow.followedItemId,
      createdAt: new Date(),
    };
    this.follows.set(id, follow);
    return follow;
  }

  async unfollowItem(followerId: number, itemId: number): Promise<boolean> {
    const followToRemove = Array.from(this.follows.values())
      .find(follow => follow.followerId === followerId && follow.followedItemId === itemId);
    
    if (followToRemove) {
      this.follows.delete(followToRemove.id);
      return true;
    }
    return false;
  }

  async getFollowerCount(itemId: number): Promise<number> {
    return Array.from(this.follows.values())
      .filter(follow => follow.followedItemId === itemId).length;
  }

  // View tracking
  async incrementItemViews(itemId: number): Promise<void> {
    const item = this.items.get(itemId);
    if (item) {
      const updatedItem: Item = {
        ...item,
        views: (item.views || 0) + 1,
      };
      this.items.set(itemId, updatedItem);
    }
  }

  // Progress management
  async resetUserProgress(userId: number): Promise<UserWithRating> {
    // Clear all ratings for the user (simulating a fresh start)
    // In our single-user system, clear all user ratings
    this.userRatings.clear();

    // Clear user-to-user ratings where this user is the rater
    const userToUserRatingsToRemove = Array.from(this.userToUserRatings.values())
      .filter(rating => rating.raterId === userId);
    
    userToUserRatingsToRemove.forEach(rating => {
      this.userToUserRatings.delete(rating.id);
    });

    // Return updated user data
    return await this.getCurrentUser();
  }
}

export const storage = new DatabaseStorage();
