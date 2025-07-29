import { 
  items, 
  userRatings, 
  users,
  userToUserRatings,
  follows,
  feedback,
  chats,
  chatMessages,
  blockedUsers,
  matches,
  type Item, 
  type UserRating, 
  type User,
  type UserToUserRating,
  type Follow,
  type Feedback,
  type Chat,
  type ChatMessage,
  type BlockedUser,
  type Match,
  type InsertItem, 
  type InsertUserRating, 
  type UpdateUserRating,
  type InsertUser,
  type UpsertUser,
  type InsertUserToUserRating,
  type UpdateUserToUserRating,
  type InsertFollow,
  type InsertFeedback,
  type InsertChat,
  type InsertChatMessage,
  type InsertBlockedUser,
  type InsertMatch,
  type ItemWithRating,
  type UserWithRating,
  type ChatWithUsers
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, or, sql, like, ilike, gt, isNull } from "drizzle-orm";
import crypto from "crypto";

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
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User>;
  getCurrentUser(userId: string): Promise<UserWithRating>;
  deleteUser(id: string): Promise<boolean>;
  getUserRatedItemsCount(userId: string): Promise<number>;
  getUserItem(userId: string): Promise<Item | undefined>;
  getUserRatingsForUser(userId: string): Promise<UserRating[]>;
  
  // User cleanup management
  cleanupUnverifiedUsers(): Promise<{ deletedCount: number; userIds: string[] }>;
  cleanupUserData(userId: string): Promise<boolean>;
  getUnverifiedUsers(olderThanHours?: number): Promise<User[]>;
  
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
  
  // Feedback management
  createFeedback(feedback: InsertFeedback): Promise<Feedback>;
  getFeedback(userId?: string): Promise<Feedback[]>;
  
  // Chat management
  createChat(chat: InsertChat): Promise<Chat>;
  getChatById(chatId: number): Promise<Chat | undefined>;
  getChatBetweenUsers(user1Id: string, user2Id: string): Promise<ChatWithUsers | undefined>;
  getUserChats(userId: string): Promise<Chat[]>;
  updateChatLastMessage(chatId: number): Promise<void>;
  deleteChatBetweenUsers(user1Id: string, user2Id: string): Promise<boolean>;
  
  // Chat message management
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  getChatMessages(chatId: number): Promise<ChatMessage[]>;
  
  // Blocked users management
  blockUser(block: InsertBlockedUser): Promise<BlockedUser>;
  isUserBlocked(blockerId: string, blockedUserId: string): Promise<boolean>;
  getBlockedUsers(userId: string): Promise<BlockedUser[]>;
  
  // Email authentication operations
  getUserByEmail(email: string): Promise<User | undefined>;
  createEmailUser(email: string, passwordHash: string, firstName: string, lastName: string, verificationToken: string): Promise<User>;
  verifyEmail(token: string): Promise<User | undefined>;
  updatePassword(userId: string, passwordHash: string): Promise<void>;
  setPasswordResetToken(email: string, token: string, expires: Date): Promise<User | undefined>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  clearPasswordResetToken(userId: string): Promise<void>;
  
  // User cleanup management
  cleanupUnverifiedUsers(): Promise<{ deletedCount: number; userIds: string[] }>;
  cleanupUserData(userId: string): Promise<boolean>;
  getUnverifiedUsers(olderThanHours?: number): Promise<User[]>;
  
  // Matches management for stable compatibility percentages
  getStoredMatches(userId: string): Promise<Match[]>;
  createOrUpdateMatch(user1Id: string, user2Id: string, compatibilityPercentage: number, sharedRatings: number, commonItems: Array<{id: number; name: string; userRating: number; matchRating: number}>): Promise<Match>;
  getMatchBetweenUsers(user1Id: string, user2Id: string): Promise<Match | undefined>;
  getAllMatchesForUser(userId: string): Promise<Match[]>;
  deleteMatch(user1Id: string, user2Id: string): Promise<boolean>;
  deleteUserMatches(userId: string): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  
  // User operations - required for Replit Auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const { id, ...updateFields } = userData;
    const updateData = {
      ...updateFields,
      updatedAt: new Date(),
    };
    
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: updateData,
      })
      .returning();
    
    // Check if user item already exists, if not create it
    const existingUserItem = await db
      .select()
      .from(items)
      .where(and(eq(items.isUser, true), eq(items.userId, user.id)))
      .limit(1);
    
    if (existingUserItem.length === 0) {
      // Create user item
      const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || (user.email ? user.email.split('@')[0] : 'User');
      await db.insert(items).values({
        name: userName,
        description: `User profile for ${userName}`,
        imageUrl: user.profileImageUrl || null,
        wikipediaUrl: null,
        isUser: true,
        userId: user.id,
        barcode: null
      });
    }
    
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async createUser(userData: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(userData).returning();
    return newUser;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const updateData = { 
      ...updates, 
      updatedAt: new Date() 
    };
    
    const [updatedUser] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, id))
      .returning();
      
    // If name was updated, also update the corresponding user item
    if (updates.firstName || updates.lastName) {
      const userName = `${updatedUser.firstName || ''} ${updatedUser.lastName || ''}`.trim() || 
                      (updatedUser.email ? updatedUser.email.split('@')[0] : 'User');
      
      await db
        .update(items)
        .set({ 
          name: userName,
          description: `User profile for ${userName}`
        })
        .where(and(eq(items.isUser, true), eq(items.userId, id)));
    }
    
    // If profile image was updated, also update the corresponding user item image
    if (updates.profileImageUrl !== undefined) {
      await db
        .update(items)
        .set({ 
          imageUrl: updates.profileImageUrl
        })
        .where(and(eq(items.isUser, true), eq(items.userId, id)));
    }
    
    return updatedUser;
  }

  async getCurrentUser(userId: string): Promise<UserWithRating> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get user's average rating from user-to-user ratings
    const ratingsReceived = await this.getUserRatingsReceived(userId);
    let averageRating: number | undefined = undefined;
    if (ratingsReceived.length > 0) {
      const sum = ratingsReceived.reduce((acc, rating) => acc + rating.rating, 0);
      averageRating = sum / ratingsReceived.length;
    }

    const ratedItemsCount = await this.getUserRatedItemsCount(userId);

    return {
      ...user,
      averageRating,
      totalRatings: ratingsReceived.length,
      ratedItemsCount
    };
  }

  async deleteUser(id: string): Promise<boolean> {
    try {
      // Delete in order to avoid foreign key constraints
      
      // Delete user's chat messages
      await db.delete(chatMessages).where(eq(chatMessages.senderId, id));
      
      // Delete chats where user is participant
      await db.delete(chats).where(or(eq(chats.user1Id, id), eq(chats.user2Id, id)));
      
      // Delete user's ratings (both given and received)
      await db.delete(userRatings).where(eq(userRatings.userId, id));
      await db.delete(userToUserRatings).where(or(eq(userToUserRatings.raterId, id), eq(userToUserRatings.ratedUserId, id)));
      
      // Delete user's follows
      await db.delete(follows).where(eq(follows.followerId, id));
      
      // Delete user's feedback
      await db.delete(feedback).where(eq(feedback.userId, id));
      
      // Delete user's blocked users records
      await db.delete(blockedUsers).where(or(eq(blockedUsers.blockerId, id), eq(blockedUsers.blockedUserId, id)));
      
      // Delete user's items (including user profile item)
      await db.delete(items).where(eq(items.userId, id));
      
      // Finally delete the user record
      const result = await db.delete(users).where(eq(users.id, id));
      
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      return false;
    }
  }

  async getUserRatedItemsCount(userId: string): Promise<number> {
    const [ratings, userToUserRatingsCount, user] = await Promise.all([
      db.select().from(userRatings).where(eq(userRatings.userId, userId)),
      db.select().from(userToUserRatings).where(eq(userToUserRatings.raterId, userId)),
      db.select().from(users).where(eq(users.id, userId)).limit(1)
    ]);
    
    // If user has never reset progress, return total ratings for heart display
    if (!user[0]?.progressResetAt) {
      return ratings.length + userToUserRatingsCount.length;
    }
    
    // Count ratings made after the last progress reset
    const resetTime = user[0].progressResetAt;
    const ratingsAfterReset = ratings.filter(r => r.createdAt > resetTime);
    const userRatingsAfterReset = userToUserRatingsCount.filter(r => r.createdAt > resetTime);
    
    return ratingsAfterReset.length + userRatingsAfterReset.length;
  }

  async getUserItem(userId: string): Promise<Item | undefined> {
    const [userItem] = await db
      .select()
      .from(items)
      .where(and(eq(items.isUser, true), eq(items.userId, userId)))
      .limit(1);
    return userItem;
  }

  // Items management
  async getItems(): Promise<Item[]> {
    return await db.select().from(items).orderBy(desc(items.createdAt));
  }

  async getItem(id: number): Promise<Item | undefined> {
    const [item] = await db.select().from(items).where(eq(items.id, id));
    return item;
  }

  async createItem(item: InsertItem): Promise<Item> {
    const [newItem] = await db.insert(items).values(item).returning();
    return newItem;
  }

  async updateItem(id: number, updates: Partial<InsertItem>): Promise<Item | undefined> {
    const [updatedItem] = await db
      .update(items)
      .set(updates)
      .where(eq(items.id, id))
      .returning();
    return updatedItem;
  }

  async searchItems(query: string): Promise<Item[]> {
    return await db
      .select()
      .from(items)
      .where(
        sql`lower(${items.name}) LIKE lower(${`%${query}%`})`
      )
      .orderBy(desc(items.createdAt));
  }

  async getRandomItems(count: number): Promise<Item[]> {
    return await db
      .select()
      .from(items)
      .orderBy(sql`RANDOM()`)
      .limit(count);
  }

  async findItemByBarcode(barcode: string): Promise<Item | undefined> {
    const [item] = await db.select().from(items).where(eq(items.barcode, barcode));
    return item;
  }

  // User ratings management
  async getUserRatings(userId?: string): Promise<UserRating[]> {
    if (userId) {
      return await db.select().from(userRatings).where(eq(userRatings.userId, userId));
    }
    return await db.select().from(userRatings);
  }

  async getUserRatingsForUser(userId: string): Promise<UserRating[]> {
    return await db.select().from(userRatings).where(eq(userRatings.userId, userId));
  }

  async getUserRating(userId: string, itemId: number): Promise<UserRating | undefined> {
    const [rating] = await db
      .select()
      .from(userRatings)
      .where(and(
        eq(userRatings.userId, userId),
        eq(userRatings.itemId, itemId)
      ));
    return rating;
  }

  async createUserRating(rating: InsertUserRating): Promise<UserRating> {
    const [newRating] = await db.insert(userRatings).values(rating).returning();
    return newRating;
  }

  async updateUserRating(userId: string, itemId: number, rating: UpdateUserRating): Promise<UserRating | undefined> {
    const [updatedRating] = await db
      .update(userRatings)
      .set({ ...rating, updatedAt: new Date() })
      .where(and(
        eq(userRatings.userId, userId),
        eq(userRatings.itemId, itemId)
      ))
      .returning();
    return updatedRating;
  }

  // User-to-user ratings
  async getUserToUserRating(raterId: string, ratedUserId: string): Promise<UserToUserRating | undefined> {
    const [rating] = await db
      .select()
      .from(userToUserRatings)
      .where(and(
        eq(userToUserRatings.raterId, raterId),
        eq(userToUserRatings.ratedUserId, ratedUserId)
      ));
    return rating;
  }

  async createUserToUserRating(rating: InsertUserToUserRating): Promise<UserToUserRating> {
    const [newRating] = await db.insert(userToUserRatings).values(rating).returning();
    return newRating;
  }

  async updateUserToUserRating(raterId: string, ratedUserId: string, rating: UpdateUserToUserRating): Promise<UserToUserRating | undefined> {
    const [updatedRating] = await db
      .update(userToUserRatings)
      .set({ ...rating, updatedAt: new Date() })
      .where(and(
        eq(userToUserRatings.raterId, raterId),
        eq(userToUserRatings.ratedUserId, ratedUserId)
      ))
      .returning();
    return updatedRating;
  }

  async getUserRatingsReceived(userId: string): Promise<UserToUserRating[]> {
    return await db
      .select()
      .from(userToUserRatings)
      .where(eq(userToUserRatings.ratedUserId, userId));
  }

  async getUserToUserRatingsGiven(userId: string): Promise<UserToUserRating[]> {
    return await db
      .select()
      .from(userToUserRatings)
      .where(eq(userToUserRatings.raterId, userId));
  }

  // Optimized rating method that combines all operations in a single transaction
  async rateItemOptimized(userId: string, itemId: number, rating: number): Promise<any> {
    return await db.transaction(async (tx) => {
      // 1. Get item info
      const [item] = await tx.select().from(items).where(eq(items.id, itemId));
      if (!item) {
        return null;
      }

      let userRatingResult;

      if (item.isUser && item.userId) {
        // Handle user-to-user rating with upsert
        const [existingRating] = await tx
          .select()
          .from(userToUserRatings)
          .where(and(
            eq(userToUserRatings.raterId, userId),
            eq(userToUserRatings.ratedUserId, item.userId)
          ));

        if (existingRating) {
          [userRatingResult] = await tx
            .update(userToUserRatings)
            .set({ rating, updatedAt: new Date() })
            .where(and(
              eq(userToUserRatings.raterId, userId),
              eq(userToUserRatings.ratedUserId, item.userId)
            ))
            .returning();
        } else {
          [userRatingResult] = await tx
            .insert(userToUserRatings)
            .values({
              raterId: userId,
              ratedUserId: item.userId,
              rating
            })
            .returning();
        }

        // Calculate new average using SQL aggregation for user ratings
        const [avgResult] = await tx
          .select({
            avgRating: sql<number>`AVG(${userToUserRatings.rating})`,
            totalRatings: sql<number>`COUNT(*)`
          })
          .from(userToUserRatings)
          .where(eq(userToUserRatings.ratedUserId, item.userId));

        // Get additional user data in parallel
        const [isFollowing, followerCount, userProfile] = await Promise.all([
          tx.select().from(follows).where(and(
            eq(follows.followerId, userId),
            eq(follows.followedItemId, itemId)
          )).then(result => result.length > 0),
          tx.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followedItemId, itemId)).then(result => result[0]?.count || 0),
          tx.select().from(users).where(eq(users.id, item.userId)).then(result => result[0])
        ]);

        return {
          ...item,
          userRating: userRatingResult,
          hasRated: true,
          averageRating: avgResult.avgRating ? Math.round(avgResult.avgRating * 100) / 100 : undefined,
          totalRatings: Number(avgResult.totalRatings) || 0,
          isFollowing,
          followerCount,
          userLocation: (userProfile?.showLocation !== false && userProfile?.location) ? userProfile.location : undefined,
          showLocation: userProfile?.showLocation !== false,
          isAI: userProfile?.isAI || false
        };

      } else {
        // Handle regular item rating with upsert
        const [existingRating] = await tx
          .select()
          .from(userRatings)
          .where(and(
            eq(userRatings.userId, userId),
            eq(userRatings.itemId, itemId)
          ));

        if (existingRating) {
          [userRatingResult] = await tx
            .update(userRatings)
            .set({ rating, updatedAt: new Date() })
            .where(and(
              eq(userRatings.userId, userId),
              eq(userRatings.itemId, itemId)
            ))
            .returning();
        } else {
          [userRatingResult] = await tx
            .insert(userRatings)
            .values({
              userId,
              itemId,
              rating
            })
            .returning();
        }

        // Calculate new average using SQL aggregation for item ratings
        const [avgResult] = await tx
          .select({
            avgRating: sql<number>`AVG(${userRatings.rating})`,
            totalRatings: sql<number>`COUNT(*)`
          })
          .from(userRatings)
          .where(eq(userRatings.itemId, itemId));

        // Get following data in parallel
        const [isFollowing, followerCount] = await Promise.all([
          tx.select().from(follows).where(and(
            eq(follows.followerId, userId),
            eq(follows.followedItemId, itemId)
          )).then(result => result.length > 0),
          tx.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followedItemId, itemId)).then(result => result[0]?.count || 0)
        ]);

        return {
          ...item,
          userRating: userRatingResult,
          hasRated: true,
          averageRating: avgResult.avgRating ? Math.round(avgResult.avgRating * 100) / 100 : undefined,
          totalRatings: Number(avgResult.totalRatings) || 0,
          isFollowing,
          followerCount,
          userLocation: undefined,
          showLocation: undefined,
          isAI: undefined
        };
      }
    });
  }

  // Follow management
  async isUserFollowing(followerId: string, itemId: number): Promise<boolean> {
    const [follow] = await db
      .select()
      .from(follows)
      .where(and(
        eq(follows.followerId, followerId),
        eq(follows.followedItemId, itemId)
      ));
    return !!follow;
  }

  async followItem(follow: InsertFollow): Promise<Follow> {
    const [newFollow] = await db.insert(follows).values(follow).returning();
    return newFollow;
  }

  async unfollowItem(followerId: string, itemId: number): Promise<boolean> {
    const result = await db
      .delete(follows)
      .where(and(
        eq(follows.followerId, followerId),
        eq(follows.followedItemId, itemId)
      ));
    return (result.rowCount ?? 0) > 0;
  }

  async getFollowerCount(itemId: number): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(follows)
      .where(eq(follows.followedItemId, itemId));
    return result[0]?.count || 0;
  }

  // View tracking
  async incrementItemViews(itemId: number): Promise<void> {
    await db
      .update(items)
      .set({ views: sql`${items.views} + 1` })
      .where(eq(items.id, itemId));
  }

  // Combined operations
  async getItemsWithRatings(userId: string): Promise<ItemWithRating[]> {
    // Optimized query: Get all data in fewer database calls
    const [allItems, allUserRatings, allUserToUserRatings, allFollows, allUsers] = await Promise.all([
      this.getItems(),
      db.select().from(userRatings),
      db.select().from(userToUserRatings),
      db.select().from(follows),
      db.select().from(users)
    ]);

    // Create lookup maps for O(1) access
    const userRatingsMap = new Map<string, UserRating>();
    const userToUserRatingsMap = new Map<string, UserToUserRating>();
    const allRatingsMap = new Map<number, UserRating[]>();
    const userToUserAllRatingsMap = new Map<string, UserToUserRating[]>();
    const followsMap = new Map<string, boolean>();
    const usersMap = new Map<string, User>();

    // Build rating maps
    allUserRatings.forEach(rating => {
      const key = `${rating.userId}-${rating.itemId}`;
      userRatingsMap.set(key, rating);
      
      if (!allRatingsMap.has(rating.itemId)) {
        allRatingsMap.set(rating.itemId, []);
      }
      allRatingsMap.get(rating.itemId)!.push(rating);
    });

    allUserToUserRatings.forEach(rating => {
      const key = `${rating.raterId}-${rating.ratedUserId}`;
      userToUserRatingsMap.set(key, rating);
      
      if (!userToUserAllRatingsMap.has(rating.ratedUserId)) {
        userToUserAllRatingsMap.set(rating.ratedUserId, []);
      }
      userToUserAllRatingsMap.get(rating.ratedUserId)!.push(rating);
    });

    // Build follows and users maps
    allFollows.forEach(follow => {
      const key = `${follow.followerId}-${follow.followedItemId}`;
      followsMap.set(key, true);
    });

    allUsers.forEach(user => {
      usersMap.set(user.id, user);
    });

    // Process items with cached data
    const itemsWithRatings: ItemWithRating[] = [];

    for (const item of allItems) {

      let userRating: UserRating | undefined = undefined;
      let averageRating: number | undefined = undefined;
      let totalRatings = 0;
      
      if (item.isUser && item.userId) {
        // For user items, use user-to-user ratings
        const userToUserRating = userToUserRatingsMap.get(`${userId}-${item.userId}`);
        if (userToUserRating) {
          userRating = {
            id: userToUserRating.id,
            userId: userId,
            itemId: item.id,
            rating: userToUserRating.rating,
            createdAt: userToUserRating.createdAt,
            updatedAt: userToUserRating.updatedAt
          };
        }
        
        // Get all user-to-user ratings for this user item to calculate average
        const allUserRatings = userToUserAllRatingsMap.get(item.userId) || [];
        if (allUserRatings.length > 0) {
          const sum = allUserRatings.reduce((acc: number, rating: UserToUserRating) => acc + rating.rating, 0);
          averageRating = sum / allUserRatings.length;
          totalRatings = allUserRatings.length;
        }
      } else {
        // For regular items, use regular ratings
        userRating = userRatingsMap.get(`${userId}-${item.id}`);
        
        const allRatings = allRatingsMap.get(item.id) || [];
        if (allRatings.length > 0) {
          const sum = allRatings.reduce((acc: number, rating: UserRating) => acc + rating.rating, 0);
          averageRating = sum / allRatings.length;
          totalRatings = allRatings.length;
        }
      }

      const isFollowing = followsMap.has(`${userId}-${item.id}`);
      const followerCount = allFollows.filter(f => f.followedItemId === item.id).length;

      // Get user location data for user items (if privacy allows)
      let userLocation: string | undefined = undefined;
      let showLocation: boolean | undefined = undefined;
      let isAI: boolean | undefined = undefined;
      if (item.isUser && item.userId) {
        const userProfile = usersMap.get(item.userId);
        if (userProfile) {
          showLocation = userProfile.showLocation !== false; // Default to true if undefined
          if (showLocation && userProfile.location) {
            userLocation = userProfile.location;
          }
          isAI = userProfile.isAI || false;
        }
      }

      itemsWithRatings.push({
        ...item,
        userRating,
        hasRated: !!userRating,
        averageRating,
        totalRatings,
        isFollowing,
        followerCount,
        userLocation,
        showLocation,
        isAI
      });
    }

    return itemsWithRatings;
  }

  async getRatedItems(userId: string): Promise<ItemWithRating[]> {
    // Get both regular ratings and user-to-user ratings
    const userRatingsList = await this.getUserRatings(userId);
    const userToUserRatingsList = await this.getUserToUserRatingsGiven(userId);
    const ratedItems: ItemWithRating[] = [];

    // Process regular item ratings
    for (const rating of userRatingsList) {
      const item = await this.getItem(rating.itemId);
      if (item) {
        // Get all ratings for this item to calculate average
        const allRatings = await db
          .select()
          .from(userRatings)
          .where(eq(userRatings.itemId, item.id));
        
        let averageRating: number | undefined = undefined;
        if (allRatings.length > 0) {
          const sum = allRatings.reduce((acc, r) => acc + r.rating, 0);
          averageRating = sum / allRatings.length;
        }

        const isFollowing = await this.isUserFollowing(userId, item.id);
        const followerCount = await this.getFollowerCount(item.id);

        // Get user location data for user items (if privacy allows)
        let userLocation: string | undefined = undefined;
        let showLocation: boolean | undefined = undefined;
        let isAI: boolean | undefined = undefined;
        if (item.isUser && item.userId) {
          const userProfile = await this.getUser(item.userId);
          if (userProfile) {
            showLocation = userProfile.showLocation !== false; // Default to true if undefined
            if (showLocation && userProfile.location) {
              userLocation = userProfile.location;
            }
            isAI = userProfile.isAI || false;
          }
        }

        ratedItems.push({
          ...item,
          userRating: rating,
          hasRated: true,
          averageRating,
          totalRatings: allRatings.length,
          isFollowing,
          followerCount,
          userLocation,
          showLocation,
          isAI
        });
      }
    }

    // Process user-to-user ratings (user items)
    for (const userRating of userToUserRatingsList) {
      const userItem = await this.getUserItem(userRating.ratedUserId);
      if (userItem) {
        // Get all user-to-user ratings for this user item to calculate average
        const allUserRatings = await this.getUserRatingsReceived(userRating.ratedUserId);
        let averageRating: number | undefined = undefined;
        let totalRatings = 0;
        
        if (allUserRatings.length > 0) {
          const sum = allUserRatings.reduce((acc, rating) => acc + rating.rating, 0);
          averageRating = sum / allUserRatings.length;
          totalRatings = allUserRatings.length;
        }

        const isFollowing = await this.isUserFollowing(userId, userItem.id);
        const followerCount = await this.getFollowerCount(userItem.id);

        // Get user location and AI data
        let userLocation: string | undefined = undefined;
        let showLocation: boolean | undefined = undefined;
        let isAI: boolean | undefined = undefined;
        const userProfile = await this.getUser(userRating.ratedUserId);
        if (userProfile) {
          showLocation = userProfile.showLocation !== false;
          if (showLocation && userProfile.location) {
            userLocation = userProfile.location;
          }
          isAI = userProfile.isAI || false;
        }

        // Convert user-to-user rating to item rating format
        const itemRating = {
          id: userRating.id,
          userId: userId,
          itemId: userItem.id,
          rating: userRating.rating,
          createdAt: userRating.createdAt,
          updatedAt: userRating.updatedAt
        };

        ratedItems.push({
          ...userItem,
          userRating: itemRating,
          hasRated: true,
          averageRating,
          totalRatings,
          isFollowing,
          followerCount,
          userLocation,
          showLocation,
          isAI
        });
      }
    }

    return ratedItems;
  }

  // Progress management
  async resetUserProgress(userId: string): Promise<UserWithRating> {
    // The heart progress should reset to start a new 25-rating cycle
    // We preserve all ratings permanently but add a progress reset timestamp
    // This allows the heart to show 0% progress and start a new cycle for new matches
    
    // Add a progress reset field to track when user claimed their matches
    const now = new Date();
    await db
      .update(users)
      .set({ 
        progressResetAt: now,
        updatedAt: now
      })
      .where(eq(users.id, userId));
    
    // Return updated user data (all ratings preserved)
    return await this.getCurrentUser(userId);
  }

  // Feedback management
  async createFeedback(feedbackData: InsertFeedback): Promise<Feedback> {
    const [newFeedback] = await db.insert(feedback).values(feedbackData).returning();
    return newFeedback;
  }

  async getFeedback(userId?: string): Promise<Feedback[]> {
    if (userId) {
      return await db.select().from(feedback).where(eq(feedback.userId, userId)).orderBy(desc(feedback.createdAt));
    }
    return await db.select().from(feedback).orderBy(desc(feedback.createdAt));
  }

  // Chat management
  async createChat(chat: InsertChat): Promise<Chat> {
    const [newChat] = await db.insert(chats).values(chat).returning();
    return newChat;
  }

  async getChatById(chatId: number): Promise<Chat | undefined> {
    const [chat] = await db.select().from(chats).where(eq(chats.id, chatId));
    return chat;
  }

  async getChatBetweenUsers(user1Id: string, user2Id: string): Promise<ChatWithUsers | undefined> {
    const [chat] = await db
      .select()
      .from(chats)
      .where(
        or(
          and(eq(chats.user1Id, user1Id), eq(chats.user2Id, user2Id)),
          and(eq(chats.user1Id, user2Id), eq(chats.user2Id, user1Id))
        )
      );
    
    if (!chat) return undefined;

    const [user1, user2] = await Promise.all([
      this.getUser(chat.user1Id),
      this.getUser(chat.user2Id)
    ]);

    return {
      ...chat,
      user1: user1!,
      user2: user2!
    };
  }

  async getUserChats(userId: string): Promise<Chat[]> {
    return await db
      .select()
      .from(chats)
      .where(or(eq(chats.user1Id, userId), eq(chats.user2Id, userId)))
      .orderBy(desc(chats.lastMessageAt));
  }

  async updateChatLastMessage(chatId: number): Promise<void> {
    await db
      .update(chats)
      .set({ lastMessageAt: new Date() })
      .where(eq(chats.id, chatId));
  }

  async deleteChatBetweenUsers(user1Id: string, user2Id: string): Promise<boolean> {
    try {
      // First find the chat
      const [chat] = await db
        .select()
        .from(chats)
        .where(
          or(
            and(eq(chats.user1Id, user1Id), eq(chats.user2Id, user2Id)),
            and(eq(chats.user1Id, user2Id), eq(chats.user2Id, user1Id))
          )
        );
      
      if (!chat) return false;

      // Delete all messages first
      await db.delete(chatMessages).where(eq(chatMessages.chatId, chat.id));
      
      // Then delete the chat
      await db.delete(chats).where(eq(chats.id, chat.id));
      
      return true;
    } catch (error) {
      console.error('Error deleting chat between users:', error);
      return false;
    }
  }

  // Chat message management
  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }

  async getChatMessages(chatId: number): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.chatId, chatId))
      .orderBy(asc(chatMessages.createdAt));
  }

  // Blocked users management
  async blockUser(block: InsertBlockedUser): Promise<BlockedUser> {
    const [newBlock] = await db.insert(blockedUsers).values(block).returning();
    return newBlock;
  }

  async isUserBlocked(blockerId: string, blockedUserId: string): Promise<boolean> {
    const [block] = await db
      .select()
      .from(blockedUsers)
      .where(and(eq(blockedUsers.blockerId, blockerId), eq(blockedUsers.blockedUserId, blockedUserId)));
    return !!block;
  }

  async getBlockedUsers(userId: string): Promise<BlockedUser[]> {
    return await db
      .select()
      .from(blockedUsers)
      .where(eq(blockedUsers.blockerId, userId));
  }

  // Email authentication operations
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    return user;
  }

  async createEmailUser(email: string, passwordHash: string, firstName: string, lastName: string, verificationToken: string): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        email,
        passwordHash,
        firstName,
        lastName,
        authProvider: 'email',
        emailVerified: false,
        emailVerificationToken: verificationToken,
      })
      .returning();

    // Create user item for email-based users
    const userName = `${firstName} ${lastName}`.trim();
    await db.insert(items).values({
      name: userName,
      description: `User profile for ${userName}`,
      imageUrl: null,
      isUser: true,
      userId: user.id,
    });

    return user;
  }

  async verifyEmail(token: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.emailVerificationToken, token))
      .limit(1);

    if (!user) return undefined;

    const [updatedUser] = await db
      .update(users)
      .set({
        emailVerified: true,
        emailVerificationToken: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    return updatedUser;
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await db
      .update(users)
      .set({
        passwordHash,
        resetPasswordToken: null,
        resetPasswordExpires: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async setPasswordResetToken(email: string, token: string, expires: Date): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user) return undefined;

    const [updatedUser] = await db
      .update(users)
      .set({
        resetPasswordToken: token,
        resetPasswordExpires: expires,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    return updatedUser;
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.resetPasswordToken, token),
        gt(users.resetPasswordExpires, new Date())
      ))
      .limit(1);

    return user;
  }

  async clearPasswordResetToken(userId: string): Promise<void> {
    await db
      .update(users)
      .set({
        resetPasswordToken: null,
        resetPasswordExpires: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // AI Users management
  async getAIUsers(): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.isAI, true));
  }



  // User cleanup management
  async cleanupUnverifiedUsers(): Promise<{ deletedCount: number; userIds: string[] }> {
    try {
      // Find unverified email users older than 24 hours
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
      
      const unverifiedUsers = await db
        .select()
        .from(users)
        .where(and(
          eq(users.authProvider, 'email'),
          eq(users.emailVerified, false),
          sql`${users.createdAt} < ${twentyFourHoursAgo}`
        ));
      
      const userIds = unverifiedUsers.map(user => user.id);
      let deletedCount = 0;
      
      // Clean up each unverified user
      for (const user of unverifiedUsers) {
        const success = await this.cleanupUserData(user.id);
        if (success) {
          deletedCount++;
        }
      }
      
      console.log(`Cleanup completed: ${deletedCount} unverified users removed`);
      return { deletedCount, userIds };
    } catch (error) {
      console.error('Error during cleanup:', error);
      return { deletedCount: 0, userIds: [] };
    }
  }

  async cleanupUserData(userId: string): Promise<boolean> {
    try {
      // Start a transaction-like cleanup
      
      // 1. Delete user's ratings (both given and received)
      await db.delete(userRatings).where(eq(userRatings.userId, userId));
      await db.delete(userToUserRatings).where(eq(userToUserRatings.raterId, userId));
      await db.delete(userToUserRatings).where(eq(userToUserRatings.ratedUserId, userId));
      
      // 2. Delete user's follows
      await db.delete(follows).where(eq(follows.followerId, userId));
      
      // 3. Delete user's chats and messages
      const userChats = await db
        .select({ id: chats.id })
        .from(chats)
        .where(or(eq(chats.user1Id, userId), eq(chats.user2Id, userId)));
      
      for (const chat of userChats) {
        await db.delete(chatMessages).where(eq(chatMessages.chatId, chat.id));
        await db.delete(chats).where(eq(chats.id, chat.id));
      }
      
      // 4. Delete blocked user relationships
      await db.delete(blockedUsers).where(eq(blockedUsers.blockerId, userId));
      await db.delete(blockedUsers).where(eq(blockedUsers.blockedUserId, userId));
      
      // 5. Delete user's feedback
      await db.delete(feedback).where(eq(feedback.userId, userId));
      
      // 6. Delete user's profile item
      await db.delete(items).where(and(eq(items.isUser, true), eq(items.userId, userId)));
      
      // 7. Finally, delete the user account
      await db.delete(users).where(eq(users.id, userId));
      
      console.log(`User ${userId} and all associated data deleted successfully`);
      return true;
    } catch (error) {
      console.error(`Error cleaning up user ${userId}:`, error);
      return false;
    }
  }

  async getUnverifiedUsers(olderThanHours: number = 24): Promise<User[]> {
    const cutoffTime = new Date();
    cutoffTime.setHours(cutoffTime.getHours() - olderThanHours);
    
    return await db
      .select()
      .from(users)
      .where(and(
        eq(users.authProvider, 'email'),
        eq(users.emailVerified, false),
        sql`${users.createdAt} < ${cutoffTime}`
      ));
  }

  // Matches management for stable compatibility percentages
  async getStoredMatches(userId: string): Promise<Match[]> {
    return await db
      .select()
      .from(matches)
      .where(or(eq(matches.user1Id, userId), eq(matches.user2Id, userId)));
  }

  async createOrUpdateMatch(
    user1Id: string, 
    user2Id: string, 
    compatibilityPercentage: number, 
    sharedRatings: number, 
    commonItems: Array<{id: number; name: string; userRating: number; matchRating: number}>
  ): Promise<Match> {
    // Always order user IDs consistently to avoid duplicates
    const [orderedUser1Id, orderedUser2Id] = [user1Id, user2Id].sort();
    
    const [match] = await db
      .insert(matches)
      .values({
        user1Id: orderedUser1Id,
        user2Id: orderedUser2Id,
        compatibilityPercentage,
        sharedRatings,
        commonItems
      })
      .onConflictDoUpdate({
        target: [matches.user1Id, matches.user2Id],
        set: {
          compatibilityPercentage,
          sharedRatings,
          commonItems,
          updatedAt: new Date()
        }
      })
      .returning();
    
    return match;
  }

  async getMatchBetweenUsers(user1Id: string, user2Id: string): Promise<Match | undefined> {
    const [orderedUser1Id, orderedUser2Id] = [user1Id, user2Id].sort();
    
    const [match] = await db
      .select()
      .from(matches)
      .where(and(eq(matches.user1Id, orderedUser1Id), eq(matches.user2Id, orderedUser2Id)))
      .limit(1);
    
    return match;
  }

  async deleteMatch(user1Id: string, user2Id: string): Promise<boolean> {
    const [orderedUser1Id, orderedUser2Id] = [user1Id, user2Id].sort();
    
    const result = await db
      .delete(matches)
      .where(and(eq(matches.user1Id, orderedUser1Id), eq(matches.user2Id, orderedUser2Id)));
    
    return (result.rowCount || 0) > 0;
  }

  async deleteUserMatches(userId: string): Promise<number> {
    const result = await db
      .delete(matches)
      .where(or(eq(matches.user1Id, userId), eq(matches.user2Id, userId)));
    
    return result.rowCount || 0;
  }

  // Get all matches for a user (ordered newest first)
  async getAllMatchesForUser(userId: string): Promise<Match[]> {
    const result = await db
      .select()
      .from(matches)
      .where(or(eq(matches.user1Id, userId), eq(matches.user2Id, userId)))
      .orderBy(desc(matches.createdAt)); // Newest first so fresh matches appear on left
    
    return result;
  }

  // Image repair methods
  async getItemsWithMissingImages(limit: number = 50): Promise<Item[]> {
    const itemsWithMissingImages = await db
      .select()
      .from(items)
      .where(or(isNull(items.imageUrl), eq(items.imageUrl, '')))
      .limit(limit);
    return itemsWithMissingImages;
  }

  async updateItemById(itemId: number, data: Partial<Item>): Promise<Item | undefined> {
    const [updatedItem] = await db
      .update(items)
      .set(data)
      .where(eq(items.id, itemId))
      .returning();
    return updatedItem;
  }
}

export const storage = new DatabaseStorage();