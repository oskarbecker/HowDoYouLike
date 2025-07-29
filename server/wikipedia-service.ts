interface WikipediaPageInfo {
  title: string;
  extract: string;
  thumbnail?: {
    source: string;
    width: number;
    height: number;
  };
}

export class WikipediaService {
  static async getPageInfo(title: string): Promise<WikipediaPageInfo | null> {
    try {
      const encodedTitle = encodeURIComponent(title);
      
      // Try multiple image sizes to get the best available image
      const imageSizes = [500, 300, 250, 200];
      let bestImage = null;
      
      for (const size of imageSizes) {
        const response = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&format=json&titles=${encodedTitle}&prop=extracts|pageimages&exintro&explaintext&piprop=thumbnail&pithumbsize=${size}&origin=*`
        );
        
        if (!response.ok) continue;
        
        const data = await response.json();
        if (!data.query || !data.query.pages) continue;
        
        const pages = Object.values(data.query.pages) as any[];
        const page = pages[0];
        
        if (!page || page.missing) continue;
        
        // If we found an image, save it and try to get extract info
        if (page.thumbnail?.source && !bestImage) {
          bestImage = {
            source: page.thumbnail.source,
            width: page.thumbnail.width,
            height: page.thumbnail.height
          };
        }
        
        // Return page info with the best image found
        if (page.extract || bestImage) {
          return {
            title: page.title,
            extract: page.extract || '',
            thumbnail: bestImage || undefined
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error('Wikipedia API error:', error);
      return null;
    }
  }
  
  static async enrichItemWithWikipediaData(itemName: string): Promise<{ description: string; wikipediaUrl: string; imageUrl?: string } | null> {
    try {
      const pageInfo = await this.getPageInfo(itemName);
      if (!pageInfo) return null;
      
      const result = {
        description: pageInfo.extract.slice(0, 500) + (pageInfo.extract.length > 500 ? '...' : ''),
        wikipediaUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(pageInfo.title)}`,
        imageUrl: pageInfo.thumbnail?.source
      };
      
      return result;
    } catch (error) {
      console.error('Error enriching item with Wikipedia data:', error);
      return null;
    }
  }
}