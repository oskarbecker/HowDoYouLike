import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MessageSquarePlus, Send } from 'lucide-react';
import { useCurrentUser } from '@/hooks/use-current-user';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export default function Feedback() {
  const { user: currentUser, isLoading: userLoading } = useCurrentUser();
  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Handle URL parameters for pre-filling form
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const categoryParam = urlParams.get('category');
    const subjectParam = urlParams.get('subject');
    
    if (categoryParam) {
      // Map the category parameter to match form options
      const categoryMap: Record<string, string> = {
        'Safety': 'safety',
        'Bug': 'bug',
        'Feature': 'feature',
        'General': 'other'
      };
      setCategory(categoryMap[categoryParam] || categoryParam.toLowerCase());
    }
    
    if (subjectParam) {
      setSubject(decodeURIComponent(subjectParam));
    }
  }, []);

  // Submit feedback mutation
  const submitFeedbackMutation = useMutation({
    mutationFn: async (data: { category: string; subject: string; message: string }) => {
      return await apiRequest('POST', '/api/feedback', data);
    },
    onSuccess: () => {
      toast({
        title: "Feedback Submitted",
        description: "Thank you for your feedback! We'll review it and get back to you if needed.",
      });
      // Reset form
      setCategory('');
      setSubject('');
      setMessage('');
    },
    onError: (error) => {
      console.error('Feedback submission failed:', error);
      toast({
        title: "Submission Failed",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!category || !subject.trim() || !message.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields before submitting.",
        variant: "destructive",
      });
      return;
    }

    if (message.trim().length < 10) {
      toast({
        title: "Message Too Short",
        description: "Please provide more detailed feedback (at least 10 characters).",
        variant: "destructive",
      });
      return;
    }

    submitFeedbackMutation.mutate({
      category,
      subject: subject.trim(),
      message: message.trim(),
    });
  };

  if (userLoading) {
    return (
      <div className="max-w-2xl mx-auto p-6 pt-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-6 pt-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-gray-900 flex items-center space-x-2">
            <MessageSquarePlus className="w-6 h-6" />
            <span>Send Feedback</span>
          </CardTitle>
          <p className="text-gray-600 mt-2">
            Help us improve the app by sharing your thoughts, suggestions, or reporting issues.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Feedback Category */}
            <div className="space-y-2">
              <Label htmlFor="category">Feedback Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bug">Bug Report</SelectItem>
                  <SelectItem value="feature">Feature Request</SelectItem>
                  <SelectItem value="improvement">General Improvement</SelectItem>
                  <SelectItem value="usability">Usability Issue</SelectItem>
                  <SelectItem value="performance">Performance Issue</SelectItem>
                  <SelectItem value="safety">Safety Report</SelectItem>
                  <SelectItem value="compliment">Compliment</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Subject */}
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of your feedback"
                maxLength={100}
              />
              <p className="text-sm text-gray-500">
                {subject.length}/100 characters
              </p>
            </div>

            {/* Message */}
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea
                id="message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please provide detailed feedback. If reporting a bug, include steps to reproduce it."
                rows={6}
                maxLength={1000}
              />
              <p className="text-sm text-gray-500">
                {message.length}/1000 characters
              </p>
            </div>

            {/* User Info Display */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Contact Information</h4>
              <p className="text-sm text-gray-600">
                <strong>Email:</strong> {(currentUser as any)?.email || 'Not provided'}
              </p>
              <p className="text-sm text-gray-600">
                <strong>Name:</strong> {(currentUser as any)?.firstName || ''} {(currentUser as any)?.lastName || ''}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                This information will be included with your feedback so we can follow up if needed.
              </p>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Button
                type="submit"
                disabled={submitFeedbackMutation.isPending || !category || !subject.trim() || !message.trim()}
                className="flex items-center space-x-2 min-w-[120px]"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitFeedbackMutation.isPending ? 'Sending...' : 'Send Feedback'}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Guidelines Card */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Feedback Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <h4 className="font-medium text-gray-900">Bug Reports</h4>
            <p className="text-sm text-gray-600">
              Include steps to reproduce the issue, what you expected to happen, and what actually happened.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Feature Requests</h4>
            <p className="text-sm text-gray-600">
              Describe the feature you'd like to see and explain how it would improve your experience.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">General Feedback</h4>
            <p className="text-sm text-gray-600">
              Share your overall experience, what you like, and areas for improvement.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}