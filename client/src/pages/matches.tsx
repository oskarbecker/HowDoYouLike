import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { User, Heart, Star, MessageCircle } from 'lucide-react';
import { Link } from 'wouter';
import { useCurrentUser } from '@/hooks/use-current-user';

interface UserMatch {
  id: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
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

  const { data: matches, isLoading } = useQuery<UserMatch[]>({
    queryKey: ['/api/matches'],
    enabled: !!currentUser
  });

  const availableMatches = Math.floor((currentUser?.ratedItemsCount || 0) / 25) * 5;
  const usedMatches = matches?.length || 0;
  const remainingMatches = Math.max(0, availableMatches - usedMatches);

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
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2 flex items-center gap-3">
            <Heart className="w-8 h-8 text-red-500 fill-current" />
            Your Matches
          </h1>
          <p className="text-slate-600">
            People who share your interests based on similar ratings
          </p>
        </div>

        {/* Match Statistics */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">{currentUser?.ratedItemsCount || 0}</div>
                <div className="text-sm text-slate-600">Items Rated</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{availableMatches}</div>
                <div className="text-sm text-slate-600">Matches Available</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">{remainingMatches}</div>
                <div className="text-sm text-slate-600">New Matches</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress to Next Matches */}
        {remainingMatches > 0 && (
          <Card className="mb-6 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
            <CardContent className="pt-6">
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

        {/* New Matches - Horizontal Layout */}
        {matches && matches.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">New Matches</h2>
            <div className="flex gap-4 overflow-x-auto pb-4">
              {matches.map((match) => (
                <Link key={match.id} href={`/item/${match.id}`}>
                  <div className="flex-shrink-0 text-center cursor-pointer hover:transform hover:scale-105 transition-all duration-200">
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
                      <div className={`absolute -top-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md ${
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
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Detailed Matches List */}
        {matches && matches.length > 0 ? (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Match Details</h2>
            {matches.map((match) => (
              <Card key={match.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    {/* User Info */}
                    <div className="flex items-center space-x-4">
                      <Link href={`/item/${match.id}`}>
                        <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-300 transition-colors overflow-hidden">
                          {match.profileImageUrl ? (
                            <img 
                              src={match.profileImageUrl} 
                              alt={`${match.firstName} ${match.lastName}`}
                              className="w-full h-full object-cover rounded-full"
                            />
                          ) : (
                            <User className="w-8 h-8 text-slate-500" />
                          )}
                        </div>
                      </Link>
                      
                      <div>
                        <h3 className="text-xl font-semibold text-slate-900">
                          {match.firstName} {match.lastName}
                        </h3>
                        <div className="flex items-center space-x-4 text-sm text-slate-600">
                          <span className="flex items-center space-x-1">
                            <Star className="w-4 h-4 text-yellow-500" />
                            <span>
                              {match.averageRating !== null ? 
                                (match.averageRating % 1 === 0 ? match.averageRating.toString() : match.averageRating.toFixed(1))
                                : "-"
                              }
                            </span>
                          </span>
                          <span>#{match.totalRatings} ratings</span>
                          <span>{match.sharedRatings} shared items</span>
                        </div>
                      </div>
                    </div>

                    {/* Compatibility Badge */}
                    <div className="text-right">
                      <Badge 
                        variant="secondary" 
                        className={`text-lg px-4 py-2 ${
                          match.compatibilityPercentage >= 80 ? 'bg-green-100 text-green-800' :
                          match.compatibilityPercentage >= 60 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {match.compatibilityPercentage}% match
                      </Badge>
                    </div>
                  </div>

                  {/* Common Items Preview */}
                  {match.commonItems.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-slate-200">
                      <h4 className="text-sm font-medium text-slate-700 mb-2">Similar ratings on:</h4>
                      <div className="flex flex-wrap gap-2">
                        {match.commonItems.slice(0, 3).map((item) => (
                          <div key={item.id} className="bg-slate-100 rounded px-3 py-1 text-sm">
                            <span className="text-slate-800">{item.name}</span>
                            <span className="text-slate-500 ml-2">
                              {item.userRating}/10 → {item.matchRating}/10
                            </span>
                          </div>
                        ))}
                        {match.commonItems.length > 3 && (
                          <div className="bg-slate-100 rounded px-3 py-1 text-sm text-slate-500">
                            +{match.commonItems.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-4 flex space-x-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/item/${match.id}`}>
                        <User className="w-4 h-4 mr-2" />
                        View Profile
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" disabled>
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Message
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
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