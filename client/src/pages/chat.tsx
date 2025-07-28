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
    <div className="min-h-screen bg-slate-50">
      {/* Fixed Header */}
      <div className="fixed top-0 left-0 right-0 bg-white border-b border-slate-200 shadow-sm z-50">
        <div className="container mx-auto px-4 py-3 max-w-4xl">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/matches">
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden">
                {otherUser.profileImageUrl ? (
                  <img 
                    src={otherUser.profileImageUrl} 
                    alt={`${otherUser.firstName} ${otherUser.lastName}`}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  <User className="w-6 h-6 text-slate-500" />
                )}
              </div>
              <div>
                <h1 className="text-xl font-semibold text-slate-900">
                  {otherUser.firstName} {otherUser.lastName}
                </h1>
                <p className="text-sm text-slate-500">Chat conversation</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Content with proper layout */}
      <div className="flex flex-col h-screen pt-16 pb-24">
        <div className="container mx-auto px-4 max-w-4xl flex-1 flex flex-col min-h-0">
          
          {/* Conversation Starter - Always visible at top */}
          {chat.suggestedTopic && (
            <div className="mb-4 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4 flex-shrink-0">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 text-sm">💡</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-semibold text-blue-900 mb-1">
                    Conversation Starter
                  </h3>
                  <p className="text-blue-800 text-sm leading-relaxed">
                    {chat.suggestedTopic}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Messages Container - Takes remaining space */}
          <div className="flex-1 bg-white rounded-lg border border-slate-200 overflow-hidden flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages?.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center text-slate-500 py-8">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <User className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-lg font-medium mb-2">Start your conversation</p>
                  <p className="text-sm">
                    {chat.suggestedTopic ? 'Use the conversation starter above or write your own message!' : 'Send a message to begin chatting!'}
                  </p>
                </div>
              ) : (
                <>
                  {messages?.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.senderId === currentUser.id ? 'justify-end' : 'justify-start'} mb-3`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
                          message.senderId === currentUser.id
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-slate-100 text-slate-900 rounded-bl-md'
                        }`}
                      >
                        <p className="text-sm">{message.message}</p>
                        <p className={`text-xs mt-1 ${
                          message.senderId === currentUser.id ? 'text-blue-100' : 'text-slate-500'
                        }`}>
                          {new Date(message.createdAt).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </p>
                      </div>
                    </div>
                  ))}
                  {/* Extra padding to ensure last message is visible above input */}
                  <div className="h-4" />
                  {/* Invisible element to scroll to */}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Message Input - Improved styling */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-lg z-50">
        <div className="container mx-auto px-4 py-4 max-w-4xl">
          <form onSubmit={handleSendMessage} className="flex gap-3 items-end">
            <div className="flex-1">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                className="w-full px-4 py-3 text-base rounded-full border-2 border-slate-200 focus:border-blue-500 focus:ring-0 resize-none"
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
            </div>
            <Button 
              type="submit" 
              disabled={!newMessage.trim() || sendMessageMutation.isPending}
              className="w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-700 flex-shrink-0"
              size="sm"
            >
              {sendMessageMutation.isPending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}