import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { RatingInput } from "@/components/rating-input";
import type { ItemWithRating } from "@shared/schema";

interface RatingCardProps {
  item: ItemWithRating;
}

export function RatingCard({ item }: RatingCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const ratingMutation = useMutation({
    mutationFn: async (rating: number) => {
      // If this is a Wikipedia item (id > 9999000000), create it first
      if (item.id > 9999000000 && (item as any)._isWikipediaItem) {
        const createResponse = await apiRequest("POST", `/api/items/from-wikipedia`, {
          title: item.name,
          snippet: item.description,
          imageUrl: item.imageUrl,
          pageid: (item as any)._wikipediaPageId,
        });
        const newItem = await createResponse.json();
        
        // Now rate the newly created item
        const rateResponse = await apiRequest("POST", `/api/items/${newItem.id}/rate`, { rating });
        return await rateResponse.json();
      } else {
        // Regular item rating
        const response = await apiRequest("POST", `/api/items/${item.id}/rate`, { rating });
        return await response.json();
      }
    },
    onSuccess: (newRating) => {
      // Update all caches to show the new/updated item
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-ratings"] });
      
      // If this is a user item rating, also invalidate current user data
      if (item.isUser) {
        queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      }
      
      // Helper function to calculate new average ratings
      const updateItemWithNewRating = (oldItem: any) => {
        if (oldItem.id !== item.id) return oldItem;
        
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
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleRatingChange = (rating: number) => {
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
    <Card className="hover:shadow-md transition-shadow">
      <div className="aspect-video overflow-hidden rounded-t-lg bg-gray-100 flex items-center justify-center">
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
            <h3 className="text-lg font-semibold text-slate-900 mb-2">{item.name}</h3>
            {item.description && (
              <p className="text-sm text-slate-600 mb-3">{item.description}</p>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            
            
            {item.wikipediaUrl && (
              <Button
                variant="ghost"
                size="sm"
                asChild
              >
                <a
                  href={item.wikipediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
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
            <span className={`text-lg font-semibold ${
              item.averageRating !== null && item.averageRating !== undefined && item.averageRating < 1 
                ? 'text-red-500' 
                : 'text-yellow-500'
            }`}>
              /10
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
    </Card>
  );
}
