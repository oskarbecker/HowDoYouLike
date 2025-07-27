import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, X, Scan, User, Heart, MoreVertical, Settings, MessageSquarePlus, Shield, Share, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { RatingCard } from "@/components/rating-card";
import { HybridScanner } from "@/components/hybrid-scanner";
import type { ItemWithRating } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import logoImage from "@assets/freigestellt_1753263735519.png";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState("all");
  const [sortBy, setSortBy] = useState("recent");
  const [combinedFilter, setCombinedFilter] = useState("all-recent");
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);

  const queryClient = useQueryClient();
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  const { toast } = useToast();

  // Reset progress mutation
  const resetProgressMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/user/reset-progress', 'POST');
    },
    onSuccess: () => {
      // Immediately invalidate and refetch user data and items
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
    },
    onError: (error) => {
      console.error('Failed to reset progress:', error);
      toast({
        title: "Error",
        description: "Failed to reset progress. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Query for all items
  const { data: allItems = [], isLoading, refetch } = useQuery<ItemWithRating[]>({
    queryKey: ["/api/items"],
  });

  // Wikipedia search query
  const wikipediaSearchQuery = useQuery({
    queryKey: ["/api/wikipedia/search", searchQuery],
    queryFn: async () => {
      const response = await fetch(`/api/wikipedia/search?query=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Wikipedia search failed');
      return response.json();
    },
    enabled: searchQuery.length > 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Mutation to create item from Wikipedia
  const createItemMutation = useMutation({
    mutationFn: (wikipediaItem: any) =>
      apiRequest("POST", "/api/items/from-wikipedia", wikipediaItem),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
    },
  });

  // Mutation to create item from barcode
  const createItemFromBarcodeMutation = useMutation({
    mutationFn: (barcode: string) =>
      apiRequest("POST", "/api/items/from-barcode", { barcode }),
    onSuccess: (newItem) => {
      // Optimistically update the cache to show the new item immediately
      queryClient.setQueryData(["/api/items"], (oldData: ItemWithRating[] | undefined) => {
        if (!oldData) return [newItem];
        return [newItem, ...oldData];
      });
      
      // Then invalidate to ensure sync with server
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      
      // Close scanner
      setShowBarcodeScanner(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add product",
        variant: "destructive",
      });
      setShowBarcodeScanner(false);
    },
  });

  const getRandomItems = async () => {
    // Clear any existing search and filters to show fresh random items
    setSearchQuery("");
    setCombinedFilter("all-recent");
    setFilterRating("all");
    setSortBy("recent");
    
    // Fetch new random items from API
    const response = await fetch('/api/items?random=10');
    const randomItems = await response.json();
    
    // Update the cache with the new random items
    queryClient.setQueryData(["/api/items"], randomItems);
  };

  // Handle combined filter changes
  const handleCombinedFilterChange = (value: string) => {
    setCombinedFilter(value);
    if (value === "all-users") {
      setFilterRating("users");
      setSortBy("name");
    } else {
      const [filter, sort] = value.split('-');
      setFilterRating(filter);
      setSortBy(sort);
    }
  };

  // Handle clearing search
  const clearSearch = () => {
    setSearchQuery("");
  };

  // Handle barcode scan result
  const handleBarcodeScan = (barcode: string) => {
    // Close scanner immediately for better UX
    setShowBarcodeScanner(false);
    createItemFromBarcodeMutation.mutate(barcode);
  };

  // Combined results from existing items and Wikipedia
  const displayItems = useMemo(() => {
    let filtered = allItems;

    // When searching, show search results without any filters
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      
      // Filter existing items by search query
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );

      // Add Wikipedia results if available
      if (wikipediaSearchQuery.data && Array.isArray(wikipediaSearchQuery.data)) {
        const existingNames = new Set(filtered.map(item => item.name.toLowerCase()));
        const newWikipediaItems = wikipediaSearchQuery.data
          .filter((wikiItem: any) => !existingNames.has(wikiItem.title?.toLowerCase()))
          .map((wikiItem: any, index: any) => ({
            id: `wiki_${wikiItem.title?.replace(/[^a-zA-Z0-9]/g, '_')}_${index}`,
            name: wikiItem.title || "",
            description: wikiItem.snippet?.replace(/<[^>]*>/g, '').replace(/&#039;/g, "'") || "Wikipedia article",
            imageUrl: wikiItem.imageUrl || wikiItem.thumbnail?.source || null,
            wikipediaUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiItem.title)}`,
            createdAt: new Date(),
            updatedAt: new Date(),
            userRating: null,
            hasRated: false,
            averageRating: null,
            totalRatings: 0,
            _isWikipediaItem: true,
            _wikipediaPageId: wikiItem.pageid,
          } as any));

        filtered = [...filtered, ...newWikipediaItems];
      }

      // When searching, only sort by relevance/name, no filtering
      filtered.sort((a, b) => a.name.localeCompare(b.name));
      

      
      return filtered;
    }

    // When NOT searching, apply all filters and sorting normally
    if (filterRating === "rated") {
      filtered = filtered.filter(item => item.userRating);
    } else if (filterRating === "unrated") {
      filtered = filtered.filter(item => !item.userRating);
    } else if (filterRating === "users") {
      filtered = filtered.filter(item => item.isUser);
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
  }, [allItems, searchQuery, filterRating, sortBy, wikipediaSearchQuery.data]);





  return (
    <>
      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Mobile: search bar with buttons together, Desktop: search bar separate */}
          <div className="flex gap-3 flex-1 sm:max-w-3xl sm:mr-4">
            <div className="relative flex-1">
              <Input
                type="text"
                placeholder="Search..."
                className="pr-12"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            
            {searchQuery ? (
              // Show X icon when there's text in search bar
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 w-8 h-8 p-0 hover:bg-slate-100"
                onClick={clearSearch}
              >
                <X className="h-4 w-4 text-slate-400 hover:text-slate-600" />
              </Button>
            ) : (
              // Show chevron dropdown when search bar is empty
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <Select value={combinedFilter} onValueChange={handleCombinedFilterChange}>
                  <SelectTrigger className="w-8 h-8 p-0 border-none shadow-none hover:bg-slate-100 pointer-events-auto bg-transparent flex items-center justify-center">
                  </SelectTrigger>
                  <SelectContent align="end" className="w-48">
                    <SelectItem value="all-recent">All Items - Recent</SelectItem>
                    <SelectItem value="all-oldest">All Items - Oldest</SelectItem>
                    <SelectItem value="all-rating-high">All Items - Rating (High)</SelectItem>
                    <SelectItem value="all-rating-low">All Items - Rating (Low)</SelectItem>
                    <SelectItem value="all-users">All Users</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            </div>
            
            {/* Mobile: Buttons stay with search bar, Desktop: Move to right */}
            <div className="flex gap-2 sm:hidden">
              {/* Barcode Scanner Button */}
              <Button 
                onClick={() => setShowBarcodeScanner(true)}
                className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white"
                disabled={createItemFromBarcodeMutation.isPending}
              >
                <Scan className="w-4 h-4" />
                <span className="hidden sm:inline">Scan</span>
              </Button>
              
              {/* Three Dots Menu Button */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost"
                    size="sm"
                    className="flex items-center justify-center w-10 h-10 p-0 hover:bg-slate-100"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link href="/settings" className="flex items-center space-x-2 w-full">
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/feedback" className="flex items-center space-x-2 w-full">
                      <MessageSquarePlus className="w-4 h-4" />
                      <span>Feedback</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="flex items-center space-x-2">
                      <Shield className="w-4 h-4" />
                      <span>Legal</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      <DropdownMenuItem onClick={() => alert('Terms of Use coming soon')}>
                        Terms of Use
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('Privacy Policy coming soon')}>
                        Privacy Policy
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('Imprint coming soon')}>
                        Imprint
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('Pre-contractual Information coming soon')}>
                        Pre-contractual Information
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('License Data Sources coming soon')}>
                        License Data Sources
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('Open Source Licenses coming soon')}>
                        Open Source Licenses
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('Disclaimer of Liability coming soon')}>
                        Disclaimer of Liability
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => alert('Dispute Resolution coming soon')}>
                        Dispute Resolution
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuItem
                    onClick={() => {
                      const appUrl = window.location.origin;
                      const shareData = {
                        title: 'HowDoYouLike - Rate & Discover',
                        text: 'Check out this amazing rating and discovery platform where you can rate anything from 0-10!',
                        url: appUrl
                      };

                      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
                        navigator.share(shareData).catch((err) => {
                          console.error('Error sharing:', err);
                          navigator.clipboard.writeText(appUrl);
                        });
                      } else {
                        // Fallback to clipboard
                        navigator.clipboard.writeText(appUrl).then(() => {
                          // Silent success - no notification per user preference
                        }).catch((err) => {
                          console.error('Failed to copy to clipboard:', err);
                        });
                      }
                    }}
                    className="flex items-center space-x-2"
                  >
                    <Share className="w-4 h-4" />
                    <span>Share</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/logout" className="flex items-center space-x-2 w-full">
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          
          {/* Desktop: Buttons on the right side */}
          <div className="hidden sm:flex gap-4">
            {/* Barcode Scanner Button */}
            <Button 
              onClick={() => setShowBarcodeScanner(true)}
              className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white"
              disabled={createItemFromBarcodeMutation.isPending}
            >
              <Scan className="w-4 h-4" />
              <span className="inline">Scan</span>
            </Button>
            
            {/* Three Dots Menu Button */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost"
                  size="sm"
                  className="flex items-center justify-center w-10 h-10 p-0 hover:bg-slate-100"
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link href="/settings" className="flex items-center space-x-2 w-full">
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/feedback" className="flex items-center space-x-2 w-full">
                    <MessageSquarePlus className="w-4 h-4" />
                    <span>Feedback</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="flex items-center space-x-2">
                    <Shield className="w-4 h-4" />
                    <span>Legal</span>
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={() => alert('Terms of Use coming soon')}>
                      Terms of Use
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('Privacy Policy coming soon')}>
                      Privacy Policy
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('Imprint coming soon')}>
                      Imprint
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('Pre-contractual Information coming soon')}>
                      Pre-contractual Information
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('License Data Sources coming soon')}>
                      License Data Sources
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('Open Source Licenses coming soon')}>
                      Open Source Licenses
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('Disclaimer of Liability coming soon')}>
                      Disclaimer of Liability
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => alert('Dispute Resolution coming soon')}>
                      Dispute Resolution
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuItem
                  onClick={() => {
                    const appUrl = window.location.origin;
                    const shareData = {
                      title: 'HowDoYouLike - Rate & Discover',
                      text: 'Check out this amazing rating and discovery platform where you can rate anything from 0-10!',
                      url: appUrl
                    };

                    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
                      navigator.share(shareData).catch((err) => {
                        console.error('Error sharing:', err);
                        navigator.clipboard.writeText(appUrl);
                      });
                    } else {
                      // Fallback to clipboard
                      navigator.clipboard.writeText(appUrl).then(() => {
                        // Silent success - no notification per user preference
                      }).catch((err) => {
                        console.error('Failed to copy to clipboard:', err);
                      });
                    }
                  }}
                  className="flex items-center space-x-2"
                >
                  <Share className="w-4 h-4" />
                  <span>Share</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/logout" className="flex items-center space-x-2 w-full">
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {isLoading || (searchQuery.length > 2 && wikipediaSearchQuery.isLoading) ? (
          <div className="text-center py-12">
            <div className="text-slate-500">
              {searchQuery.length > 2 ? "Searching..." : "Loading items..."}
            </div>
          </div>
        ) : displayItems.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-slate-500">
              {searchQuery ? "No items found for your search" : "No items found"}
            </div>
            {!searchQuery && (
              <div className="mt-4 text-sm text-slate-400">
                Click the logo above to load random items
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayItems.map((item) => (
              <RatingCard 
                key={item.id} 
                item={item}
              />
            ))}
          </div>
        )}
      </main>
      
      {/* Barcode Scanner Modal */}
      {showBarcodeScanner && (
        <HybridScanner
          onScanResult={handleBarcodeScan}
          onClose={() => setShowBarcodeScanner(false)}
        />
      )}
    </>
  );
}