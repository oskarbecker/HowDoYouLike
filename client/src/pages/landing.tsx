import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import logoImage from "@assets/freigestellt_1753263735519.png";

export default function Landing() {
  const [authMode, setAuthMode] = useState<'landing' | 'auth'>('landing');

  if (authMode === 'auth') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <img 
              src={logoImage}
              alt="HowDoYouLike"
              className="h-16 mx-auto mb-4"
            />
            <h1 className="text-2xl font-bold text-gray-900">Welcome</h1>
            <p className="text-gray-600 mt-2">Sign in to discover and rate amazing things</p>
          </div>

          <Card>
            <CardContent className="p-6">
              <Button 
                onClick={() => window.location.href = '/api/login'}
                className="w-full mb-4"
                size="lg"
              >
                Continue with Replit
              </Button>
              
              <div className="mt-4 text-center">
                <Button 
                  variant="ghost" 
                  onClick={() => setAuthMode('landing')}
                  className="text-sm text-gray-600"
                >
                  ← Back to home
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="text-center max-w-2xl px-4">
        <div className="mb-8">
          <img 
            src={logoImage}
            alt="HowDoYouLike"
            className="h-20 mx-auto mb-6"
          />
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            HowDoYouLike
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            Discover, rate, and connect with things you love
          </p>
        </div>

        <div className="space-y-4">
          <Button 
            onClick={() => setAuthMode('auth')}
            size="lg"
            className="px-8 py-3 text-lg font-semibold bg-blue-600 hover:bg-blue-700 text-white w-full max-w-sm"
          >
            Get Started
          </Button>
          
          <div className="text-sm text-gray-500">
            Sign up or sign in to start rating and discovering
          </div>
        </div>
      </div>
    </div>
  );
}