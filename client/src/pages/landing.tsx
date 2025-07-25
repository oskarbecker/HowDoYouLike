import { Button } from "@/components/ui/button";
import logoImage from "@assets/freigestellt_1753263735519.png";

export default function Landing() {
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
  );
}