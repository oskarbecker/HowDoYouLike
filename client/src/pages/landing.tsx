import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import logoImage from "@assets/freigestellt_1753263735519.png";
import EmailLogin from "@/components/auth/email-login";
import EmailRegister from "@/components/auth/email-register";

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
          </div>

          <Card>
            <CardContent className="p-6">
              <Tabs defaultValue="login" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login">Sign In</TabsTrigger>
                  <TabsTrigger value="register">Sign Up</TabsTrigger>
                </TabsList>
                
                <TabsContent value="login" className="space-y-4">
                  <EmailLogin />
                  
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or continue with
                      </span>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => window.location.href = '/api/login'}
                    variant="outline"
                    className="w-full"
                  >
                    Continue with Replit
                  </Button>
                </TabsContent>
                
                <TabsContent value="register" className="space-y-4">
                  <EmailRegister />
                  
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">
                        Or continue with
                      </span>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => window.location.href = '/api/login'}
                    variant="outline"
                    className="w-full"
                  >
                    Continue with Replit
                  </Button>
                </TabsContent>
              </Tabs>
              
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