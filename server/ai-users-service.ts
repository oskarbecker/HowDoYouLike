import { storage } from "./storage";
import type { User } from "@shared/schema";

interface MatchingPreferences {
  gender?: 'male' | 'female';
  minAge: number;
  maxAge: number;
  location?: { lat: number; lng: number };
  distanceLimit: number;
}

// Common German first names and last names for realistic AI users
const GERMAN_FIRST_NAMES = {
  male: [
    "Alexander", "Andreas", "Christian", "Daniel", "David", "Dennis", "Florian", "Jan", "Jonas", "Julian",
    "Kevin", "Lars", "Lukas", "Marcel", "Marco", "Mario", "Markus", "Martin", "Matthias", "Max",
    "Michael", "Nico", "Oliver", "Patrick", "Paul", "Peter", "Philipp", "Rafael", "Robert", "Sebastian",
    "Stefan", "Thomas", "Tim", "Tobias", "Tom", "Benjamin", "Felix", "Leon", "Luca", "Noah",
    "Finn", "Elias", "Henry", "Emil", "Anton", "Moritz", "Jakob", "Samuel", "Leo", "Johannes",
    "Gabriel", "Raphael", "Carl", "Vincent", "Aaron", "Adrian", "Erik", "Fabian", "Jannik", "Kai",
    "Liam", "Marius", "Nils", "Oscar", "Simon", "Timo", "Yannik", "Dominik", "Frederick", "Georg",
    "Hendrik", "Ivan", "Jens", "Klaus", "Ludwig", "Maximilian", "Nicolas", "Otto", "Pascal", "Quentin",
    "Richard", "Sven", "Theo", "Ulrich", "Viktor", "Wilhelm", "Xavier", "Yannick", "Zacharias", "Bruno",
    "Constantin", "Damian", "Edmund", "Franz", "Gustav", "Hans", "Ingo", "Joachim", "Konstantin", "Lorenz"
  ],
  female: [
    "Anna", "Emma", "Hannah", "Lea", "Leonie", "Lina", "Marie", "Mia", "Sarah", "Sophia",
    "Laura", "Lisa", "Julia", "Lena", "Nina", "Jana", "Katharina", "Michelle", "Nadine", "Sandra",
    "Stefanie", "Vanessa", "Andrea", "Christina", "Diana", "Eva", "Franziska", "Gina", "Isabel", "Jasmin",
    "Karin", "Linda", "Manuela", "Nicole", "Petra", "Regina", "Sabine", "Tanja", "Ute", "Vera",
    "Clara", "Elena", "Frieda", "Greta", "Hanna", "Ida", "Johanna", "Klara", "Luna", "Maja",
    "Nele", "Olivia", "Paula", "Rosa", "Stella", "Thea", "Uma", "Victoria", "Wilma", "Zara",
    "Amelie", "Ava", "Charlotte", "Emilia", "Fiona", "Grace", "Helen", "Iris", "Joy", "Kate",
    "Lara", "Mila", "Nora", "Ophelia", "Penelope", "Quinn", "Ruby", "Selma", "Tina", "Ursula",
    "Valerie", "Wanda", "Xenia", "Yvonne", "Zoe", "Bianca", "Celina", "Delia", "Elsa", "Felicia",
    "Gloria", "Hilda", "Inga", "Jule", "Kim", "Lotte", "Marlene", "Nia", "Olga", "Pia"
  ]
};

const GERMAN_LAST_NAMES = [
  "Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Schulz", "Hoffmann",
  "Schäfer", "Koch", "Bauer", "Richter", "Klein", "Wolf", "Schröder", "Neumann", "Schwarz", "Zimmermann",
  "Braun", "Krüger", "Hofmann", "Hartmann", "Lange", "Schmitt", "Werner", "Schmitz", "Krause", "Meier",
  "Lehmann", "Schmid", "Schulze", "Maier", "Köhler", "Herrmann", "König", "Walter", "Mayer", "Huber",
  "Kaiser", "Fuchs", "Peters", "Lang", "Scholz", "Möller", "Weiß", "Jung", "Hahn", "Schubert",
  "Winkel", "Berger", "Winkler", "Roth", "Beck", "Lorenz", "Baumann", "Franke", "Albrecht", "Ludwig",
  "Decker", "Kuhn", "Kraus", "Henkel", "Engel", "Ullrich", "Sommer", "Sauer", "Russ", "Vogel",
  "Stein", "Jäger", "Otto", "Seidel", "Groß", "Brandt", "Hauser", "Kraft", "Koller", "Weiss",
  "Hansen", "Richter", "Huber", "Frey", "Lenz", "Stark", "Pfeiffer", "Vogt", "Sauer", "Arnold",
  "Busch", "Blum", "Förster", "Ernst", "Wolf", "Berg", "Thomas", "Berger", "Graf", "Homann"
];

// Frankfurt area locations (within 50km radius)
const FRANKFURT_AREA_LOCATIONS = [
  { lat: 50.1109, lng: 8.6821, name: "Frankfurt am Main" },
  { lat: 50.0833, lng: 8.2400, name: "Wiesbaden" },
  { lat: 50.0755, lng: 8.2394, name: "Mainz" },
  { lat: 50.0379, lng: 8.5622, name: "Offenbach am Main" },
  { lat: 49.8728, lng: 8.6512, name: "Darmstadt" },
  { lat: 50.2794, lng: 8.5472, name: "Bad Homburg" },
  { lat: 50.3569, lng: 8.7558, name: "Friedberg" },
  { lat: 50.0840, lng: 8.9429, name: "Hanau" },
  { lat: 50.1155, lng: 8.4866, name: "Hofheim am Taunus" },
  { lat: 50.2026, lng: 8.5218, name: "Oberursel" },
  { lat: 50.1697, lng: 8.5335, name: "Bad Vilbel" },
  { lat: 50.0415, lng: 8.7791, name: "Rodgau" },
  { lat: 49.9917, lng: 8.4756, name: "Rüsselsheim" },
  { lat: 50.1264, lng: 8.9044, name: "Gelnhausen" },
  { lat: 50.2167, lng: 8.7833, name: "Büdingen" }
];

