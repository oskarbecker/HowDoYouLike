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
            description: item.description,
            imageUrl: item.imageUrl,
            wikipediaUrl: item.wikipediaUrl,
          });
          const newItem = await createResponse.json();
          
          // Now rate the newly created item
          const rateResponse = await apiRequest("POST", `/api/items/${newItem.id}/rate`, { rating });
          const ratingResult = await rateResponse.json();
          return { 
            ...ratingResult, 
            newItemId: newItem.id,
            // Ensure we preserve the Wikipedia item properties
            isUser: false,
            name: newItem.name,
            description: newItem.description,
            imageUrl: newItem.imageUrl,
            wikipediaUrl: newItem.wikipediaUrl
          };
        } catch (error: any) {
          // If item already exists (409 error), get the existing item and rate it
          if (error.message?.includes('409')) {
            try {
              const errorData = JSON.parse(error.message.split('409: ')[1] || '{}');
              if (errorData.item) {
                const rateResponse = await apiRequest("POST", `/api/items/${errorData.item.id}/rate`, { rating });
                const ratingResult = await rateResponse.json();
                return { 
                  ...ratingResult, 
                  newItemId: errorData.item.id,
                  // Preserve the existing item properties to prevent corruption
                  isUser: errorData.item.isUser || false,
                  name: errorData.item.name,
                  description: errorData.item.description,
                  imageUrl: errorData.item.imageUrl,
                  wikipediaUrl: errorData.item.wikipediaUrl
                };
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
      // Use the complete response from the server instead of client-side calculations
      const actualItemId = result.newItemId || item.id;
      
      // If this was a Wikipedia item that got created, add it to the infinite query cache
      if (result.newItemId && typeof item.id === 'string' && (item.id as string).startsWith('wiki_')) {
        // Update infinite query cache for Wikipedia items
        const allQueries = queryClient.getQueryCache().getAll();
        allQueries.forEach((query) => {
          if (query.queryKey[0] === "/api/items" && query.state.data) {
            queryClient.setQueryData(query.queryKey, (oldData: any) => {
              if (!oldData?.pages) return oldData;
              
              // Add new item to the first page at the top
              const newItem = {
                ...item, // Use original item data
                id: result.id,
                isUser: false, // Wikipedia items are never users
                name: result.name || item.name,
                description: result.description || item.description,
                imageUrl: result.imageUrl || item.imageUrl,
                wikipediaUrl: result.wikipediaUrl || item.wikipediaUrl,
                userRating: result.userRating,
                hasRated: result.hasRated,
                averageRating: result.averageRating,
                totalRatings: result.totalRatings
              };
              
              // Check if item already exists in any page
              let itemExists = false;
              const updatedPages = oldData.pages.map((page: any) => {
                if (!page?.items) return page;
                
                const existingIndex = page.items.findIndex((existingItem: any) => existingItem.id === actualItemId);
                if (existingIndex >= 0) {
                  itemExists = true;
                  const updatedItems = [...page.items];
                  updatedItems[existingIndex] = {
                    ...page.items[existingIndex],
                    isUser: page.items[existingIndex].isUser, // Explicitly preserve isUser
                    userRating: result.userRating,
                    hasRated: result.hasRated,
                    averageRating: result.averageRating,
                    totalRatings: result.totalRatings
                  };
                  return { ...page, items: updatedItems };
                }
                return page;
              });
              
              if (!itemExists && updatedPages[0]?.items) {
                // Add new item to the first page at the top
                updatedPages[0] = {
                  ...updatedPages[0],
                  items: [newItem, ...updatedPages[0].items]
                };
              }
              
              return { ...oldData, pages: updatedPages };
            });
          }
        });
      } else {
        // Regular item rating - update infinite query cache
        const allQueries = queryClient.getQueryCache().getAll();
        allQueries.forEach((query) => {
          if (query.queryKey[0] === "/api/items" && query.state.data) {
            queryClient.setQueryData(query.queryKey, (oldData: any) => {
              if (!oldData?.pages) return oldData;
              
              // Update infinite query pages
              return {
                ...oldData,
                pages: oldData.pages.map((page: any) => {
                  if (!page?.items) return page;
                  
                  return {
                    ...page,
                    items: page.items.map((oldItem: any) => {
                      if (oldItem.id === item.id || oldItem.id === actualItemId) {
                        return {
                          ...oldItem, // Preserve all original item data
                          isUser: oldItem.isUser, // Explicitly preserve isUser
                          userRating: result.userRating,
                          hasRated: result.hasRated,
                          averageRating: result.averageRating,
                          totalRatings: result.totalRatings
                        };
                      }
                      return oldItem;
                    })
                  };
                })
              };
            });
          }
        });
      }
      
      // Always invalidate user data for progress tracking and header updates
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      
      // For user items, also invalidate the specific user item detail page
      if (item.isUser && item.userId) {
        queryClient.invalidateQueries({ queryKey: ["/api/items", item.userId] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["/api/items", item.id] });
      }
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
                // Use synchronous error handling to avoid frame issues
                if (!e.currentTarget.dataset.repairAttempted) {
                  e.currentTarget.dataset.repairAttempted = 'true';
                  // Schedule async repair without blocking the event
                  setTimeout(async () => {
                    try {
                      const response = await fetch(`/api/repair-image/${item.id}`, {
                        method: 'POST'
                      });
                      if (response.ok) {
                        const data = await response.json();
                        if (data.imageUrl && e.currentTarget) {
                          e.currentTarget.src = data.imageUrl;
                          return;
                        }
                      }
                    } catch (error) {
                      console.log('Auto-repair failed');
                    }
                  }, 100);
                }
                
                // Immediate fallback to placeholder
                try {
                  const imgElement = e.currentTarget;
                  const placeholder = imgElement?.parentElement;
                  if (placeholder && imgElement && placeholder.contains(imgElement)) {
                    imgElement.style.display = 'none';
                    const existingPlaceholder = placeholder.querySelector('.placeholder-text');
                    if (!existingPlaceholder) {
                      const placeholderText = document.createElement('div');
                      placeholderText.className = 'text-gray-500 text-sm font-medium text-center px-4 placeholder-text';
                      placeholderText.textContent = 'No picture available';
                      placeholder.appendChild(placeholderText);
                    }
                  }
                } catch (domError) {
                  console.log('DOM manipulation failed:', domError);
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
              <Link href={`/item/${item.isUser && item.userId ? item.userId : item.id}`}>
                <h3 className="text-lg font-semibold text-slate-900 mb-2 hover:text-blue-600 cursor-pointer transition-colors">
                  {item.name}
                </h3>
              </Link>
              {!item.isUser && (
                <p className="text-sm text-slate-600 mb-2 line-clamp-2">
                  {item.description || "No description available."}
                </p>
              )}
              {item.isUser && item.userLocation && item.showLocation !== false && (
                <p className="text-xs text-slate-500 mb-2">{item.userLocation}</p>
              )}
            </div>
            
            <div className="flex items-center space-x-2">
              {item.isUser && item.isAI && (
                <Badge variant="secondary" className="bg-purple-100 text-purple-700">AI</Badge>
              )}
              {item.isUser && !item.isAI && (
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
                <Link href={`/item/${item.isUser && item.userId ? item.userId : item.id}`} className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900 hover:text-blue-600 cursor-pointer transition-colors line-clamp-2">
                    {item.name}
                  </h3>
                </Link>
                {item.isUser && item.isAI && (
                  <Badge variant="secondary" className="ml-2 flex-shrink-0 bg-purple-100 text-purple-700">AI</Badge>
                )}
                {item.isUser && !item.isAI && (
                  <Badge variant="secondary" className="ml-2 flex-shrink-0">User</Badge>
                )}
              </div>
              
              {!item.isUser && (
                <p className="text-sm text-slate-600 mb-2 line-clamp-3">
                  {item.description || "No description available."}
                </p>
              )}
              {item.isUser && item.userLocation && item.showLocation !== false && (
                <p className="text-xs text-slate-500 mb-2">{item.userLocation}</p>
              )}
            </div>
            
            {/* Right side - smaller image with rating below */}
            <div className="flex flex-col flex-shrink-0">
              <Link href={`/item/${item.isUser && item.userId ? item.userId : item.id}`} className="block">
                <div className="w-20 h-20 overflow-hidden rounded-lg bg-gray-100 flex items-center justify-center mb-2 ml-auto hover:bg-gray-50 transition-colors cursor-pointer">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Use synchronous error handling to avoid frame issues
                        if (!e.currentTarget.dataset.repairAttempted) {
                          e.currentTarget.dataset.repairAttempted = 'true';
                          // Schedule async repair without blocking the event
                          setTimeout(async () => {
                            try {
                              const response = await fetch(`/api/repair-image/${item.id}`, {
                                method: 'POST'
                              });
                              if (response.ok) {
                                const data = await response.json();
                                if (data.imageUrl && e.currentTarget) {
                                  e.currentTarget.src = data.imageUrl;
                                  return;
                                }
                              }
                            } catch (error) {
                              console.log('Auto-repair failed');
                            }
                          }, 100);
                        }
                        
                        // Immediate fallback to placeholder
                        try {
                          const imgElement = e.currentTarget;
                          const placeholder = imgElement?.parentElement;
                          if (placeholder && imgElement && placeholder.contains(imgElement)) {
                            imgElement.style.display = 'none';
                            const existingPlaceholder = placeholder.querySelector('.placeholder-text');
                            if (!existingPlaceholder) {
                              const placeholderText = document.createElement('div');
                              placeholderText.className = 'text-gray-400 text-xs text-center px-1 placeholder-text';
                              placeholderText.textContent = 'No pic';
                              placeholder.appendChild(placeholderText);
                            }
                          }
                        } catch (domError) {
                          console.log('DOM manipulation failed:', domError);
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
