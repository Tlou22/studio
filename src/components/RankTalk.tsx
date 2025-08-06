
'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, updateDoc, deleteDoc, runTransaction } from 'firebase/firestore';
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Send, ThumbsUp, ThumbsDown, Trash2, Edit, X, Save, Smile } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { useSettings } from '@/context/SettingsContext';
import { Textarea } from './ui/textarea';
import { Input } from './ui/input';


interface Message {
  id: string;
  text: string;
  createdAt: any;
  rankId: string;
  likes: number;
  dislikes: number;
}

const formatTimestamp = (timestamp: any) => {
    if (!timestamp?.seconds) return 'Just now';
    return new Date(timestamp.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const RankTalk = ({ rankId }: { rankId: string }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSending, setIsSending] = useState(false);
    const { toast } = useToast();
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [editingText, setEditingText] = useState('');
    const { theme } = useSettings();
    const textareaRef = useRef<HTMLTextAreaElement>(null);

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

    useEffect(() => {
        if (!db || !rankId) {
            setError("The chat could not be loaded. Invalid rank specified.");
            setIsLoading(false);
            return;
        }

        const q = query(
            collection(db, "rank_chat_messages"), 
            where("rankId", "==", rankId)
        );

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const msgs: Message[] = [];
            querySnapshot.forEach((doc) => {
                msgs.push({ id: doc.id, ...doc.data() } as Message);
            });
            // Sort messages on the client-side
            msgs.sort((a, b) => {
                if (!a.createdAt) return 1;
                if (!b.createdAt) return -1;
                return a.createdAt.seconds - b.createdAt.seconds;
            });
            setMessages(msgs);
            setIsLoading(false);
        }, (err: any) => {
            console.error("Error fetching messages: ", err);
            setError(`Could not load messages. Please ensure you have permission to view this content. Debug: ${err.message}`);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [rankId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);
    
      // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            const scrollHeight = textareaRef.current.scrollHeight;
            textareaRef.current.style.height = `${scrollHeight}px`;
        }
    }, [newMessage]);


    const handleSendMessage = async (e?: React.FormEvent) => {
        if (e) e.preventDefault();
        if (newMessage.trim() === '' || !db) return;
        setIsSending(true);
        try {
            await addDoc(collection(db, "rank_chat_messages"), {
                text: newMessage,
                rankId: rankId,
                createdAt: serverTimestamp(),
                likes: 0,
                dislikes: 0,
            });
            setNewMessage('');
        } catch (err: any) {
            console.error("Error sending message: ", err);
            toast({ variant: 'destructive', title: 'Error', description: `Could not send message. ${err.message}` });
        } finally {
            setIsSending(false);
        }
    };
    
    const handleVote = async (messageId: string, voteType: 'likes' | 'dislikes') => {
        if (!db) return;
        const messageRef = doc(db, "rank_chat_messages", messageId);
        try {
            await runTransaction(db, async (transaction) => {
                const sfDoc = await transaction.get(messageRef);
                if (!sfDoc.exists()) {
                    throw "Document does not exist!";
                }
                const newCount = (sfDoc.data()[voteType] || 0) + 1;
                transaction.update(messageRef, { [voteType]: newCount });
            });
        } catch (error) {
            console.error("Transaction failed: ", error);
            toast({ variant: "destructive", title: "Vote failed" });
        }
    };

    const handleDelete = async (messageId: string) => {
        if (!db) return;
        await deleteDoc(doc(db, "rank_chat_messages", messageId));
    }
    
    const handleEdit = async (messageId: string) => {
        if (!db || !editingText.trim()) return;
        const messageRef = doc(db, "rank_chat_messages", messageId);
        await updateDoc(messageRef, { text: editingText });
        setEditingMessageId(null);
        setEditingText('');
    }

    if (isLoading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-6 w-6 animate-spin" /></div>;
    }

    if (error) {
        return <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>;
    }
    
    return (
        <div className="flex flex-col h-full">
            <ScrollArea ref={scrollAreaRef} className="flex-grow pr-4 -mr-4">
                <div className="space-y-4">
                <AnimatePresence>
                    {messages.length > 0 ? messages.map(msg => (
                    <motion.div
                        key={msg.id}
                        layout
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                        transition={{ type: 'spring', stiffness: 200, damping: 25 }}
                        className="flex flex-col rounded-lg bg-muted p-3 shadow-sm"
                    >
                        {editingMessageId === msg.id ? (
                            <div className="flex items-center gap-2">
                                <Input value={editingText} onChange={(e) => setEditingText(e.target.value)} className="h-9"/>
                                <Button size="icon" variant="ghost" className="h-9 w-9 text-green-500" onClick={() => handleEdit(msg.id)}><Save className="h-4 w-4"/></Button>
                                <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" onClick={() => setEditingMessageId(null)}><X className="h-4 w-4"/></Button>
                            </div>
                        ) : (
                        <>
                        <p className="text-sm text-foreground break-words">{msg.text}</p>
                        <div className="flex justify-between items-center mt-2">
                            <span className="text-xs text-muted-foreground">{formatTimestamp(msg.createdAt)}</span>
                            <div className="flex items-center">
                                <div className="flex items-center">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleVote(msg.id, 'likes')}><ThumbsUp className="h-4 w-4" /></Button>
                                    <span className="text-xs w-4 text-center">{msg.likes || 0}</span>
                                </div>
                                <div className="flex items-center ml-1">
                                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleVote(msg.id, 'dislikes')}><ThumbsDown className="h-4 w-4" /></Button>
                                    <span className="text-xs w-4 text-center">{msg.dislikes || 0}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-7 w-7 ml-2" onClick={() => { setEditingMessageId(msg.id); setEditingText(msg.text); }}><Edit className="h-4 w-4"/></Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 hover:text-destructive" onClick={() => handleDelete(msg.id)}><Trash2 className="h-4 w-4"/></Button>
                            </div>
                        </div>
                        </>
                        )}
                    </motion.div>
                    )) : <p className="text-center text-sm text-muted-foreground pt-8">No messages yet. Be the first to start the conversation!</p>}
                </AnimatePresence>
                </div>
            </ScrollArea>
             <form onSubmit={handleSendMessage} className="mt-4 pt-4 border-t flex items-end gap-2">
                <Textarea
                    ref={textareaRef}
                    placeholder="Type your message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                    disabled={isSending}
                    rows={1}
                    className="max-h-32 resize-none"
                />
                 <Popover>
                    <PopoverTrigger asChild>
                        <Button type="button" variant="outline" size="icon" disabled={isSending}>
                            <Smile className="h-4 w-4" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="p-0 border-none w-auto">
                        <EmojiPicker 
                            theme={theme === 'dark' ? EmojiTheme.DARK : EmojiTheme.LIGHT} 
                            onEmojiClick={(emojiObject) => setNewMessage(m => m + emojiObject.emoji)} 
                        />
                    </PopoverContent>
                </Popover>
                <Button type="submit" disabled={isSending || newMessage.trim() === ''}>
                    {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
            </form>
        </div>
    );
};

export default RankTalk;
