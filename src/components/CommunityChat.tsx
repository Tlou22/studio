
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { db } from '@/lib/firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, orderBy, doc, deleteDoc, updateDoc, Timestamp, runTransaction, where } from 'firebase/firestore';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Loader2, User, RefreshCw, Pencil, Trash2, Check, X, Smile, ThumbsDown, ThumbsUp, MessageSquareReply, CornerDownRight, MessagesSquare } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn, getDistance } from '@/lib/utils';
import { AnimatePresence, motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal } from "lucide-react"
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { useSettings } from '@/context/SettingsContext';

const adjectives = ["Clever", "Brave", "Friendly", "Swift", "Wise", "Happy", "Lucky", "Eager", "Calm", "Bold"];
const animals = ["Meerkat", "Springbok", "Hadeda", "Lion", "Zebra", "Gecko", "Eagle", "Rhino", "Hippo", "Kudu"];
const colors = [
  '#f87171', '#fb923c', '#facc15', '#4ade80', '#22d3ee', '#60a5fa', '#a78bfa', '#f472b6'
];

interface Message {
  id: string;
  text: string;
  user: UserIdentity;
  createdAt: Date | null;
  rankId: string;
  likes: number;
  dislikes: number;
  votedBy: string[];
  replyTo?: string | null;
  parentMessage?: {
      text: string;
      user: string;
  } | null;
}

interface UserIdentity {
  id: string;
  name: string;
  color: string;
}

