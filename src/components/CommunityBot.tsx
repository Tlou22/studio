
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { askCommunityAiBot } from '@/ai/flows/community-ai-bot-flow';
import { Loader2, Sparkles, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';
import { Textarea } from './ui/textarea';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

const CommunityAiBot = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { user } = useAuth();

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
        setTimeout(() => {
             const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
             if(viewport) {
                viewport.scrollTop = viewport.scrollHeight;
             }
        }, 100);
    }
  };

  useEffect(scrollToBottom, [messages]);
  
  useEffect(() => {
    // Initial welcome message from the bot
    setMessages([{ role: 'bot', text: "Hi there! I'm the community AI bot. Ask me anything about the app's features or how to find a taxi rank." }]);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
      if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          const scrollHeight = textareaRef.current.scrollHeight;
          textareaRef.current.style.height = `${scrollHeight}px`;
      }
  }, [input]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', text: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const botResponse = await askCommunityAiBot({ question: input });
      const botMessage: Message = { role: 'bot', text: botResponse };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error('Error asking community bot:', error);
      const errorMessage: Message = {
        role: 'bot',
        text: 'Sorry, something went wrong. Please try again later.',
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const MessageBubble = ({ msg }: { msg: Message }) => {
    const isUser = msg.role === 'user';
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("flex items-start gap-3 w-full", isUser ? "justify-end" : "justify-start")}
        >
            {!isUser && (
                <Avatar className="w-8 h-8 border-2 border-primary/50">
                    <AvatarFallback><Sparkles className="text-primary"/></AvatarFallback>
                </Avatar>
            )}
             <div className={cn(
                    "max-w-[80%] rounded-2xl p-3 text-sm",
                    isUser ? "bg-primary text-primary-foreground rounded-br-lg" : "bg-muted rounded-bl-lg"
                )}>
                <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
             {isUser && (
                <Avatar className="w-8 h-8">
                    <AvatarImage src={user?.photoURL || undefined} />
                    <AvatarFallback>{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
                </Avatar>
            )}
        </motion.div>
    );
  };

  return (
    <Card className="w-full h-full mx-auto flex flex-col shadow-lg flex-grow">
        <CardHeader className="flex flex-row items-center gap-3">
             <Sparkles className="w-6 h-6 text-primary" />
             <h3 className="text-lg font-semibold">Community AI Bot</h3>
        </CardHeader>
        <CardContent className="flex-grow overflow-hidden p-0">
            <ScrollArea ref={scrollAreaRef} className="h-full">
                 <div className="p-4 space-y-4">
                     <AnimatePresence>
                        {messages.map((msg, index) => (
                            <MessageBubble key={index} msg={msg} />
                        ))}
                     </AnimatePresence>
                    {isLoading && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="flex items-start gap-3"
                         >
                            <Avatar className="w-8 h-8 border-2 border-primary/50">
                                <AvatarFallback><Sparkles className="text-primary"/></AvatarFallback>
                            </Avatar>
                            <div className="bg-muted rounded-2xl p-3 rounded-bl-lg">
                                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                            </div>
                        </motion.div>
                    )}
                 </div>
            </ScrollArea>
        </CardContent>
        <CardFooter className="p-4 border-t">
            <form onSubmit={handleSubmit} className="flex w-full items-end gap-2">
                <Textarea
                    ref={textareaRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about fares, routes, features..."
                    disabled={isLoading}
                    autoComplete="off"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e);
                        }
                    }}
                    rows={1}
                    className="max-h-32 resize-none"
                />
                <Button type="submit" disabled={isLoading || !input.trim()}>
                    <Send className="w-4 h-4" />
                </Button>
            </form>
        </CardFooter>
    </Card>
  );
};

export default CommunityAiBot;
