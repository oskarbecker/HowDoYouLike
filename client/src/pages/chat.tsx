import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogTrigger, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/queryClient';
import { User, Send, ArrowLeft } from 'lucide-react';
import { Link } from 'wouter';
import { useCurrentUser } from '@/hooks/use-current-user';
import { queryClient } from '@/lib/queryClient';
import type { ChatWithUsers, ChatMessage } from '@shared/schema';

export default function Chat() {
  const [, params] = useRoute('/chat/:chatId');
  const chatId = params?.chatId;
  const { user: currentUser } = useCurrentUser();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: chat, isLoading: chatLoading } = useQuery<ChatWithUsers>({
    queryKey: ['/api/chats', chatId],
    enabled: !!chatId,
  });

  const { data: messages, isLoading: messagesLoading } = useQuery<ChatMessage[]>({
    queryKey: ['/api/chats', chatId, 'messages'],
    enabled: !!chatId,
  });

  // Auto-scroll to bottom when messages change
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      // Try smooth scroll first
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      
      // Backup: Force scroll to bottom of parent container
      const mainElement = messagesEndRef.current.closest('main');
      if (mainElement) {
        mainElement.scrollTop = mainElement.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Always scroll to bottom when component mounts and when messages load
  useEffect(() => {
    if (messages && messages.length > 0) {
      // Multiple scroll attempts to ensure it works
      setTimeout(() => scrollToBottom(), 50);
      setTimeout(() => scrollToBottom(), 200);
      setTimeout(() => scrollToBottom(), 500);
    }
  }, [messages]);

  // Initial scroll on mount
  useEffect(() => {
    setTimeout(() => scrollToBottom(), 100);
    setTimeout(() => scrollToBottom(), 300);
  }, []);

  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest('POST', `/api/chats/${chatId}/messages`, { message });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chats', chatId] });
      setNewMessage('');
      // Force scroll to bottom after sending message
      setTimeout(() => scrollToBottom(), 100);
    },
  });

  if (chatLoading || messagesLoading) {
    return (
      <div className="h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading chat...</p>
        </div>
      </div>
    );
  }

  if (!chat || !currentUser) {
    return (
      <div className="h-screen bg-white flex items-center justify-center">
        <Card>
          <CardContent className="text-center py-12">
            <p className="text-gray-600">Chat not found.</p>
            <Button asChild className="mt-4">
              <Link href="/matches">Back to Matches</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const otherUser = chat.user1.id === currentUser.id ? chat.user2 : chat.user1;

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      sendMessageMutation.mutate(newMessage.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-white flex flex-col">
      {/* HEADER - ALWAYS VISIBLE AT TOP */}
      <header className="fixed top-16 left-0 right-0 bg-white border-b border-gray-200 p-4 z-50">
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="sm" 
            asChild 
            className="flex-shrink-0"
          >
            <Link href="/matches">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          
          <Dialog>
            <DialogTrigger asChild>
              <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all">
                {otherUser.profileImageUrl ? (
                  <img 
                    src={otherUser.profileImageUrl} 
                    alt={otherUser.firstName || 'User'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                    <User className="w-5 h-5 text-gray-600" />
                  </div>
                )}
              </div>
            </DialogTrigger>
            <DialogContent className="max-w-2xl w-full p-6">
              <DialogTitle className="sr-only">
                {otherUser.firstName}'s Profile Picture
              </DialogTitle>
              <DialogDescription className="sr-only">
                View larger profile picture and details for {otherUser.firstName}
              </DialogDescription>
              <div className="flex flex-col items-center space-y-4">
                <div className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  {otherUser.firstName}
                  {otherUser.isAI && (
                    <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                      AI
                    </Badge>
                  )}
                </div>
                <div className="w-80 h-80 rounded-lg overflow-hidden bg-gray-100">
                  {otherUser.profileImageUrl ? (
                    <img 
                      src={otherUser.profileImageUrl} 
                      alt={otherUser.firstName || 'User'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <User className="w-16 h-16 text-gray-400" />
                    </div>
                  )}
                </div>
                {otherUser.dateOfBirth && (
                  <div className="text-sm text-gray-600">
                    Age: {(() => {
                      const birthDate = new Date(otherUser.dateOfBirth);
                      const today = new Date();
                      let age = today.getFullYear() - birthDate.getFullYear();
                      const monthDiff = today.getMonth() - birthDate.getMonth();
                      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                      }
                      return age;
                    })()}
                  </div>
                )}
                {otherUser.showLocation && otherUser.location && (
                  <div className="text-sm text-gray-600">
                    📍 {otherUser.location}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
          
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-gray-900">
                {otherUser.firstName}
              </h1>
              {otherUser.isAI && (
                <Badge variant="secondary" className="text-xs bg-purple-100 text-purple-700">
                  AI
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              {otherUser.dateOfBirth && (
                <span>
                  {(() => {
                    const birthDate = new Date(otherUser.dateOfBirth);
                    const today = new Date();
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const monthDiff = today.getMonth() - birthDate.getMonth();
                    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                      age--;
                    }
                    return age;
                  })()}
                </span>
              )}
              {otherUser.dateOfBirth && otherUser.showLocation && otherUser.location && (
                <span>•</span>
              )}
              {otherUser.showLocation && otherUser.location && (
                <span>
                  {otherUser.location}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MESSAGES - SCROLLABLE AREA BETWEEN FIXED HEADER AND INPUT */}
      <main className="pt-36 pb-20 flex-1 overflow-y-auto p-4 scrollbar-hide">
        <div className="max-w-2xl mx-auto space-y-4">
          
          {/* Conversation Starter */}
          {(otherUser.isAI || chat.suggestedTopic) && (
            <div className="text-center mb-8">
              <div className="inline-block bg-blue-50 rounded-lg p-4 max-w-sm">
                <div className="text-2xl mb-2">💬</div>
                <p className="text-sm text-blue-800 leading-relaxed">
                  {otherUser.isAI 
                    ? "Hi! What's something you've discovered recently that really excited you?"
                    : chat.suggestedTopic
                  }
                </p>
              </div>
            </div>
          )}

          {/* Messages */}
          {messages?.length === 0 && !otherUser.isAI && !chat.suggestedTopic ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-8 h-8 text-gray-400" />
              </div>
              <h2 className="text-xl font-medium text-gray-900 mb-2">
                Start your conversation
              </h2>
              <p className="text-gray-600">
                Send a message to {otherUser.firstName}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {messages?.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.senderId === currentUser.id ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-xs lg:max-w-sm px-4 py-3 rounded-2xl ${
                      message.senderId === currentUser.id
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.message}</p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </main>

      {/* INPUT BAR - ALWAYS VISIBLE AT BOTTOM */}
      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 z-50">
        <form onSubmit={handleSendMessage} className="max-w-2xl mx-auto">
          <div className="flex gap-3 items-center">
            <div className="flex-1 relative">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={`Message ${otherUser.firstName}...`}
                className="w-full pr-12 py-3 rounded-full border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                disabled={sendMessageMutation.isPending}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    if (newMessage.trim()) {
                      handleSendMessage(e);
                    }
                  }
                }}
              />
              <Button 
                type="submit" 
                disabled={!newMessage.trim() || sendMessageMutation.isPending}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400"
                size="sm"
              >
                {sendMessageMutation.isPending ? (
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-3 h-3" />
                )}
              </Button>
            </div>
          </div>
        </form>
      </footer>
    </div>
  );
}