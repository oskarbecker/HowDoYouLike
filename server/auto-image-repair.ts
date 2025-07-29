import { storage } from './storage';

// Auto-repair images when items are fetched
export async function ensureItemHasImage(item: any): Promise<any> {
  // If item already has a working image, return as-is
  if (item.imageUrl) {
    try {
      const response = await fetch(item.imageUrl, { method: 'HEAD' });
      if (response.ok) {
        return item;
      }
    } catch (error) {
      console.log(`Image URL failed for ${item.name}, attempting repair...`);
    }
  }

  // Try to get image from Wikipedia
  try {
    const pageInfoUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.name)}`;
    const response = await fetch(pageInfoUrl);
    
    if (response.ok) {
      const data = await response.json();
      if (data.thumbnail?.source && data.thumbnail.source.includes('wikipedia')) {
        // Update the item in database
        await storage.updateItem(item.id, { imageUrl: data.thumbnail.source });
        console.log(`Auto-repaired image for: ${item.name}`);
        return { ...item, imageUrl: data.thumbnail.source };
      }
    }
  } catch (error) {
    console.error(`Failed to auto-repair image for ${item.name}:`, error);
  }

  return item;
}

// Batch repair function for immediate use
export async function repairAllMissingImages(): Promise<void> {
  try {
    const itemsWithoutImages = await storage.getItemsWithMissingImages(50);
    console.log(`Auto-repairing ${itemsWithoutImages.length} items without images...`);
    
    for (const item of itemsWithoutImages) {
      await ensureItemHasImage(item);
      // Small delay to be respectful to APIs
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log('Auto-repair completed');
  } catch (error) {
    console.error('Auto-repair failed:', error);
  }
}