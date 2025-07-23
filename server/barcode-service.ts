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
  
  static async lookupProduct(barcode: string): Promise<ProductInfo | null> {
    try {
      // First try UPCItemDB (has free tier)
      const upcResult = await this.tryUPCItemDB(barcode);
      if (upcResult) return upcResult;
      
      // If no result, return a basic product with the barcode
      return {
        name: `Product ${barcode}`,
        description: `Scanned product with barcode ${barcode}`,
        barcode,
        category: "Scanned Product"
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
        return {
          name: item.title || `Product ${barcode}`,
          description: item.description || `${item.brand || 'Unknown brand'} product`,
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
}