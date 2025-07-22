import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, ExternalLink, Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface WikipediaSearchResult {
  title: string;
  snippet: string;
  size: number;
  wordcount: number;
  timestamp: string;
  imageUrl?: string;
}

interface WikipediaSearchProps {}

export function WikipediaSearch({}: WikipediaSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [creatingItems, setCreatingItems] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: wikipediaResults = [], isLoading, error } = useQuery<WikipediaSearchResult[]>({
    queryKey: ["/api/wikipedia/search", `?query=${searchQuery}`],
    enabled: Boolean(searchQuery && searchQuery.length > 2),
  });



  const createFromWikipediaMutation = useMutation({
    mutationFn: async (result: WikipediaSearchResult) => {
      const response = await apiRequest("POST", "/api/items/from-wikipedia", {
        title: result.title,
        snippet: result.snippet,
        imageUrl: result.imageUrl,
      });
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/items"] });
      setCreatingItems(prev => {
        const newSet = new Set([...Array.from(prev)]);
        newSet.delete(variables.title);
        return newSet;
      });
      toast({
        title: "Success",
        description: `"${variables.title}" has been added to items`,
      });
    },
    onError: (error: any, variables) => {
      setCreatingItems(prev => {
        const newSet = new Set([...Array.from(prev)]);
        newSet.delete(variables.title);
        return newSet;
      });
      
      if (error.message.includes("already exists")) {
        toast({
          title: "Already exists",
          description: `"${variables.title}" is already available`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    },
  });

  const handleCreateFromWikipedia = (result: WikipediaSearchResult) => {
    setCreatingItems(prev => new Set([...Array.from(prev), result.title]));
    createFromWikipediaMutation.mutate(result);
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString();
  };

  const formatSnippet = (snippet: string) => {
    // Decode HTML entities and truncate snippet if too long
    const decoded = snippet
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&nbsp;/g, ' ');
    
    if (decoded.length > 150) {
      return decoded.substring(0, 150) + "...";
    }
    return decoded;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <div className="relative flex-1">
          <Input
            type="text"
            placeholder="Search Wikipedia to add items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
        </div>
      </div>

      {!searchQuery || searchQuery.length <= 2 ? null : (
        <>
          {isLoading && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>Wikipedia Search Results</span>
                  <Loader2 className="h-4 w-4 animate-spin" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-full mb-2"></div>
                      <div className="h-3 bg-slate-200 rounded w-2/3"></div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {!isLoading && wikipediaResults.length === 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Wikipedia Search Results</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600">No Wikipedia results found for "{searchQuery}"</p>
              </CardContent>
            </Card>
          )}

          {!isLoading && wikipediaResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Wikipedia Search Results</span>
                  <Badge variant="secondary">{wikipediaResults.length} results</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {wikipediaResults.map((result, index) => (
                    <div key={index} className="border border-slate-200 rounded-lg p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-semibold text-slate-900">{result.title}</h3>
                            <a
                              href={`https://en.wikipedia.org/wiki/${encodeURIComponent(result.title)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-500 hover:text-blue-700"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </div>
                          <p className="text-sm text-slate-600 mb-2">
                            {formatSnippet(result.snippet)}
                          </p>
                          <div className="flex items-center space-x-4 text-xs text-slate-500">
                            <span>{result.wordcount} words</span>
                            <span>Last updated: {formatDate(result.timestamp)}</span>
                          </div>
                        </div>
                        <Button
                          onClick={() => handleCreateFromWikipedia(result)}
                          disabled={creatingItems.has(result.title)}
                          size="sm"
                          className="ml-4"
                        >
                          {creatingItems.has(result.title) ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              Adding...
                            </>
                          ) : (
                            <>
                              <Plus className="h-4 w-4 mr-2" />
                              Add Item
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}