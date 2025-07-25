import { Button } from "@/components/ui/button";
import logoImage from "@assets/freigestellt_1753263735519.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <div className="mb-8">
            <img 
              src={logoImage}
              alt="HowDoYouLike"
              className="h-20 mx-auto mb-6"
            />
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              HowDoYouLike
            </h1>
            
          </div>

          <div className="mb-12">
            <Button 
              onClick={() => window.location.href = '/api/login'}
              size="lg"
              className="px-8 py-3 text-lg font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Get Started
            </Button>
          </div>

          
        </div>
      </div>
    </div>
  );
}