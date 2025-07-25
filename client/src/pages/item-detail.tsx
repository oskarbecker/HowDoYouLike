import { useParams, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, User, Heart, Eye, Users, XCircle, Share, Flag, MoreVertical } from "lucide-react";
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

export default function ItemDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();

  // Query for single item
  const { data: item, isLoading } = useQuery<ItemWithRating>({
    queryKey: ["/api/items", id],
    queryFn: async () => {
      const response = await fetch(`/api/items/${id}`);
      if (!response.ok) throw new Error('Item not found');
      return response.json();
    },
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
      const response = await apiRequest("POST", `/api/items/${id}/rate`, { rating });
      return await response.json();
    },
    onSuccess: (newRating) => {
      // Update both individual item cache and items list cache with optimistic updates
      queryClient.setQueryData(["/api/items", id], (oldItem: ItemWithRating | undefined) => {
        if (!oldItem) return oldItem;
        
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
          userRating: newRating,
          hasRated: true,
          averageRating: newAverage,
          totalRatings: newTotalRatings
        };
      });
      
      // Also update the items list cache
      queryClient.setQueryData(["/api/items"], (oldItems: ItemWithRating[] | undefined) => {
        if (!oldItems) return oldItems;
        
        return oldItems.map(oldItem => {
          if (oldItem.id !== parseInt(id!)) return oldItem;
          
          // Use the same calculation logic
          const currentRatings = oldItem.totalRatings || 0;
          const currentAverage = oldItem.averageRating || 0;
          const oldUserRating = oldItem.userRating?.rating || 0;
          const hadRating = oldItem.hasRated;
          
          let newAverage;
          let newTotalRatings;
          
          if (hadRating) {
            const totalSum = currentAverage * currentRatings;
            const newSum = totalSum - oldUserRating + newRating.rating;
            newAverage = newSum / currentRatings;
            newTotalRatings = currentRatings;
          } else {
            const totalSum = (currentAverage * currentRatings) + newRating.rating;
            newTotalRatings = currentRatings + 1;
            newAverage = totalSum / newTotalRatings;
          }
          
          return {
            ...oldItem,
            userRating: newRating,
            hasRated: true,
            averageRating: newAverage,
            totalRatings: newTotalRatings
          };
        });
      });
      
      // Also update current user rating count
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    },
  });

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", `/api/items/${id}/follow`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/items", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: () =>
      apiRequest("DELETE", `/api/items/${id}/follow`, {}),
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
      <div className="min-h-screen bg-slate-50">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-6"></div>
          <div className="h-64 bg-gray-200 rounded mb-6"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-slate-50">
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
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center h-16">
            {/* Current User Rating - Left Side */}
            <div className="flex items-center space-x-3 min-w-0 flex-shrink-0">
              {userLoading ? (
                <div className="text-sm text-slate-400">Loading...</div>
              ) : currentUser ? (
                <div className="flex items-center space-x-3">
                  {/* User Avatar Placeholder */}
                  <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
                    <User className="w-6 h-6 text-slate-500" />
                  </div>
                  
                  {/* Rating Info */}
                  <div className="flex flex-col items-start">
                    <div className="flex items-center space-x-1">
                      <span className={`text-sm font-semibold ${
                        currentUser.averageRating !== null && currentUser.averageRating !== undefined && currentUser.averageRating < 1 
                          ? 'text-red-500' 
                          : 'text-yellow-500'
                      }`}>
                        Ø
                      </span>
                      <span className={`text-sm font-semibold ${
                        currentUser.averageRating !== null && currentUser.averageRating !== undefined && currentUser.averageRating < 1 
                          ? 'text-red-500' 
                          : 'text-yellow-500'
                      }`}>
                        {currentUser.averageRating !== null && currentUser.averageRating !== undefined 
                          ? (currentUser.averageRating % 1 === 0 ? currentUser.averageRating.toString() : currentUser.averageRating.toFixed(1))
                          : "-"
                        }
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      #{currentUser.totalRatings || 0}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Logo - Absolutely Centered */}
            <div className="absolute left-1/2 transform -translate-x-1/2">
              <Link href="/">
                <img 
                  src={logoImage}
                  alt="HowDoYouLike"
                  className="h-10 cursor-pointer hover:opacity-80 transition-opacity"
                  title="Back to discovery"
                />
              </Link>
            </div>

            {/* Progress Heart - Right Side */}
            <div className="flex items-center ml-auto">
              {userLoading ? (
                <div className="w-6 h-6 bg-gray-200 rounded animate-pulse" />
              ) : currentUser ? (
                <div className="relative">
                  <Heart className="w-10 h-10 text-red-500" />
                  <div 
                    className="absolute inset-0 overflow-hidden transition-all duration-300"
                    style={{
                      height: `${Math.min(100, ((currentUser.ratedItemsCount || 0) / 25) * 100)}%`,
                      top: `${Math.max(0, 100 - ((currentUser.ratedItemsCount || 0) / 25) * 100)}%`
                    }}
                  >
                    <Heart className="w-10 h-10 text-red-500 fill-current" style={{ transform: `translateY(-${Math.max(0, 100 - ((currentUser.ratedItemsCount || 0) / 25) * 100)}%)` }} />
                  </div>
                  {/* Percentage inside heart */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xs font-bold text-black leading-none" style={{ marginTop: '-4px' }}>
                      {Math.round(((currentUser.ratedItemsCount || 0) / 25) * 100)}%
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-4">
        {/* Main Item Card */}
        <Card className="mb-6">
          <CardContent className="p-0">
            {/* Image at top */}
            {item.imageUrl ? (
              <div className="relative">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full rounded-t-lg"
                  style={{ maxHeight: "500px", objectFit: "cover" }}
                />
              </div>
            ) : (
              <div className="w-full h-64 bg-gray-100 rounded-t-lg flex items-center justify-center">
                <span className="text-gray-500">No picture available</span>
              </div>
            )}
            
            {/* Information below image */}
            <div className="p-6 space-y-6">
              <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-4">
                <div className="flex-1">
                  <CardTitle className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
                    {item.name}
                  </CardTitle>
                  <p className="text-gray-600 text-base lg:text-lg mb-4">{item.description}</p>
                </div>
                
                <div className="flex flex-col items-start lg:items-end space-y-2 w-full lg:w-auto">
                  {item.isUser && (
                    <Badge variant="secondary">
                      User
                    </Badge>
                  )}
                  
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
                  
                  {/* Cancel Rating Button - Only show if user has rated */}
                  {item.userRating && item.userRating.rating > 0 && (
                    <Button
                      onClick={() => handleRating(0)}
                      variant="outline"
                      size="sm"
                      disabled={rateMutation.isPending}
                      className="flex items-center space-x-2 text-gray-600 hover:text-red-600 transition-colors"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Cancel Rating</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Wikipedia Content */}
              {wikipediaContent && (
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

              {/* Item Info */}
              <div className="bg-white border rounded-lg p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">Item Information</h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <p><span className="font-medium">Added:</span> {new Date(item.createdAt).toLocaleDateString()}</p>
                  {item.isUser && (
                    <p><span className="font-medium">Type:</span> User Profile</p>
                  )}
                  {!item.isUser && item.wikipediaUrl && (
                    <p><span className="font-medium">Source:</span> Wikipedia</p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}