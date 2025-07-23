import { 
  items, 
  userRatings, 
  users,
  userToUserRatings,
  type Item, 
  type UserRating, 
  type User,
  type UserToUserRating,
  type InsertItem, 
  type InsertUserRating, 
  type UpdateUserRating,
  type InsertUser,
  type InsertUserToUserRating,
  type UpdateUserToUserRating,
  type ItemWithRating,
  type UserWithRating
} from "@shared/schema";

export interface IStorage {
  // Items management
  getItems(): Promise<Item[]>;
  getItem(id: number): Promise<Item | undefined>;
  createItem(item: InsertItem): Promise<Item>;
  updateItem(id: number, updates: Partial<InsertItem>): Promise<Item | undefined>;
  searchItems(query: string): Promise<Item[]>;
  getRandomItems(count: number): Promise<Item[]>;
  
  // User ratings management
  getUserRatings(): Promise<UserRating[]>;
  getUserRating(itemId: number): Promise<UserRating | undefined>;
  createUserRating(rating: InsertUserRating): Promise<UserRating>;
  updateUserRating(itemId: number, rating: UpdateUserRating): Promise<UserRating | undefined>;
  
  // User management
  getUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getCurrentUser(): Promise<UserWithRating>;
  
  // User-to-user ratings
  getUserToUserRating(raterId: number, ratedUserId: number): Promise<UserToUserRating | undefined>;
  createUserToUserRating(rating: InsertUserToUserRating): Promise<UserToUserRating>;
  updateUserToUserRating(raterId: number, ratedUserId: number, rating: UpdateUserToUserRating): Promise<UserToUserRating | undefined>;
  getUserRatingsReceived(userId: number): Promise<UserToUserRating[]>;
  
  // Combined operations
  getItemsWithRatings(): Promise<ItemWithRating[]>;
  getRatedItems(): Promise<ItemWithRating[]>;
}

export class MemStorage implements IStorage {
  private items: Map<number, Item>;
  private userRatings: Map<number, UserRating>;
  private users: Map<number, User>;
  private userToUserRatings: Map<number, UserToUserRating>;
  private currentItemId: number;
  private currentRatingId: number;
  private currentUserId: number;
  private currentUserToUserRatingId: number;
  private currentUserIndex: number = 1; // Simulates current logged-in user

  constructor() {
    this.items = new Map();
    this.userRatings = new Map();
    this.users = new Map();
    this.userToUserRatings = new Map();
    this.currentItemId = 1;
    this.currentRatingId = 1;
    this.currentUserId = 1;
    this.currentUserToUserRatingId = 1;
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

    // Initialize default items
    const defaultItems: InsertItem[] = [
      {
        name: "Pizza",
        description: "Italian dish with dough, cheese, and toppings",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Eq_it-na_pizza-margherita_sep2005_sml.jpg/1200px-Eq_it-na_pizza-margherita_sep2005_sml.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Pizza"
      },
      {
        name: "Artificial Intelligence",
        description: "Technology that enables machines to simulate human intelligence",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Artificial_Intelligence_%26_AI_%26_Machine_Learning_-_30212411048.jpg/1200px-Artificial_Intelligence_%26_AI_%26_Machine_Learning_-_30212411048.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Artificial_intelligence"
      },
      {
        name: "The Beatles",
        description: "Legendary British rock band from Liverpool",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/The_Fabs.JPG/1200px-The_Fabs.JPG",
        wikipediaUrl: "https://en.wikipedia.org/wiki/The_Beatles"
      },
      {
        name: "Tokyo",
        description: "Capital city of Japan and largest metropolitan area",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7e/Tokyo_Skyline_2019-03-20.jpg/1200px-Tokyo_Skyline_2019-03-20.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Tokyo"
      },
      {
        name: "Coffee",
        description: "Popular caffeinated beverage made from roasted beans",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/4/45/A_small_cup_of_coffee.JPG/1200px-A_small_cup_of_coffee.JPG",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Coffee"
      },
      {
        name: "Leonardo da Vinci",
        description: "Renaissance polymath, artist, and inventor",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Francesco_Melzi_-_Portrait_of_Leonardo_-_WGA14795.jpg/800px-Francesco_Melzi_-_Portrait_of_Leonardo_-_WGA14795.jpg",
        wikipediaUrl: "https://en.wikipedia.org/wiki/Leonardo_da_Vinci"
      }
    ];
    defaultItems.forEach(item => this.createItem(item));

    // Add some sample user ratings to demonstrate the system
    this.createUserToUserRating({ raterId: 2, ratedUserId: 1, rating: 8.5 });
    this.createUserToUserRating({ raterId: 3, ratedUserId: 1, rating: 7.2 });
    this.createUserToUserRating({ raterId: 4, ratedUserId: 1, rating: 9.1 });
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

    return {
      ...currentUser,
      averageRating,
      totalRatings: ratings.length
    };
  }

  // User-to-user ratings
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
}

export const storage = new MemStorage();
