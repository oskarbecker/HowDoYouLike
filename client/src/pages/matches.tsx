import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { User, Heart, Star, MessageCircle, Info, MoreVertical, Filter } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useCurrentUser } from '@/hooks/use-current-user';
import { apiRequest, queryClient } from '@/lib/queryClient';
import type { ChatWithUsers } from '@shared/schema';

interface UserMatch {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
  gender?: string;
  compatibilityPercentage: number;
  sharedRatings: number;
  averageRating: number | null;
  totalRatings: number;
  commonItems: Array<{
    id: number;
    name: string;
    userRating: number;
    matchRating: number;
  }>;
}

export default function Matches() {
  const { user: currentUser } = useCurrentUser();
  const [, setLocation] = useLocation();
  const [genderFilter, setGenderFilter] = useState<'all' | 'men' | 'women' | 'both'>('all');

  const { data: matches, isLoading } = useQuery<UserMatch[]>({
    queryKey: ['/api/matches', genderFilter],
    queryFn: async () => {
      const response = await fetch(`/api/matches?genderFilter=${genderFilter}`);
      if (!response.ok) throw new Error('Failed to fetch matches');
      return response.json();
    },
    enabled: !!currentUser
  });

  const { data: userChats } = useQuery<ChatWithUsers[]>({
    queryKey: ['/api/user/chats'],
    enabled: !!currentUser,
  });

  const createChatMutation = useMutation({
    mutationFn: async (otherUserId: string) => {
      const response = await apiRequest('POST', '/api/chats', { otherUserId });
      return await response.json();
    },
    onSuccess: (chat) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/chats'] });
      setLocation(`/chat/${chat.id}`);
    },
  });

  const blockUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest('POST', `/api/users/${userId}/block`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/chats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/matches'] });
    }
  });

  const handleMatchClick = (matchId: string) => {
    createChatMutation.mutate(matchId);
  };

  const handleBlockUser = (userId: string) => {
    if (confirm('Are you sure you want to block this user? This will remove them from your matches and prevent future matching.')) {
      blockUserMutation.mutate(userId);
    }
  };

  const handleReportMatch = (matchUser: { firstName: string; lastName: string; id: string }) => {
    const subject = `Report Match: ${matchUser.firstName} ${matchUser.lastName} (ID: ${matchUser.id})`;
    setLocation(`/report?subject=${encodeURIComponent(subject)}`);
  };

  const availableMatches = Math.floor((currentUser?.ratedItemsCount || 0) / 25) * 5;
  const usedMatches = matches?.length || 0;
  const remainingMatches = Math.max(0, availableMatches - usedMatches);

  // Filter matches based on whether user has chatted with them
  const chatUserIds = new Set(userChats?.map(chat => 
    chat.user1.id === currentUser?.id ? chat.user2.id : chat.user1.id
  ));

  const newMatches = matches?.filter(match => !chatUserIds.has(match.id)) || [];
  const matchesWithChats = matches?.filter(match => chatUserIds.has(match.id)) || [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-slate-600">Finding your matches...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="container mx-auto px-4 py-4 max-w-4xl">
        {/* Header - Only show when no matches */}
        {(!matches || matches.length === 0) && (
          <div className="mb-4">
            <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
              <Heart className="w-8 h-8 text-red-500 fill-current" />
              Your Matches
            </h1>
            <p className="text-slate-600">Rate 25 items and get 5 new matches based on your interests.</p>
          </div>
        )}

        {/* Progress to Next Matches */}
        {remainingMatches > 0 && (
          <Card className="mb-4 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
            <CardContent className="pt-4">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">
                  Rate {25 - ((currentUser?.ratedItemsCount || 0) % 25)} more items
                </h3>
                <p className="text-blue-700 mb-4">to unlock 5 additional matches!</p>
                <div className="w-full bg-blue-200 rounded-full h-3">
                  <div 
                    className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${((currentUser?.ratedItemsCount || 0) % 25) * 4}%` }}
                  ></div>
                </div>
                <p className="text-sm text-blue-600 mt-2">
                  {((currentUser?.ratedItemsCount || 0) % 25)}/25 progress to next matches
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Gender Preference Filter */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Filter className="w-5 h-5 text-slate-600" />
            <span className="text-sm font-medium text-slate-700">Looking for:</span>
            <div className="flex gap-2">
              <Button
                variant={genderFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGenderFilter('all')}
                className="text-xs px-3 py-1"
              >
                Everyone
              </Button>
              <Button
                variant={genderFilter === 'men' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGenderFilter('men')}
                className="text-xs px-3 py-1"
              >
                Men
              </Button>
              <Button
                variant={genderFilter === 'women' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGenderFilter('women')}
                className="text-xs px-3 py-1"
              >
                Women
              </Button>
              <Button
                variant={genderFilter === 'both' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGenderFilter('both')}
                className="text-xs px-3 py-1"
              >
                Both
              </Button>
            </div>
          </div>
        </div>

        {/* New Matches - Horizontal Layout */}
        {newMatches && newMatches.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-xl font-semibold text-slate-900">New Matches</h2>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="text-slate-400 hover:text-slate-600 transition-colors">
                      <Info className="w-4 h-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs">
                    <p>Rate 25 items and get 5 new matches based on your interests.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-4 pt-2">
              {newMatches.map((match) => (
                <div key={match.id} onClick={() => handleMatchClick(match.id)} className="flex-shrink-0 text-center cursor-pointer hover:transform hover:scale-105 transition-all duration-200">
                  {/* Profile Picture */}
                    <div className="relative mb-2">
                      <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden border-3 border-white shadow-lg">
                        {match.profileImageUrl ? (
                          <img 
                            src={match.profileImageUrl} 
                            alt={`${match.firstName} ${match.lastName}`}
                            className="w-full h-full object-cover rounded-full"
                          />
                        ) : (
                          <User className="w-10 h-10 text-slate-500" />
                        )}
                      </div>
                      {/* Percentage Badge */}
                      <div className={`absolute top-0 -right-1 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md ${
                        match.compatibilityPercentage >= 80 ? 'bg-green-500' :
                        match.compatibilityPercentage >= 60 ? 'bg-yellow-500' :
                        'bg-orange-500'
                      }`}>
                        {match.compatibilityPercentage}%
                      </div>
                    </div>
                    {/* Name */}
                    <div className="w-24">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {match.firstName}
                      </p>
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {match.lastName}
                      </p>
                    </div>
                  </div>
              ))}
            </div>
          </div>
        )}

        {/* Existing Chats */}
        {((userChats && userChats.length > 0) || (matchesWithChats && matchesWithChats.length > 0)) && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900 mb-3">Your Chats</h2>
            <div className="space-y-3">
              {userChats?.map((chat) => {
                const otherUser = chat.user1.id === currentUser?.id ? chat.user2 : chat.user1;
                const matchData = matchesWithChats.find(m => m.id === otherUser.id);
                return (
                  <Card key={chat.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Link href={`/chat/${chat.id}`} className="contents cursor-pointer">
                          <div className="w-12 h-12 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden">
                            {otherUser.profileImageUrl ? (
                              <img 
                                src={otherUser.profileImageUrl} 
                                alt={`${otherUser.firstName} ${otherUser.lastName}`}
                                className="w-full h-full object-cover rounded-full"
                              />
                            ) : (
                              <User className="w-6 h-6 text-slate-500" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <h3 className="font-medium text-slate-900">
                                  {otherUser.firstName} {otherUser.lastName}
                                </h3>
                                {matchData && (
                                  <span className="text-xs text-green-600 font-medium">
                                    {matchData.compatibilityPercentage}%
                                  </span>
                                )}
                              </div>
                            </div>
                            {chat.lastMessage ? (
                              <p className="text-sm text-slate-600 truncate">
                                {chat.lastMessage.message.substring(0, 50)}...
                              </p>
                            ) : (
                              <p className="text-sm text-slate-500">
                                {chat.suggestedTopic?.substring(0, 50)}...
                              </p>
                            )}
                          </div>
                        </Link>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem 
                                  className="text-red-600"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                  }}
                                >
                                  Block user and dissolve match
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Block User</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to block {otherUser.firstName} {otherUser.lastName}? This action will:
                                    <br /><br />
                                    • Remove them from your matches permanently
                                    <br />
                                    • Delete your existing chat conversation  
                                    <br />
                                    • Prevent them from seeing you in their matches
                                    <br />
                                    • Cannot be undone
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction 
                                    onClick={() => handleBlockUser(otherUser.id)}
                                    className="bg-red-600 hover:bg-red-700"
                                  >
                                    Block User
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            <DropdownMenuItem 
                              className="text-red-600"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleReportMatch({
                                  firstName: otherUser.firstName || '',
                                  lastName: otherUser.lastName || '',
                                  id: otherUser.id
                                });
                              }}
                            >
                              Report Match
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* No Matches State */}
        {(!newMatches || newMatches.length === 0) && (!userChats || userChats.length === 0) && (
          <Card>
            <CardContent className="text-center py-12">
              <Heart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-600 mb-2">No Matches Yet</h3>
              <p className="text-slate-500 mb-6">
                {availableMatches === 0 
                  ? `Rate ${25 - (currentUser?.ratedItemsCount || 0)} more items to unlock your first 5 matches!`
                  : "Your matches will appear here as we find people with similar interests."
                }
              </p>
              <Button asChild>
                <Link href="/">
                  <Star className="w-4 h-4 mr-2" />
                  Start Rating Items
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}