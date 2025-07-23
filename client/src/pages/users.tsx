import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Star, ArrowLeft, Home } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import type { User, UserToUserRating } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface UserWithRatingInfo {
  user: User;
  myRating?: UserToUserRating;
  averageRating?: number;
  totalRatings: number;
}

export default function Users() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const { data: currentUser } = useQuery({
    queryKey: ["/api/user"],
  });

  // Get user-to-user ratings and calculate averages
  const usersWithRatings: UserWithRatingInfo[] = users
    .filter(user => user.id !== 1) // Exclude current user
    .map(user => {
      // This would need to be enhanced to get actual ratings data
      // For now, just return basic structure
      return {
        user,
        myRating: undefined,
        averageRating: undefined,
        totalRatings: 0
      };
    });

  const rateUserMutation = useMutation({
    mutationFn: async ({ userId, rating }: { userId: number; rating: number }) => {
      return await apiRequest(`/api/users/${userId}/rate`, "POST", { rating });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to rate user. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleRateUser = (userId: number, rating: number) => {
    rateUserMutation.mutate({ userId, rating });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-600">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header with navigation */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/">
              <button className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-slate-100 transition-colors">
                <ArrowLeft className="w-4 h-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-700 hidden sm:inline">Back to Items</span>
              </button>
            </Link>
            <h1 className="text-xl font-semibold text-slate-900">Rate Users</h1>
            <div className="w-20"></div> {/* Balance */}
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <p className="text-slate-600">Rate other users on a scale from 0 to 10</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {usersWithRatings.map(({ user, myRating, averageRating, totalRatings }) => (
            <div key={user.id} className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-slate-900">{user.name}</h3>
                <div className="flex items-center space-x-2 mt-2">
                  <span className={`text-sm font-semibold ${
                    averageRating !== null && averageRating !== undefined && averageRating < 1 
                      ? 'text-red-500' 
                      : 'text-yellow-500'
                  }`}>
                    Ø
                  </span>
                  <span className={`text-sm font-semibold ${
                    averageRating !== null && averageRating !== undefined && averageRating < 1 
                      ? 'text-red-500' 
                      : 'text-yellow-500'
                  }`}>
                    {averageRating !== null && averageRating !== undefined 
                      ? (averageRating % 1 === 0 ? averageRating.toString() : averageRating.toFixed(1))
                      : "-"
                    }/10
                  </span>
                  <span className="text-xs text-slate-500">
                    (#{totalRatings})
                  </span>
                </div>
              </div>

              {/* Rating Stars */}
              <div className="mb-4">
                <div className="flex items-center space-x-1">
                  {Array.from({ length: 11 }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => handleRateUser(user.id, i)}
                      disabled={rateUserMutation.isPending}
                      className="p-1 rounded hover:bg-slate-100 transition-colors disabled:opacity-50"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          myRating && myRating.rating >= i
                            ? i === 0
                              ? 'fill-red-500 text-red-500'
                              : 'fill-yellow-400 text-yellow-400'
                            : 'text-slate-300 hover:text-slate-400'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {myRating ? `Your rating: ${myRating.rating}/10` : "Click to rate"}
                </div>
              </div>
            </div>
          ))}
        </div>

        {usersWithRatings.length === 0 && (
          <div className="text-center py-12">
            <p className="text-slate-500">No other users to rate at the moment.</p>
          </div>
        )}
      </div>
    </div>
  );
}