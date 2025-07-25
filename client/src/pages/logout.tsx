import { useEffect } from 'react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import logoImage from '@assets/freigestellt_1753263735519.png';

export default function Logout() {
  const handleLogout = () => {
    // Redirect to Replit logout URL
    window.location.href = '/api/auth/logout';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative flex items-center justify-center h-16">
            {/* Logo - Centered */}
            <Link href="/">
              <img 
                src={logoImage}
                alt="HowDoYouLike"
                className="h-10 cursor-pointer hover:opacity-80 transition-opacity"
                title="Back to discovery"
              />
            </Link>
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