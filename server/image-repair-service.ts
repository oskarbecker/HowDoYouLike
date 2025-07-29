// This service is integrated directly into routes.ts
// See /api/repair-images endpoint for implementation

export class ImageRepairService {
  static async repairMissingImages(limit: number = 50): Promise<{
    repaired: number;
    failed: string[];
    total: number;
  }> {
    console.log('Starting image repair process...');
    
    try {
      // Get all items with missing images
      const itemsWithMissingImages = await storage.getItemsWithMissingImages(limit);
      console.log(`Found ${itemsWithMissingImages.length} items with missing images`);
      
      let repaired = 0;
      const failed: string[] = [];
      
      for (const item of itemsWithMissingImages) {
        try {
          console.log(`Attempting to repair image for: ${item.name}`);
          
          // Try to get Wikipedia data for this item
          const wikipediaData = await WikipediaService.enrichItemWithWikipediaData(item.name);
          
          if (wikipediaData?.imageUrl) {
            // Verify the image URL works
            const imageResponse = await fetch(wikipediaData.imageUrl, { method: 'HEAD' });
            if (imageResponse.ok) {
              // Update the item with the image
              await storage.updateItem(item.id, { imageUrl: wikipediaData.imageUrl });
              console.log(`✓ Repaired image for: ${item.name} -> ${wikipediaData.imageUrl}`);
              repaired++;
            } else {
              console.log(`✗ Image URL not accessible for: ${item.name}`);
              failed.push(item.name);
            }
          } else {
            console.log(`✗ No image found for: ${item.name}`);
            failed.push(item.name);
          }
          
          // Small delay to be respectful to Wikipedia API
          await new Promise(resolve => setTimeout(resolve, 200));
          
        } catch (error) {
          console.error(`Error repairing image for ${item.name}:`, error);
          failed.push(item.name);
        }
      }
      
      console.log(`Image repair completed: ${repaired} repaired, ${failed.length} failed`);
      
      return {
        repaired,
        failed,
        total: itemsWithMissingImages.length
      };
    } catch (error) {
      console.error('Error in image repair process:', error);
      throw error;
    }
  }
  
  static async repairSpecificItem(itemId: number): Promise<boolean> {
    try {
      const item = await storage.getItem(itemId);
      if (!item) {
        console.log(`Item with ID ${itemId} not found`);
        return false;
      }
      
      if (item.imageUrl) {
        console.log(`Item ${item.name} already has an image`);
        return true;
      }
      
      console.log(`Repairing image for: ${item.name}`);
      
      // Try to get Wikipedia data
      const wikipediaData = await WikipediaService.enrichItemWithWikipediaData(item.name);
      
      if (wikipediaData?.imageUrl) {
        // Verify the image URL works
        const imageResponse = await fetch(wikipediaData.imageUrl, { method: 'HEAD' });
        if (imageResponse.ok) {
          await storage.updateItem(item.id, { imageUrl: wikipediaData.imageUrl });
          console.log(`✓ Repaired image for: ${item.name} -> ${wikipediaData.imageUrl}`);
          return true;
        }
      }
      
      console.log(`✗ Could not find working image for: ${item.name}`);
      return false;
    } catch (error) {
      console.error(`Error repairing image for item ${itemId}:`, error);
      return false;
    }
  }
}