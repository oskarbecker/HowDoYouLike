import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Heart } from 'lucide-react';
import logoImage from '@assets/freigestellt_1753263735519.png';
import { useCurrentUser } from '@/hooks/use-current-user';

export default function Logout() {
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  
  const handleLogout = async () => {
    try {
      // Clear any client-side cached data
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map(name => caches.delete(name)));
      }
      
      // Redirect to logout endpoint
      window.location.href = '/api/logout';
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback: still try to logout
      window.location.href = '/api/logout';
    }
  };

  return (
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
  );
}