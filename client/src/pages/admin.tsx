import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function AdminPage() {
  const [maleCount, setMaleCount] = useState(200);
  const [femaleCount, setFemaleCount] = useState(200);
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const generateAIUsers = async () => {
    setIsGenerating(true);
    try {
      const response = await apiRequest("/api/admin/generate-ai-users", "POST", {
        maleCount, 
        femaleCount
      });

      toast({
        title: "AI Users Generated",
        description: `Created ${response.created} new AI users (${response.existing} already existed). Total: ${response.total}`,
        variant: "default",
      });
    } catch (error) {
      console.error('Error generating AI users:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate AI users. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <h1 className="text-3xl font-bold mb-6">Admin Panel</h1>
      
      <Card>
        <CardHeader>
          <CardTitle>Generate AI Users</CardTitle>
          <CardDescription>
            Create a large pool of AI users for matching. These users will have realistic German names, 
            Frankfurt area locations, and varied age ranges to provide diverse matching options.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="maleCount">Male Users</Label>
              <Input
                id="maleCount"
                type="number"
                value={maleCount}
                onChange={(e) => setMaleCount(parseInt(e.target.value) || 0)}
                min="0"
                max="500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="femaleCount">Female Users</Label>
              <Input
                id="femaleCount"
                type="number"
                value={femaleCount}
                onChange={(e) => setFemaleCount(parseInt(e.target.value) || 0)}
                min="0"
                max="500"
              />
            </div>
          </div>
          
          <div className="text-sm text-muted-foreground">
            Total users to generate: {maleCount + femaleCount}
          </div>
          
          <Button 
            onClick={generateAIUsers} 
            disabled={isGenerating || (maleCount + femaleCount === 0)}
            className="w-full"
          >
            {isGenerating ? "Generating AI Users..." : "Generate AI Users"}
          </Button>
          
          <div className="text-sm text-muted-foreground space-y-1">
            <p>• AI users will have realistic German names and locations near Frankfurt</p>
            <p>• Ages will range from 18-54 with varied preferences</p>
            <p>• Each user will have a profile picture and some item ratings</p>
            <p>• Duplicate users are automatically prevented</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}