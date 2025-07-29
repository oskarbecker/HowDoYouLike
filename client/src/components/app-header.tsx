import { Link, useLocation } from 'wouter';
import { User, Heart } from 'lucide-react';
import logoImage from '@assets/freigestellt_1753263735519.png';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';

interface AppHeaderProps {
  searchQuery?: string;
  onClearSearch?: () => void;
}

export function AppHeader({ searchQuery = '', onClearSearch }: AppHeaderProps) {
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  const [location, setLocation] = useLocation();

  // Logo click for navigation to home and refresh
  const handleLogoClick = () => {
    // If there's text in the search bar and we have a clear function, clear search first
    if (searchQuery && onClearSearch) {
      onClearSearch();
      return;
    }
    
    if (location === '/') {
      // Already on home page - refresh data
      queryClient.clear();
      // Force refetch of main page data
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
    }
    // Navigate to home page (or stay if already there)
    setLocation('/');
  };

  // Reset progress and generate matches mutation
  const resetProgressMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/user/reset-progress", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      // Force fresh matches data by removing all matches cache
      queryClient.removeQueries({ queryKey: ["/api/matches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
      // Navigate to matches page after reset
      setLocation("/matches");
    },
  });

  // Handle heart click
  const handleHeartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const currentCount = currentUser?.ratedItemsCount || 0;
    const progressInCycle = currentCount % 25;
    const isAtMaxProgress = progressInCycle === 0 && currentCount >= 25;
    
    if (isAtMaxProgress) {
      // At 100% - reset and generate new matches
      resetProgressMutation.mutate();
    } else {
      // Not at 100% - just navigate to matches page
      setLocation("/matches");
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative flex items-center h-16">
          {/* Current User Rating - Left Side */}
          <div className="flex items-center space-x-3 min-w-0 flex-shrink-0">
            {userLoading ? (
              <div className="text-sm text-slate-400">Loading...</div>
            ) : currentUser ? (
              <div className="flex items-center space-x-3">
                {/* User Avatar - Clickable */}
                <Link href={`/item/${currentUser.id}`}>
                  <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-300 transition-colors overflow-hidden">
                    {currentUser.profileImageUrl ? (
                      <img 
                        src={currentUser.profileImageUrl} 
                        alt="Profile" 
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <User className="w-6 h-6 text-slate-500" />
                    )}
                  </div>
                </Link>
                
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
            <img 
              src={logoImage}
              alt="HowDoYouLike"
              className="h-10 cursor-pointer hover:opacity-80 transition-opacity"
              title="Home"
              onClick={handleLogoClick}
            />
          </div>

          {/* Progress Heart - Right Side - Clickable */}
          <div className="flex items-center ml-auto">
            {userLoading ? (
              <div className="w-6 h-6 bg-gray-200 rounded animate-pulse" />
            ) : currentUser ? (
              <div 
                className="relative cursor-pointer hover:scale-105 transition-transform"
                onClick={handleHeartClick}
              >
                <Heart className="w-10 h-10 text-red-500" />
                <div 
                    className="absolute inset-0 overflow-hidden transition-all duration-300"
                    style={{
                      height: `${(() => {
                        const currentCount = currentUser.ratedItemsCount || 0;
                        const progressInCycle = currentCount % 25;
                        // If at exactly 25, 50, 75... stay at 100%
                        if (progressInCycle === 0 && currentCount >= 25) return 100;
                        // Otherwise show progress within current cycle
                        return (progressInCycle / 25) * 100;
                      })()}%`,
                      top: `${(() => {
                        const currentCount = currentUser.ratedItemsCount || 0;
                        const progressInCycle = currentCount % 25;
                        // If at exactly 25, 50, 75... stay at 100%
                        if (progressInCycle === 0 && currentCount >= 25) return 0;
                        // Otherwise show progress within current cycle
                        return 100 - (progressInCycle / 25) * 100;
                      })()}%`
                    }}
                  >
                    <Heart className="w-10 h-10 text-red-500 fill-current" style={{ 
                      transform: `translateY(-${(() => {
                        const currentCount = currentUser.ratedItemsCount || 0;
                        const progressInCycle = currentCount % 25;
                        // If at exactly 25, 50, 75... stay at 100%
                        if (progressInCycle === 0 && currentCount >= 25) return 0;
                        // Otherwise show progress within current cycle
                        return 100 - (progressInCycle / 25) * 100;
                      })()}%)` 
                    }} />
                </div>
                {/* Percentage display inside heart */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-xs font-bold text-black leading-none" style={{ marginTop: '-4px' }}>
                    {(() => {
                      const currentCount = currentUser.ratedItemsCount || 0;
                      const progressInCycle = currentCount % 25;
                      // If at exactly 25, 50, 75... show 100%
                      if (progressInCycle === 0 && currentCount >= 25) return '100%';
                      // Otherwise show progress within current cycle
                      return Math.round((progressInCycle / 25) * 100) + '%';
                    })()}
                  </span>
                </div>
                
                {/* "5" Badge - appears when heart reaches 100% */}
                {((currentUser.ratedItemsCount || 0) % 25) === 0 && (currentUser.ratedItemsCount || 0) >= 25 && (
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center border-2 border-white shadow-lg">
                    <span className="text-xs font-bold text-white">5</span>
                  </div>
                )}

              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}