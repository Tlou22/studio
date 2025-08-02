
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { db } from '@/lib/firebase';
import {
    collection, query, onSnapshot, where, orderBy, addDoc, serverTimestamp,
    limit, getDocs, doc, updateDoc, deleteDoc, Timestamp, runTransaction, increment
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Loader2, Search, ArrowLeft, Send, Users, RefreshCw, MoreVertical, Pencil, Trash2, Smile, Image as ImageIcon, ThumbsUp, ThumbsDown, UserX, MessageSquareReply, X, Mic } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { useSettings } from '@/context/SettingsContext';
import Image from 'next/image';
import { formatDistanceToNow } from 'date-fns';
import VoiceNote from './VoiceNote';

interface Message {
  id: string;
  text: string;
  username: string;
  avatarColor: string;
  timestamp: Timestamp;
  imageUrl?: string;
  audioUrl?: string;
  likes?: number;
  dislikes?: number;
  voters?: string[];
  parentId?: string | null;
  replyCount?: number;
}

interface UserIdentity {
  username: string;
  avatarColor: string;
}

interface UserBanStatus {
    isBanned: boolean;
    message: string | null;
}

const animalNames = ["Springbok", "Meerkat", "Hadeda", "Gecko", "Kudu", "Zebra", "Lion", "Elephant", "Leopard", "Rhino", "Buffalo"];
const adjectives = ["Clever", "Friendly", "Quick", "Happy", "Brave", "Witty", "Sunny", "Lucky", "Eager", "Calm"];
const avatarColors = ["#3b82f6", "#22c55e", "#f97316", "#a855f7", "#ec4899", "#f43f5e", "#eab308", "#14b8a6"];

const generateRandomIdentity = (): UserIdentity => {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animalNames[Math.floor(Math.random() * animalNames.length)];
  return {
    username: `${adj} ${animal}`,
    avatarColor: avatarColors[Math.floor(Math.random() * avatarColors.length)],
  };
};

const MessageItem = ({ 
    msg, 
    identity, 
    onVote, 
    onEdit, 
    onDelete, 
    onReply,
    isThreaded = false
}: { 
    msg: Message, 
    identity: UserIdentity,
    onVote: (messageId: string, authorUsername: string, voteType: 'like' | 'dislike') => void,
    onEdit: (message: Message) => void,
    onDelete: (messageId: string) => void,
    onReply: (message: Message) => void,
    isThreaded?: boolean
}) => {
    const isActionAllowed = (timestamp: Timestamp) => {
      if (!timestamp) return false;
      const now = Date.now();
      const messageTime = timestamp.toDate().getTime();
      return (now - messageTime) < 2 * 60 * 1000; // 2 minutes
  };

  const isEditable = isActionAllowed(msg.timestamp) && !msg.imageUrl && !msg.audioUrl;

  return (
    <div key={msg.id} className="flex items-start gap-3 group">
        <div 
            className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold text-lg"
            style={{ backgroundColor: msg.avatarColor }}
        >
            {msg.username.charAt(0)}
        </div>
        <div className="flex-grow">
            <div className="flex items-center gap-2">
            <span className="font-semibold" style={{ color: msg.avatarColor }}>{msg.username}</span>
            <span className="text-xs text-muted-foreground">
                {msg.timestamp?.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
            </div>
            {msg.text && <p className="text-sm break-words whitespace-pre-wrap">{msg.text}</p>}
            {msg.imageUrl && (
                <a href={msg.imageUrl} target="_blank" rel="noopener noreferrer" className="mt-2 block">
                <Image src={msg.imageUrl} alt="Uploaded by user" width={200} height={200} className="rounded-lg object-cover max-w-xs" />
                </a>
            )}
            {msg.audioUrl && (
                <div className="mt-2">
                    <VoiceNote audioUrl={msg.audioUrl} waveformColor={msg.avatarColor} />
                </div>
            )}
            <div className="flex items-center gap-2 mt-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onVote(msg.id, msg.username, 'like')}>
                    <ThumbsUp className="h-4 w-4 text-gray-500"/>
                </Button>
                <span className="text-xs font-mono">{msg.likes || 0}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onVote(msg.id, msg.username, 'dislike')}>
                    <ThumbsDown className="h-4 w-4 text-gray-500"/>
                </Button>
                <span className="text-xs font-mono">{msg.dislikes || 0}</span>
                {!isThreaded && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onReply(msg)}>
                    <MessageSquareReply className="h-4 w-4 text-gray-500"/>
                  </Button>
                )}
            </div>
        </div>
        {msg.username === identity.username && isActionAllowed(msg.timestamp) && (
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"><MoreVertical /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                <DropdownMenuItem onClick={() => onEdit(msg)} disabled={!isEditable}>
                    <Pencil className="mr-2"/>Edit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete(msg.id)} className="text-destructive"><Trash2 className="mr-2"/>Delete</DropdownMenuItem>
            </DropdownMenuContent>
            </DropdownMenu>
        )}
    </div>
  )
}

