import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, User, Heart, Eye, Users, XCircle, Share, Flag, MoreVertical, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RatingInput } from "@/components/rating-input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ItemWithRating } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useCurrentUser } from "@/hooks/use-current-user";
import logoImage from "@assets/freigestellt_1753263735519.png";
import { useState } from "react";

export default function ItemDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Query for single item
  const { data: item, isLoading } = useQuery<ItemWithRating>({
    queryKey: ["/api/items", id],
    queryFn: async () => {
      const response = await fetch(`/api/items/${id}`);
      if (!response.ok) throw new Error('Item not found');
      return response.json();
    },
  });

  // Query for user profile data if this is a user item
  const { data: userProfileData } = useQuery({
    queryKey: ["/api/user", item?.userId],
    queryFn: async () => {
      if (!item?.isUser || !item.userId) return null;
      const response = await fetch(`/api/users/${item.userId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!item?.isUser && !!item.userId,
  });

  // Query for Wikipedia content if item has Wikipedia URL
  const { data: wikipediaContent } = useQuery({
    queryKey: ["/api/wikipedia/content", item?.name],
    queryFn: async () => {
      if (!item?.wikipediaUrl) return null;
      
      const title = item.wikipediaUrl.split('/wiki/')[1];
      const response = await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(title)}&prop=extracts&exintro&explaintext&origin=*`);
      
      if (!response.ok) return null;
      const data = await response.json();
      
      if (data.query && data.query.pages) {
        const pages = Object.values(data.query.pages) as any[];
        const page = pages[0];
        if (page && page.extract) {
          return page.extract;
        }
      }
      return null;
    },
    enabled: !!item?.wikipediaUrl,
    staleTime: 30 * 60 * 1000, // 30 minutes
  });

  // Rating mutation
  const rateMutation = useMutation({
    mutationFn: async (rating: number) => {
      if (!item) throw new Error("Item not found");
      // Always use the actual item ID, not the URL parameter ID
      const response = await apiRequest("POST", `/api/items/${item.id}/rate`, { rating });
      return await response.json();
    },
    onSuccess: (result) => {
      // Use server response directly instead of client-side calculations
      queryClient.setQueryData(["/api/items", id], () => result);
      
      // Also update the items list cache
      queryClient.setQueryData(["/api/items"], (oldItems: ItemWithRating[] | undefined) => {
        if (!oldItems) return oldItems;
        return oldItems.map(oldItem => {
          if (oldItem.id === parseInt(id!) || oldItem.id === result.id) {
            return result;
          }
          return oldItem;
        });
      });
      
      // Update all items queries with search/random parameters
      const allQueries = queryClient.getQueryCache().getAll();
      allQueries.forEach((query) => {
        if (query.queryKey[0] === "/api/items" && query.state.data) {
          queryClient.setQueryData(query.queryKey, (oldData: any) => {
            if (!oldData || !Array.isArray(oldData)) return oldData;
            return oldData.map((oldItem: any) => {
              if (oldItem.id === parseInt(id!) || oldItem.id === result.id) {
                return result;
              }
              return oldItem;
            });
          });
        }
      });
      
      // Also update current user rating count
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: () => {
      if (!item) throw new Error("Item not found");
      return apiRequest("POST", `/api/items/${item.id}/follow`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/items", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: () => {
      if (!item) throw new Error("Item not found");
      return apiRequest("DELETE", `/api/items/${item.id}/follow`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/items", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
    },
  });

  const handleRating = (rating: number) => {
    rateMutation.mutate(rating);
  };

  const handleFollowToggle = () => {
    if (item?.isFollowing) {
      unfollowMutation.mutate();
    } else {
      followMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse p-6">
        <div className="h-8 bg-gray-200 rounded mb-6"></div>
        <div className="h-64 bg-gray-200 rounded mb-6"></div>
        <div className="h-32 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <Link href="/">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Items
          </Button>
        </Link>
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Item Not Found</h2>
            <p className="text-gray-600">The item you're looking for doesn't exist.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
        {/* Main Item Card */}
        <Card className="mb-6">
          <CardContent className="p-0">
            {/* Image Carousel at top */}
            {(() => {
              // Get all available images for this item
              const getItemImages = () => {
                if (item.isUser && item.userId) {
                  // For user items, get user's profile images from the queried user data
                  if (userProfileData?.profileImages && userProfileData.profileImages.length > 0) {
                    return userProfileData.profileImages.filter((img: string) => img && img.trim() !== '');
                  } else if (userProfileData?.profileImageUrl) {
                    return [userProfileData.profileImageUrl];
                  } else if (item.imageUrl) {
                    // Fallback to item imageUrl if no profile images
                    return [item.imageUrl];
                  }
                } else if (item.imageUrl) {
                  // For regular items, use the single imageUrl
                  return [item.imageUrl];
                }
                return [];
              };

              const images = getItemImages();
              const hasMultipleImages = images.length > 1;

              if (images.length > 0) {
                const currentImage = images[currentImageIndex] || images[0];
                
                return (
                  <div className="relative">
                    <img
                      src={currentImage}
                      alt={`${item.name} ${hasMultipleImages ? `- Image ${currentImageIndex + 1}` : ''}`}
                      className="w-full rounded-t-lg"
                      style={{ maxHeight: "500px", objectFit: "cover" }}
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
                              console.log('Auto-repair failed for detail page');
                            }
                            
                            // If repair fails, show placeholder
                            try {
                              const imgElement = e.currentTarget;
                              const container = imgElement?.parentElement;
                              if (container && imgElement && container.contains(imgElement)) {
                                container.innerHTML = `
                                  <div class="w-full h-64 bg-gray-100 rounded-t-lg flex items-center justify-center">
                                    <span class="text-gray-500">No picture available</span>
                                  </div>
                                `;
                              }
                            } catch (domError) {
                              console.log('DOM manipulation failed:', domError);
                            }
                          }, 100);
                        } else {
                          // Immediate fallback if repair already attempted
                          try {
                            const imgElement = e.currentTarget;
                            const container = imgElement?.parentElement;
                            if (container && imgElement && container.contains(imgElement)) {
                              container.innerHTML = `
                                <div class="w-full h-64 bg-gray-100 rounded-t-lg flex items-center justify-center">
                                  <span class="text-gray-500">No picture available</span>
                                </div>
                              `;
                            }
                          } catch (domError) {
                            console.log('DOM manipulation failed:', domError);
                          }
                        }
                      }}
                    />
                    
                    {/* Navigation buttons for multiple images */}
                    {hasMultipleImages && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white border-0"
                          onClick={() => setCurrentImageIndex(prev => prev > 0 ? prev - 1 : images.length - 1)}
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </Button>
                        
                        <Button
                          variant="secondary"
                          size="sm"
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white border-0"
                          onClick={() => setCurrentImageIndex(prev => prev < images.length - 1 ? prev + 1 : 0)}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                        
                        {/* Image counter */}
                        <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                          {currentImageIndex + 1} / {images.length}
                        </div>
                        
                        {/* Dot indicators */}
                        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex space-x-1">
                          {images.map((_: string, index: number) => (
                            <button
                              key={index}
                              className={`w-2 h-2 rounded-full transition-colors ${
                                index === currentImageIndex ? 'bg-white' : 'bg-white/50'
                              }`}
                              onClick={() => setCurrentImageIndex(index)}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              } else {
                return (
                  <div className="w-full h-64 bg-gray-100 rounded-t-lg flex items-center justify-center">
                    <span className="text-gray-500">No picture available</span>
                  </div>
                );
              }
            })()}
            
            {/* Information below image */}
            <div className="p-6 space-y-6">
              <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <CardTitle className="text-2xl lg:text-3xl font-bold text-gray-900">
                      {item.name}
                    </CardTitle>
                    {item.isUser && (
                      <Badge variant="secondary">
                        User
                      </Badge>
                    )}
                  </div>
                  
                  {item.isUser && item.userLocation && item.showLocation !== false && (
                    <p className="text-sm text-slate-500 mb-4 flex items-center">
                      {item.userLocation}
                    </p>
                  )}
                </div>
                
                <div className="flex flex-col items-start lg:items-end space-y-2 w-full lg:w-auto">
                  {/* Statistics and Actions */}
                  <div className="w-full">
                    {/* Stats Row for Mobile, Column for Desktop */}
                    <div className="flex flex-row lg:flex-col items-start lg:items-end justify-between lg:justify-start space-x-4 lg:space-x-0 lg:space-y-2 mb-3 lg:mb-2">
                      <div className="flex items-center space-x-1">
                        <span className={`text-lg lg:text-xl font-semibold ${
                          item.averageRating !== null && item.averageRating !== undefined && item.averageRating < 1 
                            ? 'text-red-500' 
                            : 'text-yellow-500'
                        }`}>
                          Ø
                        </span>
                        <span className={`text-lg lg:text-xl font-semibold ${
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
                      
                      <div className="text-base lg:text-lg text-slate-500 flex items-center space-x-1">
                        <span>#</span>
                        <span>{item.totalRatings || 0}</span>
                      </div>

                      <div className="flex items-center space-x-1 text-sm text-slate-500">
                        <Eye className="w-4 h-4" />
                        <span>{item.views || 0}</span>
                      </div>
                      
                      <div className="flex items-center space-x-1 text-sm text-slate-500">
                        <Users className="w-4 h-4" />
                        <span>{item.followerCount || 0}</span>
                      </div>
                    </div>
                    
                    {/* Action Buttons Row */}
                    <div className="flex items-center gap-1 lg:gap-2 flex-wrap justify-end">
                      {/* Follow Button */}
                      <Button
                        onClick={handleFollowToggle}
                        disabled={followMutation.isPending || unfollowMutation.isPending}
                        variant={item.isFollowing ? "default" : "outline"}
                        className="flex items-center space-x-1 text-xs lg:text-sm"
                        size="sm"
                      >
                        <Heart className={`w-3 h-3 ${item.isFollowing ? 'fill-current' : ''}`} />
                        <span className="hidden sm:inline">{item.isFollowing ? 'Following' : 'Follow'}</span>
                      </Button>
                      
                      {/* Share Button */}
                      <Button
                        onClick={() => {
                          if (navigator.share) {
                            navigator.share({
                              title: item.name,
                              text: `Check out ${item.name} on HowDoYouLike`,
                              url: window.location.href
                            });
                          } else {
                            navigator.clipboard.writeText(window.location.href);
                          }
                        }}
                        variant="outline"
                        size="sm"
                        className="flex items-center space-x-1 text-xs lg:text-sm"
                      >
                        <Share className="w-3 h-3" />
                        <span className="hidden sm:inline">Share</span>
                      </Button>
                      
                      {/* More Options Dropdown */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex items-center justify-center"
                          >
                            <MoreVertical className="w-3 h-3" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {item.userRating && (
                            <DropdownMenuItem
                              onClick={() => {
                                handleRating(0);
                              }}
                              className="flex items-center space-x-2"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Cancel Rating</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => {
                              // TODO: Implement report functionality
                              alert('Report functionality coming soon');
                            }}
                            className="flex items-center space-x-2 text-red-600"
                          >
                            <Flag className="w-4 h-4" />
                            <span>Report</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rating Section */}
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="flex flex-col items-center space-y-4">
                  <RatingInput
                    value={item.userRating?.rating || 0}
                    onChange={handleRating}
                    disabled={rateMutation.isPending}
                  />
                  
                  
                </div>
              </div>

              {/* Description/Wikipedia Content - Only for non-user items */}
              {!item.isUser && (item.description && item.description !== 'Wikipedia article') && (
                <div className="bg-white border rounded-lg p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">About {item.name}</h3>
                  <div className="prose prose-gray max-w-none">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {item.description}
                    </p>
                  </div>
                  
                  {item.wikipediaUrl && (
                    <div className="mt-6 pt-4 border-t">
                      <a
                        href={item.wikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Read more on Wikipedia
                        <ExternalLink className="w-4 h-4 ml-1" />
                      </a>
                    </div>
                  )}
                </div>
              )}
              
              {/* Fallback Wikipedia Content - only if no description and not a user item */}
              {!item.isUser && (!item.description || item.description === 'Wikipedia article') && wikipediaContent && (
                <div className="bg-white border rounded-lg p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">About {item.name}</h3>
                  <div className="prose prose-gray max-w-none">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {wikipediaContent}
                    </p>
                  </div>
                  
                  {item.wikipediaUrl && (
                    <div className="mt-6 pt-4 border-t">
                      <a
                        href={item.wikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Read more on Wikipedia
                        <ExternalLink className="w-4 h-4 ml-1" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Item Info - Only for non-user items */}
              {!item.isUser && (
                <div className="bg-white border rounded-lg p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Item Information</h3>
                  <div className="space-y-2 text-sm text-gray-600">
                    <p><span className="font-medium">Added:</span> {new Date(item.createdAt).toLocaleDateString()}</p>
                    {item.wikipediaUrl && (
                      <p><span className="font-medium">Source:</span> Wikipedia</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
  );
}