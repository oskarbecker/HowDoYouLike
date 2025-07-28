/**
 * Geocoding service to convert location names to coordinates
 * Uses OpenStreetMap's Nominatim API (free, no API key required)
 */

interface GeocodeResult {
  latitude: number;
  longitude: number;
  displayName: string;
  isValid: boolean;
}

export class GeocodingService {
  private static readonly NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
  
  /**
   * Search for location suggestions as user types
   */
  static async searchLocations(query: string, limit: number = 5): Promise<any[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    try {
      const cleanQuery = query.trim();
      const url = new URL(this.NOMINATIM_URL);
      url.searchParams.set('q', cleanQuery);
      url.searchParams.set('format', 'json');
      url.searchParams.set('limit', limit.toString());
      url.searchParams.set('addressdetails', '1');
      
      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'SocialRatingApp/1.0 (contact@example.com)'
        }
      });

      if (!response.ok) {
        console.error('Location search API error:', response.status, response.statusText);
        return [];
      }

      const data = await response.json();
      
      if (!data || data.length === 0) {
        return [];
      }

      return data.map((result: any) => ({
        displayName: result.display_name,
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        type: result.type || 'location',
        importance: result.importance || 0
      })).sort((a: any, b: any) => b.importance - a.importance);

    } catch (error) {
      console.error('Location search error:', error);
      return [];
    }
  }

  /**
   * Geocode a location string to coordinates
   */
  static async geocodeLocation(location: string): Promise<GeocodeResult> {
    if (!location || location.trim().length < 2) {
      return {
        latitude: 0,
        longitude: 0,
        displayName: '',
        isValid: false
      };
    }

    try {
      const cleanLocation = location.trim();
      const url = new URL(this.NOMINATIM_URL);
      url.searchParams.set('q', cleanLocation);
      url.searchParams.set('format', 'json');
      url.searchParams.set('limit', '1');
      url.searchParams.set('addressdetails', '1');
      
      const response = await fetch(url.toString(), {
        headers: {
          'User-Agent': 'SocialRatingApp/1.0 (contact@example.com)'
        }
      });

      if (!response.ok) {
        console.error('Geocoding API error:', response.status, response.statusText);
        return {
          latitude: 0,
          longitude: 0,
          displayName: cleanLocation,
          isValid: false
        };
      }

      const data = await response.json();
      
      if (!data || data.length === 0) {
        console.log('No geocoding results found for:', cleanLocation);
        return {
          latitude: 0,
          longitude: 0,
          displayName: cleanLocation,
          isValid: false
        };
      }

      const result = data[0];
      return {
        latitude: parseFloat(result.lat),
        longitude: parseFloat(result.lon),
        displayName: result.display_name || cleanLocation,
        isValid: true
      };

    } catch (error) {
      console.error('Geocoding error:', error);
      return {
        latitude: 0,
        longitude: 0,
        displayName: location.trim(),
        isValid: false
      };
    }
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * Returns distance in kilometers
   */
  static calculateDistance(
    lat1: number, 
    lon1: number, 
    lat2: number, 
    lon2: number
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private static toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Validate if coordinates are within reasonable bounds
   */
  static isValidCoordinate(latitude: number, longitude: number): boolean {
    return (
      latitude >= -90 && latitude <= 90 &&
      longitude >= -180 && longitude <= 180 &&
      !isNaN(latitude) && !isNaN(longitude)
    );
  }
}