const ChatRoom = ({ rank, onBack, identity }: { rank: Rank; onBack: () => void; identity: UserIdentity }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [editingMessage, setEditingMessage] = useState<{ id: string, text: string } | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [banStatus, setBanStatus] = useState<UserBanStatus>({ isBanned: false, message: null });
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const { toast } = useToast();
  const { theme } = useSettings();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { parentMessages, repliesMap } = useMemo(() => {
    const parentMessages = messages.filter(m => !m.parentId);
    const repliesMap = new Map<string, Message[]>();
    messages.filter(m => m.parentId).forEach(reply => {
      const parentReplies = repliesMap.get(reply.parentId!) || [];
      parentReplies.push(reply);
      repliesMap.set(reply.parentId!, parentReplies);
    });
    return { parentMessages, repliesMap };
  }, [messages]);


  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  };

  useEffect(() => {
    if (!db) return;
    const messagesRef = collection(db, "rankTalk", rank.id, "messages");
    const q = query(messagesRef, orderBy("timestamp", "desc"), limit(100)); // Fetch more to get replies

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)).reverse();
      setMessages(msgs);
      setIsLoading(false);
      setTimeout(scrollToBottom, 100);
    }, (error) => {
      console.error("Error fetching messages:", error);
      setIsLoading(false);
    });

    const checkBanStatus = async () => {
        const userRef = doc(db, 'rankTalkUsers', identity.username);
        const userSnap = await getDocs(query(collection(db, 'rankTalkUsers'), where('__name__', '==', identity.username)));
        if (!userSnap.empty) {
            const userData = userSnap.docs[0].data();
            const banUntil = userData.banUntil?.toDate();
            if (banUntil && banUntil > new Date()) {
                const timeRemaining = formatDistanceToNow(banUntil);
                setBanStatus({ isBanned: true, message: `You are banned for ${timeRemaining}.` });
            } else if (userData.banLevel === 3) {
                 setBanStatus({ isBanned: true, message: "You are permanently banned from commenting." });
            } else {
                setBanStatus({ isBanned: false, message: null });
            }
        }
    };

    checkBanStatus();
    const interval = setInterval(checkBanStatus, 60000); // Re-check ban status every minute

    return () => {
        unsubscribe();
        clearInterval(interval);
    };
  }, [rank.id, identity.username]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === "" || !db || banStatus.isBanned) return;

    if (editingMessage) {
        const messageRef = doc(db, "rankTalk", rank.id, "messages", editingMessage.id);
        await updateDoc(messageRef, { text: newMessage });
        setEditingMessage(null);
    } else {
        const messagesRef = collection(db, "rankTalk", rank.id, "messages");
        await addDoc(messagesRef, {
          text: newMessage,
          username: identity.username,
          avatarColor: identity.avatarColor,
          timestamp: serverTimestamp(),
          likes: 0,
          dislikes: 0,
          voters: [],
          parentId: replyingTo?.id || null,
          replyCount: 0,
        });

        if (replyingTo) {
            const parentRef = doc(db, "rankTalk", rank.id, "messages", replyingTo.id);
            await updateDoc(parentRef, { replyCount: increment(1) });
        }
    }
    setNewMessage("");
    setReplyingTo(null);
  };

  const handleFileUpload = async (file: File, type: 'image' | 'audio') => {
    if (!db || banStatus.isBanned) return;

    const sizeLimit = 5 * 1024 * 1024; // 5MB
    if (file.size > sizeLimit) {
      toast({ variant: 'destructive', title: 'File too large', description: `Please upload a file smaller than 5MB.` });
      return;
    }

    setIsUploading(true);
    try {
      const storage = getStorage();
      const storagePath = type === 'image' ? 'rankTalkImages' : 'rankTalkAudio';
      const storageRef = ref(storage, `${storagePath}/${rank.id}_${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);

      const messagesRef = collection(db, "rankTalk", rank.id, "messages");
      const messageData: any = {
        text: '',
        username: identity.username,
        avatarColor: identity.avatarColor,
        timestamp: serverTimestamp(),
        likes: 0,
        dislikes: 0,
        voters: [],
        parentId: replyingTo?.id || null,
        replyCount: 0,
      };

      if (type === 'image') messageData.imageUrl = downloadURL;
      if (type === 'audio') messageData.audioUrl = downloadURL;
      
      await addDoc(messagesRef, messageData);

      if (replyingTo) {
          const parentRef = doc(db, "rankTalk", rank.id, "messages", replyingTo.id);
          await updateDoc(parentRef, { replyCount: increment(1) });
      }

    } catch (error) {
        console.error(`Error uploading ${type}:`, error);
        toast({ variant: 'destructive', title: 'Upload Failed', description: `Could not upload the ${type}. Please try again.` });
    } finally {
        setIsUploading(false);
        setReplyingTo(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        setShowVoiceRecorder(false);
    }
  };

  const handleVote = async (messageId: string, authorUsername: string, voteType: 'like' | 'dislike') => {
    if (!db) return;
    const messageRef = doc(db, 'rankTalk', rank.id, 'messages', messageId);
    const userRef = doc(db, 'rankTalkUsers', authorUsername);

    try {
        await runTransaction(db, async (transaction) => {
            const messageSnap = await transaction.get(messageRef);
            if (!messageSnap.exists()) throw new Error("Message not found");

            const messageData = messageSnap.data();
            const voters = messageData.voters || [];
            if (voters.includes(identity.username)) {
                toast({ title: "Already Voted", description: "You can only vote once per message." });
                return; // Stop transaction
            }

            // Update message
            const updatePayload: any = {
                voters: [...voters, identity.username],
            };
            if (voteType === 'like') {
                updatePayload.likes = increment(1);
            } else {
                updatePayload.dislikes = increment(1);
            }
            transaction.update(messageRef, updatePayload);

            // If it's a dislike, update the user's total dislikes
            if (voteType === 'dislike') {
                const userSnap = await transaction.get(userRef);
                if (userSnap.exists()) {
                    const userData = userSnap.data();
                    const newTotalDislikes = (userData.totalDislikes || 0) + 1;
                    
                    let banLevel = userData.banLevel || 0;
                    let banUntil = userData.banUntil || null;

                    if (newTotalDislikes >= 63) {
                        banLevel = 3; // Permanent ban
                        banUntil = null;
                    } else if (newTotalDislikes >= 60) {
                        banLevel = 2; // 1 month ban
                        banUntil = Timestamp.fromMillis(Date.now() + 30 * 24 * 60 * 60 * 1000);
                    } else if (newTotalDislikes >= 30) {
                        banLevel = 1; // 1 week ban
                        banUntil = Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000);
                    }
                    
                    transaction.update(userRef, { totalDislikes: newTotalDislikes, banLevel, banUntil });
                } else {
                    transaction.set(userRef, { totalDislikes: 1, banLevel: 0, banUntil: null });
                }
            }
        });
    } catch (error) {
        console.error("Error processing vote:", error);
        toast({ variant: 'destructive', title: 'Vote Error', description: 'Could not process your vote.' });
    }
  };


  const startEdit = (message: Message) => {
      setReplyingTo(null);
      setEditingMessage({ id: message.id, text: message.text });
      setNewMessage(message.text);
      setShowVoiceRecorder(false);
  };

  const startReply = (message: Message) => {
      setEditingMessage(null);
      setReplyingTo(message);
      setShowVoiceRecorder(false);
  }
  
  const handleDelete = async (messageId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "rankTalk", rank.id, "messages", messageId));
  };
  
  const toggleThread = (messageId: string) => {
      setExpandedThreads(prev => ({ ...prev, [messageId]: !prev[messageId] }));
  };

  return (
    <div className="h-[70vh] flex flex-col">
      <div className="flex items-center gap-4 mb-4">
        <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft /></Button>
        <h3 className="text-xl font-bold">{rank.name}</h3>
      </div>
      <ScrollArea className="flex-grow p-4 border rounded-lg" ref={scrollAreaRef}>
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-full"><Loader2 className="w-8 h-8 animate-spin"/></div>
          ) : messages.length === 0 ? (
             <div className="text-center text-muted-foreground p-8">Be the first to say something!</div>
          ) : (
            parentMessages.map((msg) => (
                <div key={msg.id}>
                    <MessageItem 
                        msg={msg} 
                        identity={identity} 
                        onVote={handleVote}
                        onEdit={startEdit}
                        onDelete={handleDelete}
                        onReply={startReply}
                    />
                    {(repliesMap.get(msg.id) || msg.replyCount || 0) > 0 && (
                        <div className="ml-8 pl-4 border-l-2">
                            <Button variant="link" size="sm" onClick={() => toggleThread(msg.id)} className="text-primary p-0 h-auto">
                                {expandedThreads[msg.id] ? 'Hide' : `View ${msg.replyCount || repliesMap.get(msg.id)?.length || 0} replies`}
                            </Button>
                        </div>
                    )}
                    {expandedThreads[msg.id] && repliesMap.has(msg.id) && (
                         <div className="ml-8 mt-2 space-y-3 pl-4 border-l-2">
                            {repliesMap.get(msg.id)?.map(reply => (
                                <MessageItem 
                                    key={reply.id}
                                    msg={reply}
                                    identity={identity}
                                    onVote={handleVote}
                                    onEdit={startEdit}
                                    onDelete={handleDelete}
                                    onReply={startReply}
                                    isThreaded
                                />
                            ))}
                        </div>
                    )}
                </div>
            ))
          )}
        </div>
      </ScrollArea>
       {banStatus.isBanned && (
            <Alert variant="destructive" className="mt-4">
                <UserX className="h-4 w-4" />
                <AlertTitle>You are Banned</AlertTitle>
                <AlertDescription>{banStatus.message}</AlertDescription>
            </Alert>
        )}
      <div className="mt-4 space-y-2">
        {replyingTo && !editingMessage && (
            <div className="text-sm p-2 bg-muted rounded-md flex justify-between items-center">
                <span>Replying to <span className="font-semibold" style={{ color: replyingTo.avatarColor }}>@{replyingTo.username}</span></span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setReplyingTo(null)}><X className="h-4 w-4"/></Button>
            </div>
        )}
         {editingMessage && (
            <div className="text-sm p-2 bg-muted rounded-md flex justify-between items-center">
                <span>Editing message...</span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditingMessage(null); setNewMessage(""); }}><X className="h-4 w-4"/></Button>
            </div>
        )}
        {showVoiceRecorder ? (
            <VoiceNote 
                isRecording
                onSend={(blob) => handleFileUpload(blob, 'audio')}
                onCancel={() => setShowVoiceRecorder(false)}
                waveformColor={identity.avatarColor}
            />
        ) : (
            <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={banStatus.isBanned ? "You cannot send messages while banned." : "Type your message..."}
                    autoComplete="off"
                    disabled={banStatus.isBanned}
                />
                <Popover>
                    <PopoverTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" disabled={banStatus.isBanned}><Smile /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="p-0 border-none">
                        <EmojiPicker theme={theme === 'dark' ? EmojiTheme.DARK : EmojiTheme.LIGHT} onEmojiClick={(emojiObject) => setNewMessage(m => m + emojiObject.emoji)} />
                    </PopoverContent>
                </Popover>
                <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()} disabled={isUploading || banStatus.isBanned}>
                    {isUploading ? <Loader2 className="animate-spin" /> : <ImageIcon />}
                </Button>
                <input type="file" ref={fileInputRef} onChange={(e) => e.target.files && handleFileUpload(e.target.files[0], 'image')} className="hidden" accept="image/*" />

                <Button type="button" variant="ghost" size="icon" onClick={() => setShowVoiceRecorder(true)} disabled={isUploading || banStatus.isBanned}><Mic /></Button>

                <Button type="submit" disabled={banStatus.isBanned || !newMessage.trim() || editingMessage}>
                    {editingMessage ? 'Save' : <Send className="h-4 w-4"/>}
                </Button>
            </form>
        )}
      </div>
    </div>
  );
};

const IdentitySetup = ({ onSetupComplete }: { onSetupComplete: (identity: UserIdentity) => void }) => {
  const [identity, setIdentity] = useState(generateRandomIdentity());

  const handleSave = () => {
    if (identity.username.trim().length < 3) return;
    try {
        localStorage.setItem('rankTalkIdentity', JSON.stringify(identity));
        onSetupComplete(identity);
    } catch (e) { console.error("Could not save identity to localStorage", e); }
  };

  return (
    <Dialog open={true}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()} hideCloseButton>
        <DialogHeader>
          <DialogTitle>Welcome to Rank Talk!</DialogTitle>
          <DialogDescription>
            Create a temporary identity to chat with other commuters. This is only stored on your device.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-3xl"
              style={{ backgroundColor: identity.avatarColor }}
            >
              {identity.username.charAt(0)}
            </div>
            <div className="flex-grow space-y-2">
              <Input 
                value={identity.username}
                onChange={(e) => setIdentity(i => ({...i, username: e.target.value}))}
                placeholder="Choose a username"
              />
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setIdentity(generateRandomIdentity())}
              >
                <RefreshCw className="mr-2 h-4 w-4"/>Get random name
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            {avatarColors.map(color => (
              <button 
                key={color} 
                className={cn("w-8 h-8 rounded-full", identity.avatarColor === color && "ring-2 ring-offset-2 ring-primary ring-offset-background")} 
                style={{ backgroundColor: color }} 
                onClick={() => setIdentity(i => ({...i, avatarColor: color}))}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end">
            <Button onClick={handleSave}>Join the Conversation</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};


const RankTalk = () => {
  const [identity, setIdentity] = useState<UserIdentity | null>(null);
  const [ranks, setRanks] = useState<Rank[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRank, setSelectedRank] = useState<Rank | null>(null);

  useEffect(() => {
    try {
        const storedIdentity = localStorage.getItem('rankTalkIdentity');
        if (storedIdentity) {
            setIdentity(JSON.parse(storedIdentity));
        }
    } catch(e) { console.error(e) }

    if (!db) {
      setError("This feature is unavailable. Please configure Firebase.");
      setIsLoading(false);
      return;
    }

    const q = query(collection(db, "communityFares"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const rankMap = new Map<string, Rank>();
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        const rankName = (data.notes || data.from || 'Unknown Rank').trim();
        if (rankName !== 'Unknown Rank' && !rankMap.has(rankName.toLowerCase())) {
            rankMap.set(rankName.toLowerCase(), { id: rankName.toLowerCase().replace(/\s+/g, '-'), name: rankName });
        }
      });
      setRanks(Array.from(rankMap.values()).sort((a,b) => a.name.localeCompare(b.name)));
      setIsLoading(false);
    }, (err) => {
      console.error(err);
      setError("Could not load taxi ranks. The database may be configured to require sign-in to view this content.");
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredRanks = useMemo(() => {
    return ranks.filter(rank => rank.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [ranks, searchTerm]);
  
  if (!identity) {
      return <IdentitySetup onSetupComplete={setIdentity} />
  }

  if (selectedRank) {
      return <ChatRoom rank={selectedRank} onBack={() => setSelectedRank(null)} identity={identity} />
  }

  return (
    <div className="space-y-4">
      {isLoading ? (
        <div className="flex justify-center items-center h-48"><Loader2 className="w-8 h-8 animate-spin"/></div>
      ) : error ? (
        <Alert variant="destructive"><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>
      ) : (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search for a taxi rank..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <ScrollArea className="h-[60vh]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-1">
              <AnimatePresence>
              {filteredRanks.map(rank => (
                <motion.div
                  key={rank.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <button onClick={() => setSelectedRank(rank)} className="w-full text-left p-4 rounded-lg border bg-card hover:bg-accent hover:text-accent-foreground transition-colors flex items-center justify-between">
                    <span className="font-semibold">{rank.name}</span>
                    <Users className="w-5 h-5 text-muted-foreground"/>
                  </button>
                </motion.div>
              ))}
              </AnimatePresence>
            </div>
            {filteredRanks.length === 0 && (
                <div className="text-center p-8 text-muted-foreground">No ranks found matching your search.</div>
            )}
          </ScrollArea>
        </>
      )}
    </div>
  );
};

export default RankTalk;
