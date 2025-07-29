import { storage } from "./storage";
import type { User } from "@shared/schema";

interface MatchingPreferences {
  gender?: 'male' | 'female';
  minAge: number;
  maxAge: number;
  location?: { lat: number; lng: number };
  distanceLimit: number;
}

// Pre-defined AI user profiles - Frankfurt area focused for matching
const AI_USER_PROFILES = [
  {
    firstName: "Emma",
    lastName: "Müller",
    gender: "female",
    age: 28,
    location: { lat: 50.1109, lng: 8.6821 }, // Frankfurt am Main
    bio: "Coffee enthusiast and book lover",
    profileImageUrl: "https://randomuser.me/api/portraits/women/1.jpg"
  },
  {
    firstName: "James",
    lastName: "Wilson",
    gender: "male", 
    age: 32,
    location: { lat: 50.1109, lng: 8.6821 }, // Frankfurt am Main
    bio: "Outdoor adventurer and tech enthusiast",
    profileImageUrl: "https://randomuser.me/api/portraits/men/1.jpg"
  },
  {
    firstName: "Sophia",
    lastName: "Weber",
    gender: "female",
    age: 26,
    location: { lat: 50.0833, lng: 8.2400 }, // Wiesbaden (nearby)
    bio: "Artist and yoga instructor",
    profileImageUrl: "https://randomuser.me/api/portraits/women/2.jpg"
  },
  {
    firstName: "Michael",
    lastName: "Brown",
    gender: "male",
    age: 29,
    location: { lat: 50.0379, lng: 8.5622 }, // Offenbach (nearby)
    bio: "Software engineer and musician",
    profileImageUrl: "https://randomuser.me/api/portraits/men/2.jpg"
  },
  {
    firstName: "Isabella",
    lastName: "Fischer",
    gender: "female",
    age: 24,
    location: { lat: 50.0379, lng: 8.5622 }, // Offenbach (nearby)
    bio: "Fashion designer and creative",
    profileImageUrl: "https://randomuser.me/api/portraits/women/3.jpg"
  },
  {
    firstName: "David",
    lastName: "Taylor",
    gender: "male",
    age: 35,
    location: { lat: 50.1213, lng: 8.6654 }, // Frankfurt am Main
    bio: "Chef and food blogger",
    profileImageUrl: "https://randomuser.me/api/portraits/men/3.jpg"
  },
  {
    firstName: "Olivia",
    lastName: "Schmidt",
    gender: "female",
    age: 27,
    location: { lat: 50.1213, lng: 8.6654 }, // Frankfurt am Main
    bio: "Doctor and fitness enthusiast",
    profileImageUrl: "https://randomuser.me/api/portraits/women/4.jpg"
  },
  {
    firstName: "Christopher",
    lastName: "Thomas",
    gender: "male",
    age: 31,
    location: { lat: 50.0833, lng: 8.2400 }, // Wiesbaden (nearby)
    bio: "Travel photographer and hiker",
    profileImageUrl: "https://randomuser.me/api/portraits/men/4.jpg"
  },
  {
    firstName: "Lila",
    lastName: "Wagner",
    gender: "female",
    age: 25,
    location: { lat: 50.0755, lng: 8.2394 }, // Mainz (nearby Frankfurt)
    bio: "Photographer and nature lover",
    profileImageUrl: "https://randomuser.me/api/portraits/women/5.jpg"
  },
  // Additional AI users to ensure enough matches
  {
    firstName: "Anna",
    lastName: "Klein",
    gender: "female",
    age: 30,
    location: { lat: 50.0755, lng: 8.2394 }, // Mainz (nearby Frankfurt)
    bio: "Marketing professional and runner",
    profileImageUrl: "https://randomuser.me/api/portraits/women/6.jpg"
  },
  {
    firstName: "Sarah",
    lastName: "Becker",
    gender: "female",
    age: 23,
    location: { lat: 50.1109, lng: 8.6821 }, // Frankfurt am Main
    bio: "Student and volunteer",
    profileImageUrl: "https://randomuser.me/api/portraits/women/7.jpg"
  },
  {
    firstName: "Max",
    lastName: "Richter",
    gender: "male",
    age: 28,
    location: { lat: 50.1213, lng: 8.6654 }, // Frankfurt am Main
    bio: "Architect and cyclist",
    profileImageUrl: "https://randomuser.me/api/portraits/men/5.jpg"
  },
  {
    firstName: "Julia",
    lastName: "Hoffmann",
    gender: "female",
    age: 33,
    location: { lat: 50.0379, lng: 8.5622 }, // Offenbach (nearby)
    bio: "Teacher and artist",
    profileImageUrl: "https://randomuser.me/api/portraits/women/8.jpg"
  },
  {
    firstName: "Tim",
    lastName: "Meyer",
    gender: "male",
    age: 26,
    location: { lat: 50.0833, lng: 8.2400 }, // Wiesbaden (nearby)
    bio: "Engineer and gamer",
    profileImageUrl: "https://randomuser.me/api/portraits/men/6.jpg"
  },
  {
    firstName: "Lisa",
    lastName: "Schwarz",
    gender: "female",
    age: 29,
    location: { lat: 50.0755, lng: 8.2394 }, // Mainz (nearby Frankfurt)
    bio: "Nurse and dancer",
    profileImageUrl: "https://randomuser.me/api/portraits/women/9.jpg"
  },
  {
    firstName: "Patrick",
    lastName: "Koch",
    gender: "male",
    age: 34,
    location: { lat: 50.1109, lng: 8.6821 }, // Frankfurt am Main
    bio: "Business consultant and traveler",
    profileImageUrl: "https://randomuser.me/api/portraits/men/7.jpg"
  },
  // Fresh match users - only used for new matches after reset
  {
    firstName: "Luna",
    lastName: "Meyer",
    gender: "female",
    age: 24,
    location: { lat: 50.1109, lng: 8.6821 }, // Frankfurt am Main
    bio: "Environmental scientist and dancer",
    profileImageUrl: "https://randomuser.me/api/portraits/women/10.jpg"
  },
  {
    firstName: "Nina",
    lastName: "Koller",
    gender: "female",
    age: 26,
    location: { lat: 50.0833, lng: 8.2400 }, // Wiesbaden (nearby)
    bio: "Teacher and book lover",
    profileImageUrl: "https://randomuser.me/api/portraits/women/11.jpg"
  },
  {
    firstName: "Mila",
    lastName: "Neumann",
    gender: "female",
    age: 28,
    location: { lat: 50.0755, lng: 8.2394 }, // Mainz (nearby Frankfurt)
    bio: "Veterinarian and animal lover",
    profileImageUrl: "https://randomuser.me/api/portraits/women/12.jpg"
  },
  {
    firstName: "Elena",
    lastName: "Kraft",
    gender: "female",
    age: 29,
    location: { lat: 50.1213, lng: 8.6654 }, // Frankfurt am Main
    bio: "Journalist and traveler",
    profileImageUrl: "https://randomuser.me/api/portraits/women/13.jpg"
  },
  {
    firstName: "Zara",
    lastName: "Jung",
    gender: "female",
    age: 27,
    location: { lat: 50.0379, lng: 8.5622 }, // Offenbach (nearby)
    bio: "Graphic designer and coffee enthusiast",
    profileImageUrl: "https://randomuser.me/api/portraits/women/14.jpg"
  }
];

