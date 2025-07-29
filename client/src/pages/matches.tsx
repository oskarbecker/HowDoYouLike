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
import { User, Heart, Star, MessageCircle, Info, MoreVertical } from 'lucide-react';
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
  isAI?: boolean;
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

  // Check if user profile is complete before allowing access to matches
  const isProfileComplete = (user: any) => {
    return user?.firstName?.trim() &&
           user?.lastName?.trim() &&
           user?.dateOfBirth &&
           user?.gender &&
           user?.location?.trim();
  };

  // Redirect to settings if profile is incomplete (only when user data is loaded)
  if (currentUser !== undefined && currentUser && !isProfileComplete(currentUser)) {
    setLocation('/settings?incomplete=true');
    return null;
  }

  // Show loading state while user data is being fetched
  if (currentUser === undefined) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          <div className="text-center">
            <div className="text-lg text-gray-600">Loading...</div>
          </div>
        </div>
      </div>
    );
  }

  const { data: matches, isLoading: matchesLoading } = useQuery<UserMatch[]>({
    queryKey: ['/api/matches'],
    enabled: !!currentUser
  });

  const { data: userChats, isLoading: chatsLoading } = useQuery<ChatWithUsers[]>({
    queryKey: ['/api/user/chats'],
    enabled: !!currentUser,
  });

  const isLoading = matchesLoading || chatsLoading;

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

  const dissolveMatchMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await apiRequest('DELETE', `/api/matches/${userId}`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/chats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/matches'] });
    }
  });

  const handleBlockUser = (userId: string) => {
    blockUserMutation.mutate(userId);
  };

  const handleDissolveMatch = (userId: string) => {
    dissolveMatchMutation.mutate(userId);
  };

  const handleReportMatch = (matchUser: { firstName: string; lastName: string; id: string }) => {
    const subject = `Report Match: ${matchUser.firstName} ${matchUser.lastName} (ID: ${matchUser.id})`;
    setLocation(`/report?subject=${encodeURIComponent(subject)}`);
  };

  const availableMatches = Math.floor((currentUser?.ratedItemsCount || 0) / 25) * 5;
  const usedMatches = matches?.length || 0;
  const remainingMatches = Math.max(0, availableMatches - usedMatches);

  // Filter matches based on whether user has chatted with them
  const chatUserIds = new Set(userChats?.filter(chat => chat.user1 && chat.user2).map(chat => 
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
          <div className="mb-4 text-center">
            <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center justify-center gap-3">
              <Heart className="w-8 h-8 text-red-500 fill-current" />
              New Matches
              <Info className="w-6 h-6 text-slate-400" />
            </h1>
            <p className="text-slate-600">Rate 25 items and get 5 new matches based on your interests.</p>
          </div>
        )}

        



        {/* New Matches - Horizontal Layout */}
        {newMatches && newMatches.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-3 px-6">
              <h2 className="text-lg font-semibold text-slate-900">Matches</h2>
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
            <div className="flex gap-4 justify-start overflow-x-auto pb-3 pt-2 px-6 max-w-full">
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
                        match.compatibilityPercentage >= 50 ? 'bg-yellow-500' :
                        'bg-red-500'
                      }`}>
                        {match.compatibilityPercentage}%
                      </div>
                      {/* AI Badge */}
                      {match.isAI && (
                        <div className="absolute bottom-0 -right-1">
                          <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700 px-1 py-0">
                            AI
                          </Badge>
                        </div>
                      )}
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
        {((userChats && userChats.filter(chat => chat.user1 && chat.user2).length > 0) || (matchesWithChats && matchesWithChats.length > 0)) && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3 px-6">Your Chats</h2>
            <div className="space-y-3 max-w-2xl mx-auto">
              {userChats?.filter(chat => chat.user1 && chat.user2).map((chat) => {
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
                                {otherUser.isAI && (
                                  <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                                    AI
                                  </Badge>
                                )}
                                {matchData && matchData.compatibilityPercentage !== undefined && (
                                  <span className={`text-xs font-medium ${
                                    matchData.compatibilityPercentage >= 80 ? 'text-green-600' :
                                    matchData.compatibilityPercentage >= 50 ? 'text-yellow-600' :
                                    'text-red-600'
                                  }`}>
                                    {matchData.compatibilityPercentage}%
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-slate-600 truncate">
                              {chat.lastMessage 
                                ? `${chat.lastMessage.message.substring(0, 50)}...`
                                : "..."
                              }
                            </p>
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
                                  className="text-orange-600"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                  }}
                                >
                                  Dissolve match
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Dissolve Match</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to dissolve the match with {otherUser.firstName} {otherUser.lastName}? This action will:
                                  </AlertDialogDescription>
                                  <div className="mt-2 text-sm text-muted-foreground">
                                    <ul className="list-disc ml-4 space-y-1">
                                      <li>Remove them from your matches</li>
                                      <li>Delete your existing chat conversation</li>
                                      <li>They can still see you in their matches</li>
                                      <li>You might be matched again in the future</li>
                                    </ul>
                                  </div>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction 
                                    onClick={() => handleDissolveMatch(otherUser.id)}
                                    className="bg-orange-600 hover:bg-orange-700"
                                  >
                                    Dissolve Match
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem 
                                  className="text-red-600"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                  }}
                                >
                                  Block user
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Block User</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to block {otherUser.firstName} {otherUser.lastName}? This action will:
                                  </AlertDialogDescription>
                                  <div className="mt-2 text-sm text-muted-foreground">
                                    <ul className="list-disc ml-4 space-y-1">
                                      <li>Remove them from your matches permanently</li>
                                      <li>Delete your existing chat conversation</li>
                                      <li>Prevent them from seeing you in their matches</li>
                                      <li>Prevent future matching with this user</li>
                                      <li>Cannot be undone</li>
                                    </ul>
                                  </div>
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

        {/* No Matches State - Only show when data is loaded and there are no matches or chats */}
        {!isLoading && (!newMatches || newMatches.length === 0) && (!userChats || userChats.length === 0) && (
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