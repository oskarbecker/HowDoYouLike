import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await apiRequest('POST', `/api/chats/${chatId}/messages`, { message });
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/chats', chatId, 'messages'] });
      queryClient.invalidateQueries({ queryKey: ['/api/chats', chatId] });
      setNewMessage('');
    },
  });

  if (chatLoading || messagesLoading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-4 max-w-4xl">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-slate-600">Loading chat...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!chat || !currentUser) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-4 max-w-4xl">
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-slate-600">Chat not found.</p>
              <Button asChild className="mt-4">
                <Link href="/matches">Back to Matches</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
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
    <div className="h-screen bg-white flex flex-col overflow-hidden relative">
      {/* Header - Fixed at top, never scrolls */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 flex-shrink-0 sticky top-0 z-10">
        <Button variant="ghost" size="sm" asChild className="p-2">
          <Link href="/matches">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </Link>
        </Button>
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0">
          {otherUser.profileImageUrl ? (
            <img 
              src={otherUser.profileImageUrl} 
              alt={`${otherUser.firstName}`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-200 flex items-center justify-center">
              <User className="w-6 h-6 text-gray-400" />
            </div>
          )}
        </div>
        <div className="flex-1">
          <h1 className="text-lg font-semibold text-gray-900">
            {otherUser.firstName}
          </h1>
        </div>
      </div>
      
      {/* Messages Area - Scrollable with bottom padding for fixed input */}
      <div className="absolute top-16 bottom-20 left-0 right-0 overflow-y-auto px-4 py-2">
        {/* Conversation Starter */}
        {chat.suggestedTopic && (
          <div className="mb-6 p-4 bg-gray-50 rounded-2xl mx-auto max-w-sm text-center">
            <div className="text-2xl mb-2">💭</div>
            <p className="text-sm text-gray-700 leading-relaxed">
              {chat.suggestedTopic}
            </p>
          </div>
        )}

        {/* Messages */}
        {messages?.length === 0 && !chat.suggestedTopic ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <User className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-lg font-medium mb-2">Say hello!</p>
            <p className="text-sm text-gray-400">Start the conversation</p>
          </div>
        ) : (
          <div className="space-y-4 pb-4">
            {messages?.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-xs px-4 py-2 rounded-2xl ${
                    message.senderId === currentUser.id
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  <p className="text-base leading-relaxed">{message.message}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input - Always visible at bottom */}
      <div className="absolute bottom-0 left-0 right-0 px-4 py-3 bg-white border-t border-gray-200 z-20">
        <form onSubmit={handleSendMessage} className="flex items-center gap-3">
          <div className="flex-1 relative">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message"
              className="w-full pl-4 pr-12 py-3 text-base border border-gray-300 rounded-full focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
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
              className="absolute right-1 top-1/2 transform -translate-y-1/2 w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 p-0"
              size="sm"
            >
              {sendMessageMutation.isPending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}