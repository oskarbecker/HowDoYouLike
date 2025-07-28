import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, X, Loader2 } from "lucide-react";
import logoImage from "@assets/freigestellt_1753263735519.png";

export default function VerifyEmail() {
  const [location] = useLocation();
  const [verificationState, setVerificationState] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');

        if (!token) {
          setVerificationState('error');
          setMessage('No verification token provided');
          return;
        }

        const response = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
        const data = await response.json();

        if (response.ok) {
          setVerificationState('success');
          setMessage(data.message || 'Email verified successfully');
        } else {
          setVerificationState('error');
          setMessage(data.message || 'Email verification failed');
        }
      } catch (error) {
        console.error('Verification error:', error);
        setVerificationState('error');
        setMessage('Email verification failed. Please try again.');
      }
    };

    verifyEmail();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <img 
            src={logoImage}
            alt="HowDoYouLike"
            className="h-16 mx-auto mb-4"
          />
          <h1 className="text-2xl font-bold text-gray-900">Email Verification</h1>
        </div>

        <Card>
          <CardContent className="p-6 text-center space-y-4">
            {verificationState === 'loading' && (
              <>
                <div className="flex justify-center">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                </div>
                <p className="text-gray-600">Verifying your email address...</p>
              </>
            )}

            {verificationState === 'success' && (
              <>
                <div className="flex justify-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Email Verified!</h3>
                  <p className="text-gray-600 mb-4">{message}</p>
                  <p className="text-sm text-gray-500">
                    You can now sign in to your account.
                  </p>
                </div>
                <Button 
                  onClick={() => window.location.href = '/'}
                  className="w-full"
                >
                  Continue to Sign In
                </Button>
              </>
            )}

            {verificationState === 'error' && (
              <>
                <div className="flex justify-center">
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
                    <X className="w-8 h-8 text-red-600" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Verification Failed</h3>
                  <Alert variant="destructive" className="text-left">
                    <AlertDescription>{message}</AlertDescription>
                  </Alert>
                </div>
                <Button 
                  onClick={() => window.location.href = '/'}
                  variant="outline"
                  className="w-full"
                >
                  Back to Home
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}