// --- Identity Setup Component ---
const IdentitySetup = ({ onIdentitySet }: { onIdentitySet: (id: UserIdentity) => void }) => {
    const [name, setName] = useState('');
    const [color, setColor] = useState('');

    const generateIdentity = useCallback(() => {
        const randomAdjective = adjectives[Math.floor(Math.random() * adjectives.length)];
        const randomAnimal = animals[Math.floor(Math.random() * animals.length)];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];
        setName(`${randomAdjective} ${randomAnimal}`);
        setColor(randomColor);
    }, []);

    useEffect(() => {
        generateIdentity();
    }, [generateIdentity]);
    
    const handleSave = () => {
        if (!name.trim()) return;
        const newIdentity = {
            id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            name: name.trim(),
            color: color
        };
        localStorage.setItem('taxiwav_chat_identity', JSON.stringify(newIdentity));
        onIdentitySet(newIdentity);
    }

    return (
        <Dialog open={true}>
            <DialogContent hideCloseButton={true} className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Welcome to Community Chat!</DialogTitle>
                    <DialogDescription>
                        To keep things friendly and anonymous, we've generated a name for you. You can accept it, generate a new one, or type your own.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4">
                    <div className="flex items-center gap-4">
                        <Avatar>
                            <AvatarFallback style={{ backgroundColor: color }}>
                                {name.charAt(0)}
                            </AvatarFallback>
                        </Avatar>
                        <Input value={name} onChange={e => setName(e.target.value)} />
                        <Button onClick={generateIdentity} variant="outline" size="icon">
                            <RefreshCw className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
                <DialogFooter>
                    <Button onClick={handleSave} className="w-full">Join the Chat</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// --- Main Chat Component ---
const CommunityChat = () => {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { theme } = useSettings();

  const [identity, setIdentity] = useState<UserIdentity | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);
  const [editText, setEditText] = useState("");
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  
  const rankId = searchParams.get('rankId');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
        const savedIdentity = localStorage.getItem('taxiwav_chat_identity');
        if (savedIdentity) {
            setIdentity(JSON.parse(savedIdentity));
        }
    } catch(e) { console.error(e) }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!identity || !db || !rankId) return;
    
    setIsLoading(true);

    const q = query(
        collection(db, 'communityChat'), 
        where('rankId', '==', rankId),
        orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const messageMap = new Map<string, Message>();
        const rawMessages: Message[] = [];

        snapshot.forEach(doc => {
            const data = doc.data();
            const createdAt = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
            const msg: Message = {
                id: doc.id,
                text: data.text,
                user: data.user,
                createdAt,
                rankId: data.rankId,
                likes: data.likes || 0,
                dislikes: data.dislikes || 0,
                votedBy: data.votedBy || [],
                replyTo: data.replyTo || null,
            };
            messageMap.set(doc.id, msg);
            rawMessages.push(msg);
        });

        // Enrich messages with parent info
        const enrichedMessages = rawMessages.map(msg => {
            if (msg.replyTo) {
                const parent = messageMap.get(msg.replyTo);
                if (parent) {
                    msg.parentMessage = {
                        text: parent.text,
                        user: parent.user.name,
                    };
                }
            }
            return msg;
        });

        setMessages(enrichedMessages);
        setIsLoading(false);
    }, (error) => {
        console.error("Error fetching messages:", error);
        toast({ variant: "destructive", title: "Could not load chat.", description: "Please try again later."});
        setIsLoading(false);
    });

    return () => unsubscribe();

  }, [rankId, identity, toast]);
  
  useEffect(() => {
    if (scrollAreaRef.current) {
        scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !identity || !db || !rankId) return;
    setIsSending(true);

    try {
        await addDoc(collection(db, 'communityChat'), {
            text: newMessage.trim(),
            user: identity,
            createdAt: serverTimestamp(),
            rankId: rankId,
            likes: 0,
            dislikes: 0,
            votedBy: [],
            replyTo: replyingTo ? replyingTo.id : null,
        });
        setNewMessage('');
        setReplyingTo(null);
    } catch (error) {
        console.error("Error sending message:", error);
        toast({ variant: "destructive", title: "Message failed to send." });
    } finally {
        setIsSending(false);
    }
  };
  
  const handleUpdateMessage = async () => {
    if (!editText.trim() || !editingMessage || !db) return;
    
    const messageRef = doc(db, 'communityChat', editingMessage.id);
    try {
      await updateDoc(messageRef, { text: editText.trim() });
      setEditingMessage(null);
      setEditText("");
      toast({ variant: 'success', title: "Message Updated" });
    } catch (error) {
      console.error("Error updating message:", error);
      toast({ variant: "destructive", title: "Could not update message." });
    }
  };
  
  const handleDeleteMessage = async (messageId: string) => {
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'communityChat', messageId));
      toast({ variant: 'success', title: "Message Deleted" });
    } catch (error) {
      console.error("Error deleting message:", error);
      toast({ variant: "destructive", title: "Could not delete message." });
    }
  };

  const handleVote = async (messageId: string, voteType: 'like' | 'dislike') => {
    if (!identity || !db) return;
    const messageRef = doc(db, 'communityChat', messageId);

    try {
      await runTransaction(db, async (transaction) => {
        const messageDoc = await transaction.get(messageRef);
        if (!messageDoc.exists()) {
          throw new Error("Message does not exist!");
        }

        const data = messageDoc.data();
        const votedBy: string[] = data.votedBy || [];

        if (votedBy.includes(identity.id)) {
          toast({ variant: "destructive", title: "Already Voted", description: "You can only vote once per message." });
          return;
        }

        const newLikes = (data.likes || 0) + (voteType === 'like' ? 1 : 0);
        const newDislikes = (data.dislikes || 0) + (voteType === 'dislike' ? 1 : 0);
        const newVotedBy = [...votedBy, identity.id];

        transaction.update(messageRef, {
          likes: newLikes,
          dislikes: newDislikes,
          votedBy: newVotedBy
        });
      });
    } catch (error) {
      console.error("Error processing vote:", error);
      toast({ variant: "destructive", title: "Vote Failed", description: "Your vote could not be recorded." });
    }
  };

  if (!identity) {
    return <IdentitySetup onIdentitySet={setIdentity} />;
  }
  
  const canEditOrDelete = (message: Message) => {
    return message.user.id === identity.id;
  }
  
  const ReplyPreview = ({ message }: { message: Message | null }) => {
    if (!message) return null;
    return (
        <div className="p-2 text-sm bg-muted/70 border-l-4 border-primary rounded-r-md mb-2 flex justify-between items-center">
            <div className="truncate">
                Replying to <span className="font-semibold" style={{ color: message.user.color }}>{message.user.name}</span>: 
                <span className="italic text-muted-foreground ml-2">"{message.text}"</span>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReplyingTo(null)}>
                <X className="h-4 w-4" />
            </Button>
        </div>
    );
  };

  return (
    <div className="flex flex-col h-[60vh]">
        <div ref={scrollAreaRef} className="flex-grow space-y-4 overflow-y-auto p-4 border rounded-lg bg-muted/50">
            {isLoading ? (
                <div className="flex justify-center items-center h-full">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            ) : (
                <AnimatePresence>
                    {messages.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                            <MessagesSquare className="h-10 w-10 mb-4" />
                            <p className="text-lg font-medium">Be the first to chat!</p>
                            <p>Send a message to start the conversation.</p>
                        </div>
                    ) : (
                        messages.map(msg => {
                            const hasVoted = msg.votedBy?.includes(identity.id);
                            return (
                                <motion.div 
                                    key={msg.id}
                                    layout
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, x: -10 }}
                                    className={cn(
                                        "flex items-end gap-2",
                                        msg.user.id === identity.id ? "justify-end" : "justify-start",
                                    )}
                                >
                                    {msg.user.id !== identity.id && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback style={{ backgroundColor: msg.user.color }}>
                                                {msg.user.name.charAt(0)}
                                            </AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div className="group flex flex-col max-w-[80%]">
                                    {msg.parentMessage && (
                                        <div className={cn("text-xs text-muted-foreground bg-black/10 dark:bg-white/10 px-2 py-1 rounded-t-md truncate flex items-center gap-1", msg.user.id === identity.id ? "ml-auto" : "")}>
                                            <CornerDownRight className="h-3 w-3 flex-shrink-0" />
                                            <span>Replying to <span className="font-semibold">{msg.parentMessage.user}</span></span>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-2" style={{ flexDirection: msg.user.id === identity.id ? 'row-reverse' : 'row' }}>
                                            <div className={cn("px-3 py-2 text-sm relative", msg.user.id === identity.id ? "bg-primary text-primary-foreground rounded-lg" : "bg-card rounded-lg", msg.parentMessage && "rounded-t-none")}>
                                                {editingMessage?.id === msg.id ? (
                                                    <div className="flex items-center gap-1">
                                                        <Input 
                                                            value={editText} 
                                                            onChange={(e) => setEditText(e.target.value)} 
                                                            className="h-8 bg-background/80 text-foreground"
                                                        />
                                                        <Button size="icon" variant="ghost" className="h-7 w-7 text-green-500" onClick={handleUpdateMessage}><Check className="h-4 w-4"/></Button>
                                                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setEditingMessage(null)}><X className="h-4 w-4"/></Button>
                                                    </div>
                                                ) : (
                                                    <p className="whitespace-pre-wrap">{msg.text}</p>
                                                )}
                                            </div>
                                            <div className="flex flex-col self-start opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReplyingTo(msg)}>
                                                    <MessageSquareReply className="h-4 w-4" />
                                                </Button>
                                                {canEditOrDelete(msg) && editingMessage?.id !== msg.id && (
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-6 w-6">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent>
                                                            <DropdownMenuItem onClick={() => { setEditingMessage(msg); setEditText(msg.text); }}>
                                                                <Pencil className="mr-2 h-4 w-4" /> Edit
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => handleDeleteMessage(msg.id)} className="text-destructive">
                                                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                )}
                                            </div>
                                    </div>
                                        <div className={cn("text-xs text-muted-foreground mt-1 px-1", msg.user.id === identity.id ? "text-right" : "text-left")}>
                                        <span style={{ color: msg.user.id === identity.id ? undefined : msg.user.color, fontWeight: '500' }}>
                                            {msg.user.id === identity.id ? "You" : msg.user.name}
                                        </span>
                                        {' · '}
                                        {msg.createdAt ? formatDistanceToNow(msg.createdAt, { addSuffix: true }) : 'just now'}
                                        </div>
                                        <div className={cn("flex items-center gap-2 mt-1", msg.user.id === identity.id ? 'justify-end' : 'justify-start')}>
                                        <Button size="xs" variant="ghost" className="h-6 px-1.5" disabled={hasVoted} onClick={() => handleVote(msg.id, 'like')}>
                                            <ThumbsUp className={cn("h-4 w-4", msg.likes > 0 ? 'text-green-500' : 'text-muted-foreground')} />
                                            <span className="text-xs ml-1">{msg.likes > 0 && msg.likes}</span>
                                        </Button>
                                        <Button size="xs" variant="ghost" className="h-6 px-1.5" disabled={hasVoted} onClick={() => handleVote(msg.id, 'dislike')}>
                                            <ThumbsDown className={cn("h-4 w-4", msg.dislikes > 0 ? 'text-red-500' : 'text-muted-foreground')} />
                                            <span className="text-xs ml-1">{msg.dislikes > 0 && msg.dislikes}</span>
                                        </Button>
                                        </div>
                                    </div>
                                    {msg.user.id === identity.id && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback style={{ backgroundColor: identity.color }}>
                                                {identity.name.charAt(0)}
                                            </AvatarFallback>
                                        </Avatar>
                                    )}
                                </motion.div>
                            )
                        })
                    )}
                </AnimatePresence>
            )}
        </div>
        <div className="pt-4">
            <AnimatePresence>
                {replyingTo && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                       <ReplyPreview message={replyingTo} />
                    </motion.div>
                )}
            </AnimatePresence>
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input 
                    value={newMessage} 
                    onChange={(e) => setNewMessage(e.target.value)} 
                    placeholder="Type a message..."
                    disabled={isSending}
                />
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" size="icon" type="button">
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
                <Button type="submit" disabled={isSending || !newMessage.trim()}>
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
            </form>
        </div>
    </div>
  );
};

export default CommunityChat;

    

    