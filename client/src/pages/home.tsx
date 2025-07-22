import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Heart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { RatingCard } from "@/components/rating-card";
import type { ItemWithRating } from "@shared/schema";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  // Query for user's rated items
  const { data: ratedItems = [], isLoading } = useQuery<ItemWithRating[]>({
    queryKey: ["/api/my-ratings"],
  });

  const filteredItems = useMemo(() => {
    let filtered = ratedItems;

    // Apply rating filter
    if (filterRating !== "all") {
      const minRating = parseFloat(filterRating);
      filtered = filtered.filter(item => item.userRating && item.userRating.rating >= minRating);
    }

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );
    }

    // Apply sorting
    if (sortBy === "recent") {
      filtered.sort((a, b) => {
        const aTime = a.userRating ? new Date(a.userRating.updatedAt).getTime() : 0;
        const bTime = b.userRating ? new Date(b.userRating.updatedAt).getTime() : 0;
        return bTime - aTime;
      });
    } else if (sortBy === "oldest") {
      filtered.sort((a, b) => {
        const aTime = a.userRating ? new Date(a.userRating.updatedAt).getTime() : 0;
        const bTime = b.userRating ? new Date(b.userRating.updatedAt).getTime() : 0;
        return aTime - bTime;
      });
    } else if (sortBy === "rating-high") {
      filtered.sort((a, b) => {
        const aRating = a.userRating ? a.userRating.rating : 0;
        const bRating = b.userRating ? b.userRating.rating : 0;
        return bRating - aRating;
      });
    } else if (sortBy === "rating-low") {
      filtered.sort((a, b) => {
        const aRating = a.userRating ? a.userRating.rating : 0;
        const bRating = b.userRating ? b.userRating.rating : 0;
        return aRating - bRating;
      });
    } else if (sortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  }, [ratedItems, filterRating, searchQuery, sortBy]);

  const stats = useMemo(() => {
    const totalRated = ratedItems.length;
    const avgRating = totalRated > 0 
      ? (ratedItems.reduce((acc, item) => acc + (item.userRating?.rating || 0), 0) / totalRated).toFixed(1)
      : "0.0";
    
    return { totalRated, avgRating };
  }, [ratedItems]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is handled by the query dependency
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-slate-900">HowDoYouLike</h1>
              <div className="flex items-center space-x-2 text-slate-600">
                <Heart className="h-5 w-5" />
                <span className="text-lg font-medium">My Ratings ({stats.totalRated})</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <form onSubmit={handleSearch} className="relative">
                <Input
                  type="text"
                  placeholder="Search your ratings..."
                  className="w-64 pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              </form>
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
                <SelectItem value="all">All Ratings</SelectItem>
                <SelectItem value="9">9+ Excellent</SelectItem>
                <SelectItem value="7">7+ Good</SelectItem>
                <SelectItem value="5">5+ Average</SelectItem>
                <SelectItem value="0">All Ratings</SelectItem>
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

          <Badge variant="outline" className="whitespace-nowrap">
            {filteredItems.length} items
          </Badge>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="text-slate-500">Loading your ratings...</div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-slate-500">
              {ratedItems.length === 0 
                ? "You haven't rated any items yet."
                : "No items match your current filters"
              }
            </div>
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