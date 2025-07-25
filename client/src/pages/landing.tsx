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
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
              Discover and rate items from around the world. Rate anything on a scale from 0-10, 
              scan products with your camera, and explore Wikipedia entries in a whole new way.
            </p>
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

          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Rate Everything
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Use our intuitive 11-star system to rate items from 0-10. See how your ratings compare with others.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Scan Products
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Use your camera to scan barcodes and instantly add products to rate and discover.
              </p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                Discover New Items
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Explore items from Wikipedia, rate users, and build your personal collection of ratings.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}