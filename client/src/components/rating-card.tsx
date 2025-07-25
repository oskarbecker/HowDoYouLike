import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { RatingInput } from "@/components/rating-input";
import { Link } from "wouter";
import type { ItemWithRating } from "@shared/schema";

interface RatingCardProps {
  item: ItemWithRating;
}

export function RatingCard({ item }: RatingCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const ratingMutation = useMutation({
    mutationFn: async (rating: number) => {
      // If this is a Wikipedia item (string ID starting with wiki_), create it first
      if (typeof item.id === 'string' && (item.id as string).startsWith('wiki_') && (item as any)._isWikipediaItem) {
        try {
          const createResponse = await apiRequest("POST", `/api/items/from-wikipedia`, {
            title: item.name,
            snippet: item.description,
            imageUrl: item.imageUrl,
            pageid: (item as any)._wikipediaPageId,
          });
          const newItem = await createResponse.json();
          
          // Now rate the newly created item
          const rateResponse = await apiRequest("POST", `/api/items/${newItem.id}/rate`, { rating });
          return { ...await rateResponse.json(), newItemId: newItem.id };
        } catch (error: any) {
          // If item already exists (409 error), get the existing item and rate it
          if (error.message?.includes('409')) {
            try {
              const errorData = JSON.parse(error.message.split('409: ')[1] || '{}');
              if (errorData.item) {
                const rateResponse = await apiRequest("POST", `/api/items/${errorData.item.id}/rate`, { rating });
                const ratingResult = await rateResponse.json();
                return { ...ratingResult, newItemId: errorData.item.id };
              }
            } catch (parseError) {
              // If we can't parse the error, try to find the item by name
              console.log('Error parsing 409 response, trying to find item by name:', item.name);
              // For now, we'll throw the original error and let the user try again
              throw error;
            }
          }
          throw error;
        }
      } else {
        // Regular item rating
        const response = await apiRequest("POST", `/api/items/${item.id}/rate`, { rating });
        return await response.json();
      }
    },
    onSuccess: (result) => {
      const newRating = result.rating ? result : result; // Handle both response formats
      const actualItemId = result.newItemId || item.id; // Use new item ID if available
      
      // If this was a Wikipedia item that got created, we need to add it to the main feed
      if (result.newItemId && typeof item.id === 'string' && (item.id as string).startsWith('wiki_')) {
        // Create the new item object for the main feed
        const newItem = {
          ...item,
          id: actualItemId,
          userRating: newRating,
          hasRated: true,
          averageRating: newRating.rating,
          totalRatings: 1,
          // Remove Wikipedia-specific flags
          _isWikipediaItem: undefined,
          _wikipediaPageId: undefined
        };
        
        // Add the new item to the main feed at the top
        queryClient.setQueryData(["/api/items"], (oldData: any) => {
          if (!oldData || !Array.isArray(oldData)) return [newItem];
          // Check if item already exists in the feed
          const existingIndex = oldData.findIndex((existingItem: any) => existingItem.id === actualItemId);
          if (existingIndex >= 0) {
            // Update existing item
            const updated = [...oldData];
            updated[existingIndex] = {
              ...updated[existingIndex],
              userRating: newRating,
              hasRated: true,
              averageRating: newRating.rating,
              totalRatings: 1
            };
            return updated;
          } else {
            // Add new item at the top
            return [newItem, ...oldData];
          }
        });
      } else {
        // Regular item rating - update existing item
        const updateItemWithNewRating = (oldItem: any) => {
          if (oldItem.id !== item.id && oldItem.id !== actualItemId) return oldItem;
          
          // Calculate new average rating
          const currentRatings = oldItem.totalRatings || 0;
          const currentAverage = oldItem.averageRating || 0;
          const oldUserRating = oldItem.userRating?.rating || 0;
          const hadRating = oldItem.hasRated;
          
          let newAverage;
          let newTotalRatings;
          
          if (hadRating) {
            // User is updating their existing rating
            const totalSum = currentAverage * currentRatings;
            const newSum = totalSum - oldUserRating + newRating.rating;
            newAverage = newSum / currentRatings;
            newTotalRatings = currentRatings;
          } else {
            // User is adding a new rating
            const totalSum = (currentAverage * currentRatings) + newRating.rating;
            newTotalRatings = currentRatings + 1;
            newAverage = totalSum / newTotalRatings;
          }
          
          return {
            ...oldItem,
            id: actualItemId, // Update to actual item ID
            userRating: newRating,
            hasRated: true,
            averageRating: newAverage,
            totalRatings: newTotalRatings
          };
        };
        
        // Update item data in place without changing order
        queryClient.setQueryData(["/api/items"], (oldData: any) => {
          if (!oldData || !Array.isArray(oldData)) return oldData;
          return oldData.map(updateItemWithNewRating);
        });
        
        // Also update queries with search/random parameters
        const allQueries = queryClient.getQueryCache().getAll();
        allQueries.forEach((query) => {
          if (query.queryKey[0] === "/api/items" && query.state.data) {
            queryClient.setQueryData(query.queryKey, (oldData: any) => {
              if (!oldData || !Array.isArray(oldData)) return oldData;
              return oldData.map(updateItemWithNewRating);
            });
          }
        });
      }
      
      // Always invalidate user data for progress tracking
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRatingChange = (rating: number, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    ratingMutation.mutate(rating);
  };

  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    const now = new Date();
    const diffTime = now.getTime() - d.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 14) return "1 week ago";
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return d.toLocaleDateString();
  };

  return (
    <Card className="hover:shadow-lg transition-all duration-200 group">
      {/* Desktop Layout - image on top */}
      <div className="hidden md:block">
        <div className="aspect-video overflow-hidden rounded-t-lg bg-gray-100 flex items-center justify-center group-hover:bg-gray-50 transition-colors">
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                const placeholder = e.currentTarget.parentElement;
                if (placeholder) {
                  e.currentTarget.style.display = 'none';
                  const placeholderText = document.createElement('div');
                  placeholderText.className = 'text-gray-500 text-sm font-medium text-center px-4';
                  placeholderText.textContent = 'No picture available';
                  placeholder.appendChild(placeholderText);
                }
              }}
            />
          ) : (
            <div className="text-gray-500 text-sm font-medium">
              No picture available
            </div>
          )}
        </div>
        
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <Link href={`/item/${item.id}`}>
                <h3 className="text-lg font-semibold text-slate-900 mb-2 hover:text-blue-600 cursor-pointer transition-colors">
                  {item.name}
                </h3>
              </Link>
              {item.description && (
                <p className="text-sm text-slate-600 mb-3">{item.description}</p>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              {item.isUser && (
                <Badge variant="secondary">User</Badge>
              )}
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          {/* Average Rating Display */}
          <div className="flex flex-col items-end mb-4">
            <div className="flex items-center space-x-1">
              <span className={`text-lg font-semibold ${
                item.averageRating !== null && item.averageRating !== undefined && item.averageRating < 1 
                  ? 'text-red-500' 
                  : 'text-yellow-500'
              }`}>
                Ø
              </span>
              <span className={`text-lg font-semibold ${
                item.averageRating !== null && item.averageRating !== undefined && item.averageRating < 1 
                  ? 'text-red-500' 
                  : 'text-yellow-500'
              }`}>
                {item.averageRating !== null && item.averageRating !== undefined 
                  ? (item.averageRating % 1 === 0 ? item.averageRating.toString() : item.averageRating.toFixed(1))
                  : "-"
                }
              </span>
            </div>
            <div className="text-sm text-slate-500 mt-1">
              # {item.totalRatings || 0}
            </div>
          </div>
          
          {/* Interactive Rating */}
          <div className="mb-2">
            <RatingInput
              value={item.userRating?.rating || 0}
              onChange={handleRatingChange}
              disabled={ratingMutation.isPending}
            />
          </div>
        </CardContent>
      </div>

      {/* Mobile Layout - image on right side */}
      <div className="md:hidden">
        <CardHeader className="pb-3">
          <div className="flex items-start gap-4">
            {/* Left side - content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between mb-2">
                <Link href={`/item/${item.id}`} className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors line-clamp-2">
                    {item.name}
                  </h3>
                </Link>
                {item.isUser && (
                  <Badge variant="secondary" className="ml-2 flex-shrink-0">User</Badge>
                )}
              </div>
              
              {item.description && (
                <p className="text-sm text-slate-600 mb-3 line-clamp-3">{item.description}</p>
              )}
            </div>
            
            {/* Right side - smaller image with rating below */}
            <div className="flex flex-col flex-shrink-0">
              <Link href={`/item/${item.id}`} className="block">
                <div className="w-20 h-20 overflow-hidden rounded-lg bg-gray-100 flex items-center justify-center mb-2 ml-auto hover:bg-gray-50 transition-colors cursor-pointer">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const placeholder = e.currentTarget.parentElement;
                        if (placeholder) {
                          e.currentTarget.style.display = 'none';
                          const placeholderText = document.createElement('div');
                          placeholderText.className = 'text-gray-400 text-xs text-center px-1';
                          placeholderText.textContent = 'No pic';
                          placeholder.appendChild(placeholderText);
                        }
                      }}
                    />
                  ) : (
                    <div className="text-gray-400 text-xs text-center px-1">
                      No pic
                    </div>
                  )}
                </div>
              </Link>
              
              {/* Average Rating Display - Mobile - Below Picture */}
              <div className="flex flex-col items-end text-right pr-1">
                <div className="flex items-center space-x-1">
                  <span className={`text-lg font-semibold ${
                    item.averageRating !== null && item.averageRating !== undefined && item.averageRating < 1 
                      ? 'text-red-500' 
                      : 'text-yellow-500'
                  }`}>
                    Ø
                  </span>
                  <span className={`text-lg font-semibold ${
                    item.averageRating !== null && item.averageRating !== undefined && item.averageRating < 1 
                      ? 'text-red-500' 
                      : 'text-yellow-500'
                  }`}>
                    {item.averageRating !== null && item.averageRating !== undefined 
                      ? (item.averageRating % 1 === 0 ? item.averageRating.toString() : item.averageRating.toFixed(1))
                      : "-"
                    }
                  </span>
                </div>
                <div className="text-sm text-slate-500">
                  # {item.totalRatings || 0}
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          {/* Interactive Rating - Mobile */}
          <div className="mb-2">
            <RatingInput
              value={item.userRating?.rating || 0}
              onChange={handleRatingChange}
              disabled={ratingMutation.isPending}
            />
          </div>
        </CardContent>
      </div>
    </Card>
  );
}