class AIUsersService {
  async ensureAIUsersExist(): Promise<void> {
    const existingAIUsers = await storage.getAIUsers();
    const existingUsernames = new Set(
      existingAIUsers
        .filter(u => u.firstName && u.lastName)
        .map(u => `${u.firstName!.toLowerCase()}-${u.lastName!.toLowerCase()}`)
    );
    
    for (const profile of AI_USER_PROFILES) {
      const profileKey = `${profile.firstName.toLowerCase()}-${profile.lastName.toLowerCase()}`;
      
      if (!existingUsernames.has(profileKey)) {
        try {
          console.log(`Creating AI user: ${profile.firstName} ${profile.lastName}`);
          await this.createAIUser(profile);
          existingUsernames.add(profileKey); // Prevent duplicate creation in same run
        } catch (error) {
          console.error(`Failed to create AI user ${profile.firstName} ${profile.lastName}:`, error);
        }
      }
    }
  }

  private async createAIUser(profile: typeof AI_USER_PROFILES[0]): Promise<User> {
    const dateOfBirth = this.calculateDateOfBirth(profile.age);
    
    const userData = {
      id: `ai-${profile.firstName.toLowerCase()}-${profile.lastName.toLowerCase()}-${Date.now()}`,
      firstName: profile.firstName,
      lastName: profile.lastName,
      gender: profile.gender,
      dateOfBirth,
      profileImageUrl: profile.profileImageUrl,
      profileImages: [profile.profileImageUrl],
      latitude: profile.location.lat,
      longitude: profile.location.lng,
      location: this.getLocationName(profile.location),
      lookingFor: 'everyone',
      minAge: Math.max(18, profile.age - 10),
      maxAge: Math.min(100, profile.age + 10),
      distanceLimit: 50,
      showLocation: true,
      isAI: true,
      authProvider: 'ai' as any,
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    // Create the AI user
    const user = await storage.upsertUser(userData);
    
    // The upsertUser method in storage automatically creates user items
    // so we don't need to create it manually here anymore

    // Generate some ratings for the AI user to enable conversation starters
    await this.generateAIUserRatings(user.id);

    console.log(`Created AI user: ${profile.firstName} ${profile.lastName}`);
    return user;
  }

  private calculateDateOfBirth(age: number): string {
    const birthYear = new Date().getFullYear() - age;
    const birthMonth = Math.floor(Math.random() * 12) + 1;
    const birthDay = Math.floor(Math.random() * 28) + 1;
    return `${birthYear}-${birthMonth.toString().padStart(2, '0')}-${birthDay.toString().padStart(2, '0')}`;
  }

  private getLocationName(location: { lat: number; lng: number }): string {
    const locations: { [key: string]: string } = {
      '40.7128,-74.0060': 'New York, NY',
      '34.0522,-118.2437': 'Los Angeles, CA',
      '41.8781,-87.6298': 'Chicago, IL',
      '37.7749,-122.4194': 'San Francisco, CA',
      '25.7617,-80.1918': 'Miami, FL',
      '47.6062,-122.3321': 'Seattle, WA',
      '42.3601,-71.0589': 'Boston, MA',
      '39.7392,-104.9903': 'Denver, CO'
    };
    
    const key = `${location.lat},${location.lng}`;
    return locations[key] || 'Unknown Location';
  }

  async getAIUsersForMatching(
    userId: string, 
    preferences: MatchingPreferences
  ): Promise<User[]> {
    const allAIUsers = await storage.getAIUsers();
    
    const filteredUsers = allAIUsers.filter(user => {
      // Skip if user doesn't match gender preference
      if (preferences.gender && user.gender !== preferences.gender) {
        console.log(`Filtering out AI user ${user.firstName} - gender mismatch: ${user.gender} vs preferred ${preferences.gender}`);
        return false;
      }
      
      // Check age compatibility
      if (user.dateOfBirth) {
        const age = this.calculateAge(user.dateOfBirth);
        if (age < preferences.minAge || age > preferences.maxAge) {
          console.log(`Filtering out AI user ${user.firstName} - age mismatch: ${age} vs range ${preferences.minAge}-${preferences.maxAge}`);
          return false;
        }
      }
      
      // Check distance if location is provided - be more lenient for AI users
      if (preferences.location && user.latitude && user.longitude && preferences.distanceLimit < 999999) {
        const distance = this.calculateDistance(
          preferences.location.lat,
          preferences.location.lng,
          user.latitude,
          user.longitude
        );
        
        if (distance > preferences.distanceLimit) {
          console.log(`Filtering out AI user ${user.firstName} - distance: ${distance.toFixed(1)}km > ${preferences.distanceLimit}km`);
          return false;
        }
      }
      
      console.log(`AI user ${user.firstName} passed all filters`);
      return true;
    });

    console.log(`Found ${filteredUsers.length} matching AI users out of ${allAIUsers.length} total`);
    return filteredUsers.slice(0, 6); // Return up to 6 AI users to ensure 5 matches
  }

  private calculateAge(dateOfBirth: string): number {
    const birthDate = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  async generateAIUserRatings(userId: string): Promise<void> {
    try {
      // Get some existing items to rate
      const allItems = await storage.getItems();
      const regularItems = allItems.filter((item: any) => !item.isUser);
      
      if (regularItems.length === 0) return;

      // Create 8-12 realistic ratings for the AI user
      const numRatings = Math.floor(Math.random() * 5) + 8; // 8-12 ratings
      const selectedItems = this.shuffleArray([...regularItems]).slice(0, numRatings);
      
      for (const item of selectedItems) {
        // Generate realistic ratings with some variation
        // More likely to rate 6-9, less likely to rate very low or perfect 10
        const rating = this.generateRealisticRating();
        
        await storage.createUserRating({
          userId,
          itemId: item.id,
          rating
        });
      }
      
      console.log(`Generated ${selectedItems.length} ratings for AI user ${userId}`);
    } catch (error) {
      console.error(`Failed to generate ratings for AI user ${userId}:`, error);
    }
  }

  private generateRealisticRating(): number {
    const rand = Math.random();
    
    // Distribution: 
    // 0-1: 5% chance
    // 2-4: 15% chance  
    // 5-7: 40% chance
    // 8-9: 35% chance
    // 10: 5% chance
    
    if (rand < 0.05) return Math.floor(Math.random() * 2); // 0-1
    if (rand < 0.20) return Math.floor(Math.random() * 3) + 2; // 2-4
    if (rand < 0.60) return Math.floor(Math.random() * 3) + 5; // 5-7
    if (rand < 0.95) return Math.floor(Math.random() * 2) + 8; // 8-9
    return 10; // 10
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  // Method to generate ratings for existing AI users that don't have any yet
  async generateRatingsForExistingAIUser(userId: string): Promise<void> {
    return this.generateAIUserRatings(userId);
  }
}

export const aiUsersService = new AIUsersService();