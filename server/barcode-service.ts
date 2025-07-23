interface ProductInfo {
  name: string;
  description: string;
  imageUrl?: string;
  brand?: string;
  category?: string;
  barcode: string;
}

export class BarcodeService {
  private static readonly UPC_DATABASE_URL = "https://api.upcitemdb.com/prod/trial/lookup";
  private static readonly OPENGTIN_DATABASE_URL = "http://opengtindb.org";
  private static readonly OPENGTIN_USERID = "400000000"; // Test user ID for development
  
  private static truncateDescription(text: string, maxLines: number = 3): string {
    // Remove excessive whitespace and normalize
    let cleaned = text.replace(/\s+/g, ' ').trim();
    
    // If it's an ingredient list, just take the first part
    if (cleaned.includes('INGREDIENTS:')) {
      const parts = cleaned.split(/[,\.]\s*(?=[A-Z])/);
      cleaned = parts.slice(0, 3).join(', ');
    } else {
      // For other descriptions, split by sentences
      const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
      cleaned = sentences.slice(0, maxLines).join('. ').trim();
    }
    
    // Limit total length
    if (cleaned.length > 150) {
      cleaned = cleaned.substring(0, 150) + '...';
    }
    
    return cleaned;
  }
  
  static async lookupProduct(barcode: string): Promise<ProductInfo | null> {
    try {
      // Try UPCItemDB first (has free tier)
      const upcResult = await this.tryUPCItemDB(barcode);
      if (upcResult) return upcResult;
      
      // Try OpenGTINDB as backup
      const gtinResult = await this.tryOpenGTINDB(barcode);
      if (gtinResult) return gtinResult;
      
      // If no result from any database, return a helpful fallback
      return {
        name: `Unknown Product`,
        description: `Product scanned but not found in database. Barcode: ${barcode}. You can still rate this item based on your experience with the product.`,
        barcode,
        category: "Unknown Product"
      };
    } catch (error) {
      console.error("Barcode lookup error:", error);
      return null;
    }
  }
  
  private static async tryUPCItemDB(barcode: string): Promise<ProductInfo | null> {
    try {
      const response = await fetch(`${this.UPC_DATABASE_URL}?upc=${barcode}`, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'HowDoYouLike/1.0'
        }
      });
      
      if (!response.ok) {
        console.log(`UPCItemDB returned ${response.status}: ${response.statusText}`);
        return null;
      }
      
      const data = await response.json();
      
      if (data.items && data.items.length > 0) {
        const item = data.items[0];
        const rawDescription = item.description || `${item.brand || 'Unknown brand'} product`;
        return {
          name: item.title || `Unknown Product`,
          description: this.truncateDescription(rawDescription),
          imageUrl: item.images && item.images.length > 0 ? item.images[0] : undefined,
          brand: item.brand,
          category: item.category,
          barcode
        };
      }
      
      return null;
    } catch (error) {
      console.error("UPCItemDB lookup failed:", error);
      return null;
    }
  }

  private static async tryOpenGTINDB(barcode: string): Promise<ProductInfo | null> {
    try {
      const response = await fetch(`${this.OPENGTIN_DATABASE_URL}/?ean=${barcode}&cmd=query&queryid=${this.OPENGTIN_USERID}`, {
        headers: {
          'User-Agent': 'HowDoYouLike/1.0'
        }
      });
      
      if (!response.ok) {
        console.log(`OpenGTINDB returned ${response.status}: ${response.statusText}`);
        return null;
      }
      
      const textData = await response.text();
      
      // OpenGTINDB returns plain text, not JSON
      if (textData && !textData.includes("error=1") && textData.trim().length > 0) {
        // Parse the text response - it contains key=value pairs
        const lines = textData.split('\n');
        const productData: any = {};
        
        for (const line of lines) {
          if (line.includes('=')) {
            const [key, ...valueParts] = line.split('=');
            const value = valueParts.join('=').trim();
            if (value) {
              productData[key.trim()] = value;
            }
          }
        }
        
        if (productData.name || productData.detailname) {
          const name = productData.detailname || productData.name || `Product ${barcode}`;
          const description = productData.descr || 
                            productData.detailname ||
                            `${productData.vendor || 'Unknown vendor'} product`;
          
          return {
            name: this.truncateDescription(name),
            description: this.truncateDescription(description),
            imageUrl: undefined, // OpenGTINDB doesn't provide image URLs
            brand: productData.vendor,
            category: productData.maincat,
            barcode
          };
        }
      }
      
      return null;
    } catch (error) {
      console.error("OpenGTINDB lookup failed:", error);
      return null;
    }
  }
}