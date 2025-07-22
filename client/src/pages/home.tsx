import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RatingCard } from "@/components/rating-card";
import { WikipediaSearch } from "@/components/wikipedia-search";
import type { ItemWithRating } from "@shared/schema";

export default function Home() {
  const [filterRating, setFilterRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  // Query for all items
  const { data: allItems = [], isLoading, refetch } = useQuery<ItemWithRating[]>({
    queryKey: ["/api/items"],
  });

  const getRandomItems = async () => {
    await refetch();
  };

  const filteredItems = useMemo(() => {
    let filtered = allItems;

    // Apply rating filter
    if (filterRating === "rated") {
      filtered = filtered.filter(item => item.userRating);
    } else if (filterRating === "unrated") {
      filtered = filtered.filter(item => !item.userRating);
    }

    // Apply sorting
    if (sortBy === "recent") {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "oldest") {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else if (sortBy === "rating-high") {
      filtered.sort((a, b) => {
        const aRating = a.averageRating || 0;
        const bRating = b.averageRating || 0;
        return bRating - aRating;
      });
    } else if (sortBy === "rating-low") {
      filtered.sort((a, b) => {
        const aRating = a.averageRating || 0;
        const bRating = b.averageRating || 0;
        return aRating - bRating;
      });
    } else if (sortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  }, [allItems, filterRating, sortBy]);



  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-slate-900">HowDoYouLike</h1>
              <div className="flex items-center space-x-2 text-slate-600">
                <Sparkles className="h-5 w-5" />
                <span className="text-lg font-medium">Discover</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={getRandomItems}
                disabled={isLoading}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Random
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-4">
            <Select value={filterRating} onValueChange={setFilterRating}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Items</SelectItem>
                <SelectItem value="rated">Rated</SelectItem>
                <SelectItem value="unrated">Unrated</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Recent</SelectItem>
                <SelectItem value="oldest">Oldest</SelectItem>
                <SelectItem value="rating-high">Rating (High)</SelectItem>
                <SelectItem value="rating-low">Rating (Low)</SelectItem>
                <SelectItem value="name">Name</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <WikipediaSearch />
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="text-slate-500">Loading items...</div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-slate-500">No items found</div>
            <Button onClick={getRandomItems} variant="outline" className="mt-4">
              <RefreshCw className="h-4 w-4 mr-2" />
              Load Random Items
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <RatingCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}