// Exactly 5 AI users that match user settings (female, age 18-32, near Frankfurt) - kept for backward compatibility
const AI_USER_PROFILES = [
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
    // Find closest Frankfurt area location
    const closest = FRANKFURT_AREA_LOCATIONS.find(loc => 
      Math.abs(loc.lat - location.lat) < 0.01 && Math.abs(loc.lng - location.lng) < 0.01
    );
    return closest?.name || 'Frankfurt area';
  }

  // Generate large number of AI users
  async generateBulkAIUsers(maleCount: number = 200, femaleCount: number = 200): Promise<{ created: number; existing: number }> {
    console.log(`Starting bulk AI user generation: ${maleCount} males, ${femaleCount} females`);
    
    const existingAIUsers = await storage.getAIUsers();
    const existingUsernames = new Set(
      existingAIUsers
        .filter(u => u.firstName && u.lastName)
        .map(u => `${u.firstName!.toLowerCase()}-${u.lastName!.toLowerCase()}`)
    );

    let created = 0;
    let existing = 0;

    // Generate male AI users
    for (let i = 0; i < maleCount; i++) {
      const profile = this.generateRandomProfile('male');
      const profileKey = `${profile.firstName.toLowerCase()}-${profile.lastName.toLowerCase()}`;
      
      if (!existingUsernames.has(profileKey)) {
        try {
          await this.createBulkAIUser(profile);
          existingUsernames.add(profileKey);
          created++;
          
          if (created % 20 === 0) {
            console.log(`Created ${created} AI users so far...`);
          }
        } catch (error) {
          console.error(`Failed to create AI user ${profile.firstName} ${profile.lastName}:`, error);
        }
      } else {
        existing++;
      }
    }

    // Generate female AI users
    for (let i = 0; i < femaleCount; i++) {
      const profile = this.generateRandomProfile('female');
      const profileKey = `${profile.firstName.toLowerCase()}-${profile.lastName.toLowerCase()}`;
      
      if (!existingUsernames.has(profileKey)) {
        try {
          await this.createBulkAIUser(profile);
          existingUsernames.add(profileKey);
          created++;
          
          if (created % 20 === 0) {
            console.log(`Created ${created} AI users so far...`);
          }
        } catch (error) {
          console.error(`Failed to create AI user ${profile.firstName} ${profile.lastName}:`, error);
        }
      } else {
        existing++;
      }
    }

    console.log(`Bulk AI user generation completed: ${created} created, ${existing} already existed`);
    return { created, existing };
  }

  private generateRandomProfile(gender: 'male' | 'female') {
    const firstNames = GERMAN_FIRST_NAMES[gender];
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = GERMAN_LAST_NAMES[Math.floor(Math.random() * GERMAN_LAST_NAMES.length)];
    const location = FRANKFURT_AREA_LOCATIONS[Math.floor(Math.random() * FRANKFURT_AREA_LOCATIONS.length)];
    const age = Math.floor(Math.random() * 37) + 18; // Ages 18-54
    
    // Generate profile image URL
    const imageGender = gender === 'male' ? 'men' : 'women';
    const imageNumber = Math.floor(Math.random() * 95) + 1; // RandomUser has 0-99
    const profileImageUrl = `https://randomuser.me/api/portraits/${imageGender}/${imageNumber}.jpg`;

    return {
      firstName,
      lastName,
      gender,
      age,
      location,
      profileImageUrl
    };
  }

  private async createBulkAIUser(profile: any): Promise<User> {
    const dateOfBirth = this.calculateDateOfBirth(profile.age);
    
    const userData = {
      id: `ai-${profile.firstName.toLowerCase()}-${profile.lastName.toLowerCase()}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      firstName: profile.firstName,
      lastName: profile.lastName,
      gender: profile.gender,
      dateOfBirth,
      profileImageUrl: profile.profileImageUrl,
      profileImages: [profile.profileImageUrl],
      latitude: profile.location.lat,
      longitude: profile.location.lng,
      location: profile.location.name,
      lookingFor: 'everyone',
      minAge: Math.max(18, profile.age - 15),
      maxAge: Math.min(100, profile.age + 15),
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
    
    // Generate some ratings for the AI user (fewer than the original AI users to speed up)
    await this.generateLimitedAIUserRatings(user.id);

    return user;
  }

  async generateLimitedAIUserRatings(userId: string): Promise<void> {
    try {
      // Get some existing items to rate
      const allItems = await storage.getItems();
      const regularItems = allItems.filter((item: any) => !item.isUser);
      
      if (regularItems.length === 0) return;

      // Create fewer ratings for bulk AI users (3-6 ratings to speed up generation)
      const numRatings = Math.floor(Math.random() * 4) + 3; // 3-6 ratings
      const selectedItems = this.shuffleArray([...regularItems]).slice(0, numRatings);
      
      for (const item of selectedItems) {
        const rating = this.generateRealisticRating();
        
        await storage.createUserRating({
          userId,
          itemId: item.id,
          rating
        });
      }
    } catch (error) {
      console.error(`Error generating ratings for AI user ${userId}:`, error);
    }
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