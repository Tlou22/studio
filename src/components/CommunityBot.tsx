
"use client";

import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { askCommunityBot } from '@/ai/flows/community-bot-flow';
import { validateApiKey } from '@/ai/flows/validate-key-flow';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Bot, User, Loader2, Send, Sparkles, AlertTriangle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const formSchema = z.object({
  prompt: z.string().min(1, 'Please enter a message.'),
});

interface Message {
  role: 'user' | 'bot';
  content: string;
}

export default function CommunityBot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isApiKeyValid, setIsApiKeyValid] = useState<boolean | null>(null);
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { prompt: '' },
  });

  useEffect(() => {
    async function checkApiKey() {
      try {
        const { valid, message } = await validateApiKey();
        setIsApiKeyValid(valid);
        if (!valid) {
          setApiKeyError(message);
        }
      } catch (e) {
        setIsApiKeyValid(false);
        setApiKeyError("An unexpected error occurred while validating the API key.");
      }
    }
    checkApiKey();
  }, []);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const userMessage: Message = { role: 'user', content: values.prompt };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    form.reset();

    try {
      const botResponse = await askCommunityBot({ question: values.prompt });
      const botMessage: Message = { role: 'bot', content: botResponse };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error("Error asking community bot:", error);
      const errorMessage = error instanceof Error ? error.message : "The AI bot is currently unavailable. Please try again later.";
      
      toast({
        variant: "destructive",
        title: "AI Error",
        description: errorMessage,
      });
      // Remove the user's message if the bot fails to respond
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setIsLoading(false);
    }
  }

  const isFormDisabled = isLoading || isApiKeyValid === false;

  return (
    <div className="flex flex-col h-[60vh] space-y-4">
      {apiKeyError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>AI Not Configured</AlertTitle>
          <AlertDescription>{apiKeyError}</AlertDescription>
        </Alert>
      )}

      <ScrollArea className="flex-grow p-4 border rounded-lg" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
              {isApiKeyValid === null ? (
                <>
                  <Loader2 className="h-10 w-10 animate-spin mb-4" />
                  <p className="text-lg font-medium">Validating AI Configuration...</p>
                </>
              ) : (
                <>
                  <Sparkles className="h-10 w-10 mb-4" />
                  <p className="text-lg font-medium">Welcome to the AI Community Bot!</p>
                  <p>Ask me anything about taxi ranks, routes, or how to use the app.</p>
                  <p className="text-xs mt-2">e.g., "How do I submit a fare?" or "Is there a rank near Sandton?"</p>
                </>
              )}
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className={cn("flex items-start gap-3", message.role === 'user' ? 'justify-end' : 'justify-start')}>
                {message.role === 'bot' && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                    <Bot className="h-5 w-5" />
                  </div>
                )}
                <div className={cn("max-w-[75%] rounded-lg p-3 text-sm", message.role === 'user' ? 'bg-primary/10' : 'bg-muted')}>
                  <p className="whitespace-pre-wrap">{message.content}</p>
                </div>
                 {message.role === 'user' && (
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <User className="h-5 w-5" />
                  </div>
                )}
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex items-start gap-3 justify-start">
               <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
                <div className="max-w-[75%] rounded-lg p-3 text-sm bg-muted">
                    <p>Thinking...</p>
                </div>
            </div>
          )}
        </div>
      </ScrollArea>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2">
            <FormField
                control={form.control}
                name="prompt"
                render={({ field }) => (
                <FormItem className="flex-grow">
                    <FormControl>
                        <Input placeholder={apiKeyError ? "AI is disabled" : "Ask the bot a question..."} {...field} disabled={isFormDisabled} />
                    </FormControl>
                    <FormMessage />
                </FormItem>
                )}
            />
            <Button type="submit" disabled={isFormDisabled}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
        </form>
      </Form>
    </div>
  );
}
