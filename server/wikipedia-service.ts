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
      const response = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&format=json&titles=${encodedTitle}&prop=extracts|pageimages&exintro&explaintext&piprop=thumbnail&pithumbsize=500&origin=*`
      );
      
      if (!response.ok) return null;
      
      const data = await response.json();
      
      if (!data.query || !data.query.pages) return null;
      
      const pages = Object.values(data.query.pages) as any[];
      const page = pages[0];
      
      if (!page || page.missing) return null;
      
      return {
        title: page.title,
        extract: page.extract || '',
        thumbnail: page.thumbnail ? {
          source: page.thumbnail.source,
          width: page.thumbnail.width,
          height: page.thumbnail.height
        } : undefined
      };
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