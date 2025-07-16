import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RatingCard } from "@/components/rating-card";
import { AddItemModal } from "@/components/add-item-modal";
import { WikipediaSearch } from "@/components/wikipedia-search";
import type { RatedItem } from "@shared/schema";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [showAddModal, setShowAddModal] = useState(false);

  const { data: items = [], isLoading } = useQuery<RatedItem[]>({
    queryKey: ["/api/rated-items", searchQuery ? `?search=${searchQuery}` : ""],
  });

  const filteredAndSortedItems = useMemo(() => {
    let filtered = items;

    // Filter by rating
    if (filterRating !== "all") {
      filtered = filtered.filter(item => {
        const rating = item.rating;
        switch (filterRating) {
          case "excellent": return rating >= 9;
          case "good": return rating >= 7 && rating < 9;
          case "average": return rating >= 5 && rating < 7;
          case "poor": return rating < 5;
          default: return true;
        }
      });
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "highest":
          return b.rating - a.rating;
        case "lowest":
          return a.rating - b.rating;
        case "alphabetical":
          return a.name.localeCompare(b.name);
        case "recent":
        default:
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
    });

    return filtered;
  }, [items, filterRating, sortBy]);

  const averageRating = useMemo(() => {
    if (items.length === 0) return 0;
    const sum = items.reduce((acc, item) => acc + item.rating, 0);
    return (sum / items.length).toFixed(1);
  }, [items]);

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
              <h1 className="text-2xl font-bold text-slate-900">RateIt</h1>
              <div className="hidden sm:block">
                <div className="flex items-center space-x-2 text-sm text-slate-600">
                  <span>{items.length}</span>
                  <span>items rated</span>
                  <span className="text-slate-400">•</span>
                  <span>Avg: <span className="font-semibold text-primary">{averageRating}</span></span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <form onSubmit={handleSearch} className="relative">
                <Input
                  type="text"
                  placeholder="Search items or Wikipedia..."
                  className="w-64 pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              </form>
              <Button onClick={() => setShowAddModal(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Bar */}
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-slate-700">Filter by rating:</label>
            <Select value={filterRating} onValueChange={setFilterRating}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All ratings</SelectItem>
                <SelectItem value="excellent">9-10 (Excellent)</SelectItem>
                <SelectItem value="good">7-8 (Good)</SelectItem>
                <SelectItem value="average">5-6 (Average)</SelectItem>
                <SelectItem value="poor">0-4 (Poor)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-slate-700">Sort by:</label>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Most recent</SelectItem>
                <SelectItem value="highest">Highest rated</SelectItem>
                <SelectItem value="lowest">Lowest rated</SelectItem>
                <SelectItem value="alphabetical">Alphabetical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Wikipedia Search Results */}
        {searchQuery && (
          <WikipediaSearch searchQuery={searchQuery} />
        )}

        {/* Items Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/2 mb-4"></div>
                  <div className="h-8 bg-slate-200 rounded w-16 mb-4"></div>
                  <div className="h-2 bg-slate-200 rounded w-full"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredAndSortedItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                {searchQuery || filterRating !== "all" ? "No items found" : "No items yet"}
              </h3>
              <p className="text-slate-600 mb-4">
                {searchQuery || filterRating !== "all" 
                  ? "Try adjusting your search or filter criteria" 
                  : "Start rating items by adding your first item"}
              </p>
              {!searchQuery && filterRating === "all" && (
                <Button onClick={() => setShowAddModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Item
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAndSortedItems.map((item) => (
              <RatingCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </main>

      {/* Add Item Modal */}
      <AddItemModal 
        isOpen={showAddModal} 
        onClose={() => setShowAddModal(false)} 
      />

      {/* Floating Action Button for mobile */}
      <Button
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg md:hidden"
        onClick={() => setShowAddModal(true)}
      >
        <Plus className="h-6 w-6" />
      </Button>
    </div>
  );
}
