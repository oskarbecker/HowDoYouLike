// Simple script to create AI users
import { aiUsersService } from './server/ai-users-service.js';

async function createUsers() {
  console.log('Starting AI user creation...');
  try {
    const result = await aiUsersService.generateBulkAIUsers(200, 200);
    console.log(`AI user creation completed: ${result.created} created, ${result.existing} already existed`);
  } catch (error) {
    console.error('Error creating AI users:', error);
  }
}

createUsers();