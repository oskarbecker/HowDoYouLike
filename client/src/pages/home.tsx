import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RatingCard } from "@/components/rating-card";
import { WikipediaSearch } from "@/components/wikipedia-search";
import type { ItemWithRating } from "@shared/schema";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [combinedFilter, setCombinedFilter] = useState("all-recent");

  // Query for all items
  const { data: allItems = [], isLoading, refetch } = useQuery<ItemWithRating[]>({
    queryKey: ["/api/items"],
  });

  const getRandomItems = async () => {
    await refetch();
  };

  // Handle combined filter changes
  const handleCombinedFilterChange = (value: string) => {
    setCombinedFilter(value);
    const [filter, sort] = value.split('-');
    setFilterRating(filter);
    setSortBy(sort);
  };

  const filteredItems = useMemo(() => {
    let filtered = allItems;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );
    }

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
  }, [allItems, searchQuery, filterRating, sortBy]);



  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-slate-900">HowDoYouLike</h1>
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
          <div className="flex items-center space-x-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Input
                type="text"
                placeholder="Search items..."
                className="pl-10 pr-12"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
              
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                <Select value={combinedFilter} onValueChange={handleCombinedFilterChange}>
                  <SelectTrigger className="w-8 h-8 p-0 border-none shadow-none hover:bg-slate-100">
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </SelectTrigger>
                  <SelectContent align="end" className="w-48">
                    <SelectItem value="all-recent">All Items - Recent</SelectItem>
                    <SelectItem value="all-oldest">All Items - Oldest</SelectItem>
                    <SelectItem value="all-rating-high">All Items - Rating (High)</SelectItem>
                    <SelectItem value="all-rating-low">All Items - Rating (Low)</SelectItem>
                    <SelectItem value="all-name">All Items - Name</SelectItem>
                    <SelectItem value="rated-recent">Rated - Recent</SelectItem>
                    <SelectItem value="rated-oldest">Rated - Oldest</SelectItem>
                    <SelectItem value="rated-rating-high">Rated - Rating (High)</SelectItem>
                    <SelectItem value="rated-rating-low">Rated - Rating (Low)</SelectItem>
                    <SelectItem value="rated-name">Rated - Name</SelectItem>
                    <SelectItem value="unrated-recent">Unrated - Recent</SelectItem>
                    <SelectItem value="unrated-oldest">Unrated - Oldest</SelectItem>
                    <SelectItem value="unrated-rating-high">Unrated - Rating (High)</SelectItem>
                    <SelectItem value="unrated-rating-low">Unrated - Rating (Low)</SelectItem>
                    <SelectItem value="unrated-name">Unrated - Name</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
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