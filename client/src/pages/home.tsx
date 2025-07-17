import { useState, useMemo, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, RefreshCw, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RatingCard } from "@/components/rating-card";
import { WikipediaSearch } from "@/components/wikipedia-search";
import type { ItemWithRating } from "@shared/schema";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [activeTab, setActiveTab] = useState("discover");
  const [refreshKey, setRefreshKey] = useState(0);

  // Query for discover mode items
  const { data: discoverItems = [], isLoading: discoverLoading } = useQuery<ItemWithRating[]>({
    queryKey: ["/api/items", searchQuery ? `?search=${searchQuery}` : `?random=10`, refreshKey],
    enabled: activeTab === "discover",
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) {
        params.append('search', searchQuery);
      } else {
        params.append('random', '10');
      }
      const response = await fetch(`/api/items?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch items');
      }
      return response.json();
    },
  });

  // Query for user's rated items
  const { data: ratedItems = [], isLoading: ratedLoading } = useQuery<ItemWithRating[]>({
    queryKey: ["/api/my-ratings"],
    enabled: activeTab === "my-ratings",
  });

  const currentItems = activeTab === "discover" ? discoverItems : ratedItems;
  const isLoading = activeTab === "discover" ? discoverLoading : ratedLoading;

  const filteredItems = useMemo(() => {
    let filtered = currentItems;

    // Apply rating filter
    if (filterRating !== "all") {
      if (activeTab === "my-ratings") {
        const minRating = parseFloat(filterRating);
        filtered = filtered.filter(item => item.userRating && item.userRating.rating >= minRating);
      } else {
        // For discover mode, filter by rating status
        if (filterRating === "rated") {
          filtered = filtered.filter(item => item.hasRated);
        } else if (filterRating === "unrated") {
          filtered = filtered.filter(item => !item.hasRated);
        }
      }
    }

    // Apply search filter
    if (searchQuery && activeTab === "my-ratings") {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );
    }

    // Apply sorting
    if (sortBy === "recent") {
      if (activeTab === "my-ratings") {
        filtered.sort((a, b) => {
          const aTime = a.userRating ? new Date(a.userRating.updatedAt).getTime() : 0;
          const bTime = b.userRating ? new Date(b.userRating.updatedAt).getTime() : 0;
          return bTime - aTime;
        });
      } else {
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    } else if (sortBy === "oldest") {
      if (activeTab === "my-ratings") {
        filtered.sort((a, b) => {
          const aTime = a.userRating ? new Date(a.userRating.updatedAt).getTime() : 0;
          const bTime = b.userRating ? new Date(b.userRating.updatedAt).getTime() : 0;
          return aTime - bTime;
        });
      } else {
        filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      }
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
  }, [currentItems, filterRating, searchQuery, sortBy, activeTab]);

  const stats = useMemo(() => {
    const totalRated = ratedItems.length;
    const avgRating = totalRated > 0 
      ? (ratedItems.reduce((acc, item) => acc + (item.userRating?.rating || 0), 0) / totalRated).toFixed(1)
      : "0.0";
    
    return { totalRated, avgRating };
  }, [ratedItems]);

  const getRandomItems = () => {
    setRefreshKey(prev => prev + 1);
    setSearchQuery("");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is handled by the query dependency
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchQuery("");
    setFilterRating("all");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-slate-900">HowDoYouLike</h1>
              <div className="hidden sm:block">
                <div className="flex items-center space-x-2 text-sm text-slate-600">
                  <Heart className="h-4 w-4 text-red-500" />
                  <span>{stats.totalRated}</span>
                  <span>items rated</span>
                  <span className="text-slate-400">•</span>
                  <span>Avg: <span className="font-semibold text-primary">{stats.avgRating}</span></span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {activeTab === "discover" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={getRandomItems}
                  disabled={isLoading}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Random
                </Button>
              )}
              
              {activeTab === "my-ratings" && (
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
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="discover" className="flex items-center space-x-2">
              <Sparkles className="h-4 w-4" />
              <span>Discover</span>
            </TabsTrigger>
            <TabsTrigger value="my-ratings" className="flex items-center space-x-2">
              <Heart className="h-4 w-4" />
              <span>My Ratings ({stats.totalRated})</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="discover" className="space-y-6">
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
          </TabsContent>

          <TabsContent value="my-ratings" className="space-y-6">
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
                    ? "You haven't rated any items yet. Go to Discover to start rating!"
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
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}