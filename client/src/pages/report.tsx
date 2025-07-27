import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Send, ArrowLeft } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'wouter';

export default function Report() {
  const [subject, setSubject] = useState('');
  const [commentary, setCommentary] = useState('');
  const { toast } = useToast();

  // Handle URL parameters for pre-filling form
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const subjectParam = urlParams.get('subject');
    
    if (subjectParam) {
      setSubject(decodeURIComponent(subjectParam));
    }
  }, []);

  // Submit report mutation
  const submitReportMutation = useMutation({
    mutationFn: async (data: { subject: string; commentary: string }) => {
      return await apiRequest('POST', '/api/reports', data);
    },
    onSuccess: () => {
      toast({
        title: "Report Submitted",
        description: "Thank you for your report. Our team will review it promptly.",
      });
      // Reset form
      setCommentary('');
    },
    onError: (error) => {
      console.error('Report submission failed:', error);
      toast({
        title: "Submission Failed",
        description: "Failed to submit report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!subject.trim() || !commentary.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide commentary for your report.",
        variant: "destructive",
      });
      return;
    }

    if (commentary.trim().length < 10) {
      toast({
        title: "Commentary Too Short",
        description: "Please provide more detailed commentary (at least 10 characters).",
        variant: "destructive",
      });
      return;
    }

    submitReportMutation.mutate({
      subject: subject.trim(),
      commentary: commentary.trim(),
    });
  };

  return (
    <div className="max-w-2xl mx-auto p-6 pt-8">
      {/* Header */}
      <div className="flex items-center mb-6">
        <Button variant="ghost" size="sm" asChild className="mr-4">
          <Link href="/matches">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Matches
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-red-600 flex items-center space-x-2">
            <AlertTriangle className="w-6 h-6" />
            <span>Anonymous Report</span>
          </CardTitle>
          <p className="text-gray-600 mt-2">
            Report inappropriate behavior or content. All reports are reviewed anonymously by our moderation team.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Subject (read-only) */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Report Subject
              </label>
              <div className="p-3 bg-gray-50 rounded-md border">
                <p className="text-gray-800 font-medium">
                  {subject || 'Anonymous Report'}
                </p>
              </div>
            </div>

            {/* Commentary */}
            <div className="space-y-2">
              <label htmlFor="commentary" className="text-sm font-medium text-gray-700">
                Commentary <span className="text-red-500">*</span>
              </label>
              <Textarea
                id="commentary"
                value={commentary}
                onChange={(e) => setCommentary(e.target.value)}
                placeholder="Please describe the issue in detail. Include specific behaviors, messages, or content that you found inappropriate or concerning..."
                rows={8}
                maxLength={2000}
                className="resize-none"
              />
              <p className="text-sm text-gray-500">
                {commentary.length}/2000 characters
              </p>
            </div>

            {/* Anonymous Notice */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-yellow-800 mb-1">Anonymous Reporting</h4>
                  <p className="text-sm text-yellow-700">
                    This report will be submitted anonymously. Our moderation team will review the content without knowing who submitted it. 
                    We take all reports seriously and will take appropriate action if violations are found.
                  </p>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Button variant="outline" asChild>
                <Link href="/matches">Cancel</Link>
              </Button>
              <Button
                type="submit"
                disabled={submitReportMutation.isPending || !subject.trim() || !commentary.trim()}
                className="flex items-center space-x-2 min-w-[140px] bg-red-600 hover:bg-red-700"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitReportMutation.isPending ? 'Submitting...' : 'Submit Report'}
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
            Reporting Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <h4 className="font-medium text-gray-900">What to Report</h4>
            <p className="text-sm text-gray-600">
              Harassment, inappropriate messages, fake profiles, spam, offensive content, or any behavior that violates our community guidelines.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Be Specific</h4>
            <p className="text-sm text-gray-600">
              Include as much detail as possible about what happened, when it occurred, and any specific messages or behaviors.
            </p>
          </div>
          <div>
            <h4 className="font-medium text-gray-900">Response Time</h4>
            <p className="text-sm text-gray-600">
              Our moderation team typically reviews reports within 24-48 hours. Serious violations are prioritized for immediate review.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}