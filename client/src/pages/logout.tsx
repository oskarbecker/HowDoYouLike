import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Heart } from 'lucide-react';
import logoImage from '@assets/freigestellt_1753263735519.png';
import { useCurrentUser } from '@/hooks/use-current-user';

export default function Logout() {
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  
  const handleLogout = () => {
    // Redirect to Replit logout URL
    window.location.href = '/api/auth/logout';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header - Same as other pages */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center h-16">
            {/* Current User Rating - Left Side */}
            <div className="flex items-center space-x-3 min-w-0 flex-shrink-0">
              {userLoading ? (
                <div className="text-sm text-slate-400">Loading...</div>
              ) : currentUser ? (
                <div className="flex items-center space-x-3">
                  {/* User Avatar Placeholder - Clickable */}
                  <Link href={`/item/2`}>
                    <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center cursor-pointer hover:bg-slate-300 transition-colors">
                      <User className="w-6 h-6 text-slate-500" />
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
                    <Heart className="w-10 h-10 text-red-500 fill-current" style={{ transform: `translateY(-${Math.max(0, 100 - Math.min(100, ((currentUser.ratedItemsCount || 0) / 25) * 100))}%)` }} />
                  </div>
                  {/* Percentage inside heart */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-xs font-bold text-black leading-none" style={{ marginTop: '-4px' }}>
                      {Math.min(100, Math.round(((currentUser.ratedItemsCount || 0) / 25) * 100))}%
                    </span>
                  </div>
                  
                  {/* Achievement Badge - appears when 100% is reached */}
                  {Math.min(100, ((currentUser.ratedItemsCount || 0) / 25) * 100) >= 100 && (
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

      {/* Main Content */}
      <div className="max-w-md mx-auto p-6 pt-20">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Sign Out
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-center text-gray-600">
              Are you sure you want to sign out of your account?
            </p>
            
            <div className="space-y-3">
              <Button 
                onClick={handleLogout}
                className="w-full bg-red-500 hover:bg-red-600 text-white"
              >
                Sign Out
              </Button>
              
              <Link href="/">
                <Button variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}