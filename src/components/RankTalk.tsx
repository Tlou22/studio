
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
import { Loader2, Search, ArrowLeft, Send, Users, RefreshCw, MoreVertical, Pencil, Trash2, Smile, Image as ImageIcon, ThumbsUp, ThumbsDown, UserX, MessageSquareReply, X, Mic, AlertCircle } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
import { useSettings } from '@/context/SettingsContext';
import Image from 'next/image';
import VoiceNote from './VoiceNote';
import { Progress } from '@/components/ui/progress';
import { formatDistanceToNow } from 'date-fns';

interface Rank {
  id: string;
  name: string;
}

interface Message {
  id:string;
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
  poll?: {
    question: string;
    options: {
      text: string;
      voters: string[];
    }[];
  };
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

const PollItem = ({ msg, onVote, identity }: { msg: Message, onVote: (msgId: string, optionIndex: number) => void, identity: UserIdentity }) => {
    if (!msg.poll) return null;

    const totalVotes = msg.poll.options.reduce((acc, opt) => acc + opt.voters.length, 0);
    const hasVoted = msg.poll.options.some(opt => opt.voters.includes(identity.username));

    return (
        <div className="p-3 rounded-lg bg-card border space-y-3">
            <p className="font-semibold">{msg.poll.question}</p>
            <div className="space-y-2">
                {msg.poll.options.map((option, index) => {
                    const percentage = totalVotes > 0 ? (option.voters.length / totalVotes) * 100 : 0;
                    const isVotedFor = option.voters.includes(identity.username);

                    return (
                        <div key={index} className="space-y-1">
                            <Button
                                variant={isVotedFor ? 'secondary' : 'outline'}
                                className={cn("w-full justify-between h-auto py-2 px-3", hasVoted && !isVotedFor && "opacity-60")}
                                onClick={() => !hasVoted && onVote(msg.id, index)}
                                disabled={hasVoted}
                            >
                                <span>{option.text}</span>
                                {hasVoted && <span className="font-bold">{percentage.toFixed(0)}%</span>}
                            </Button>
                            {hasVoted && <Progress value={percentage} className="h-2" />}
                        </div>
                    );
                })}
            </div>
            <p className="text-xs text-muted-foreground">{totalVotes} vote(s)</p>
        </div>
    );
};


const MessageItem = ({ msg, identity, onVote, onEdit, onDelete, onReply, isThreaded }: { msg: Message, identity: UserIdentity, onVote: (msgId: string, authorUsername: string, voteType: 'like' | 'dislike') => void, onEdit: (msg: Message) => void, onDelete: (msgId: string) => void, onReply: (msg: Message) => void, isThreaded?: boolean }) => {
    const isAuthor = msg.username === identity.username;
    const canAction = isAuthor && (Date.now() - msg.timestamp.toDate().getTime()) < 2 * 60 * 1000;
    const hasVoted = msg.voters?.includes(identity.username);

    return (
        <motion.div
            layout="position"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("flex items-start gap-3", isThreaded && "pl-0")}
        >
            <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                style={{ backgroundColor: msg.avatarColor }}
            >
                {msg.username.charAt(0)}
            </div>
            <div className="flex-grow">
                <div className="flex items-center gap-2 text-sm">
                    <span className="font-bold" style={{ color: msg.avatarColor }}>@{msg.username}</span>
                    <span className="text-xs text-muted-foreground">{formatDistanceToNow(msg.timestamp.toDate(), { addSuffix: true })}</span>
                </div>
                <div className="prose prose-sm dark:prose-invert max-w-none break-words">
                    {msg.text && <p>{msg.text}</p>}
                    {msg.imageUrl && <Image src={msg.imageUrl} alt="User upload" width={200} height={200} className="rounded-lg mt-2 max-w-xs" />}
                    {msg.audioUrl && <VoiceNote audioUrl={msg.audioUrl} waveformColor={msg.avatarColor} />}
                </div>
                 <div className="flex items-center gap-1 text-muted-foreground mt-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => !hasVoted && onVote(msg.id, msg.username, 'like')} disabled={hasVoted}><ThumbsUp className="h-4 w-4" /> <span className="text-xs ml-1">{msg.likes || 0}</span></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => !hasVoted && onVote(msg.id, msg.username, 'dislike')} disabled={hasVoted}><ThumbsDown className="h-4 w-4" /> <span className="text-xs ml-1">{msg.dislikes || 0}</span></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onReply(msg)}><MessageSquareReply className="h-4 w-4" /></Button>
                    {canAction && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-7 w-7"><MoreVertical className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                { !msg.imageUrl && !msg.audioUrl && <DropdownMenuItem onClick={() => onEdit(msg)}><Pencil className="mr-2 h-4 w-4"/>Edit</DropdownMenuItem> }
                                <DropdownMenuItem onClick={() => onDelete(msg.id)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4"/>Delete</DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </div>
        </motion.div>
    )
}

const ChatRoom = ({ rank, onBack, identity, micPermissionStatus }: { rank: Rank; onBack: () => void; identity: UserIdentity, micPermissionStatus: 'granted' | 'denied' | 'idle' }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [editingMessage, setEditingMessage] = useState<{ id: string, text: string } | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [banStatus, setBanStatus] = useState<UserBanStatus>({ isBanned: false, message: null });
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);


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
    // Sort replies by timestamp
    for (const [key, value] of repliesMap.entries()) {
        value.sort((a, b) => a.timestamp.toMillis() - b.timestamp.toMillis());
        repliesMap.set(key, value);
    }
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
        if (!db) return;
        try {
          const userSnap = await getDocs(query(collection(db, 'rankTalkUsers'), where('__name__', '==', identity.username)));
          if (!userSnap.empty) {
              const userData = userSnap.docs[0].data();
              const banUntil = userData.banUntil?.toDate();
              if (userData.banLevel === 3) {
                   setBanStatus({ isBanned: true, message: "You are permanently banned from commenting." });
              } else if (banUntil && banUntil > new Date()) {
                  const timeRemaining = formatDistanceToNow(banUntil, { addSuffix: true });
                  setBanStatus({ isBanned: true, message: `You are banned ${timeRemaining}.` });
              } else {
                  setBanStatus({ isBanned: false, message: null });
              }
          }
        } catch (e) {
          console.error("Error checking ban status:", e);
        }
    };

    checkBanStatus();
    const interval = setInterval(checkBanStatus, 60000); // Re-check ban status every minute

    return () => {
        unsubscribe();
        clearInterval(interval);
    };
  }, [rank.id, identity.username]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!newMessage.trim() && !showPollCreator) || !db || banStatus.isBanned) return;

    if (editingMessage) {
        const messageRef = doc(db, "rankTalk", rank.id, "messages", editingMessage.id);
        await updateDoc(messageRef, { text: newMessage });
        setEditingMessage(null);
    } else {
        const messagesRef = collection(db, "rankTalk", rank.id, "messages");
        
        let pollData = null;
        if(showPollCreator) {
            if (!pollQuestion.trim() || pollOptions.some(opt => !opt.trim())) {
                toast({ variant: 'destructive', title: 'Poll is incomplete', description: 'Please provide a question and fill all options.' });
                return;
            }
            pollData = {
                question: pollQuestion,
                options: pollOptions.map(opt => ({ text: opt, voters: [] }))
            }
        }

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
          poll: pollData
        });

        if (replyingTo && !pollData) { // don't increment reply count for poll replies
            const parentRef = doc(db, "rankTalk", rank.id, "messages", replyingTo.id);
            await updateDoc(parentRef, { replyCount: increment(1) });
        }
    }
    setNewMessage("");
    setReplyingTo(null);
    setShowPollCreator(false);
    setPollQuestion("");
    setPollOptions(["",""]);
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
                const userRef = doc(db, 'rankTalkUsers', authorUsername);
                const userSnap = await transaction.get(userRef);

                const userData = userSnap.data() || { totalDislikes: 0, banLevel: 0, banUntil: null };
                const newTotalDislikes = userData.totalDislikes + 1;
                
                let banLevel = userData.banLevel;
                let banUntil = userData.banUntil;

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
                
                transaction.set(userRef, { totalDislikes: newTotalDislikes, banLevel, banUntil }, { merge: true });
            }
        });
    } catch (error) {
        console.error("Error processing vote:", error);
        toast({ variant: 'destructive', title: 'Vote Error', description: 'Could not process your vote.' });
    }
  };

  const handlePollVote = async (messageId: string, optionIndex: number) => {
    if (!db) return;
    const messageRef = doc(db, 'rankTalk', rank.id, 'messages', messageId);

    try {
        await runTransaction(db, async (transaction) => {
            const messageSnap = await transaction.get(messageRef);
            if (!messageSnap.exists() || !messageSnap.data().poll) throw "Poll not found.";

            const pollData = messageSnap.data().poll;
            const hasVoted = pollData.options.some((opt: any) => opt.voters.includes(identity.username));

            if(hasVoted) {
                toast({ title: "Already Voted", description: "You have already voted in this poll." });
                return;
            }

            pollData.options[optionIndex].voters.push(identity.username);
            transaction.update(messageRef, { poll: pollData });
        });
    } catch (e) {
        console.error("Error voting on poll", e);
        toast({ variant: 'destructive', title: "Vote Error", description: "Could not record your vote." });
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
       {micPermissionStatus === 'denied' && (
            <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Microphone Access Denied</AlertTitle>
                <AlertDescription>
                    To send voice notes, please enable microphone permissions in your browser settings.
                </AlertDescription>
            </Alert>
        )}
      <ScrollArea className="flex-grow p-4 border rounded-lg" ref={scrollAreaRef}>
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center items-center h-full"><Loader2 className="w-8 h-8 animate-spin"/></div>
          ) : messages.length === 0 ? (
             <div className="text-center text-muted-foreground p-8">Be the first to say something!</div>
          ) : (
            parentMessages.map((msg) => (
                <div key={msg.id}>
                    {msg.poll ? (
                        <PollItem msg={msg} onVote={handlePollVote} identity={identity} />
                    ) : (
                        <MessageItem 
                            msg={msg} 
                            identity={identity} 
                            onVote={handleVote}
                            onEdit={startEdit}
                            onDelete={handleDelete}
                            onReply={startReply}
                        />
                    )}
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
        {showPollCreator && (
             <div className="p-4 border rounded-lg space-y-3 bg-muted/50">
                <Input placeholder="Poll Question..." value={pollQuestion} onChange={e => setPollQuestion(e.target.value)} />
                {pollOptions.map((opt, i) => (
                    <div key={i} className="flex gap-2">
                         <Input placeholder={`Option ${i+1}`} value={opt} onChange={e => {
                             const newOpts = [...pollOptions];
                             newOpts[i] = e.target.value;
                             setPollOptions(newOpts);
                         }} />
                         {i > 1 && <Button variant="ghost" size="icon" onClick={() => setPollOptions(pollOptions.filter((_, idx) => idx !== i))}><X/></Button>}
                    </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setPollOptions([...pollOptions, ""])}>Add Option</Button>
                <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setShowPollCreator(false)}>Cancel</Button>
                    <Button onClick={() => handleSendMessage()}>Post Poll</Button>
                </div>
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
                    disabled={banStatus.isBanned || showPollCreator}
                />
                <Popover>
                    <PopoverTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" disabled={banStatus.isBanned}><Smile /></Button>
                    </PopoverTrigger>
                    <PopoverContent className="p-0 border-none">
                        <EmojiPicker theme={theme === 'dark' ? EmojiTheme.DARK : EmojiTheme.LIGHT} onEmojiClick={(emojiObject) => setNewMessage(m => m + emojiObject.emoji)} />
                    </PopoverContent>
                </Popover>
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button type="button" variant="ghost" size="icon" disabled={isUploading || banStatus.isBanned || showPollCreator}><ImageIcon/></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => fileInputRef.current?.click()}><ImageIcon className="mr-2"/>Upload Image</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setShowPollCreator(true)}><Users className="mr-2"/>Create Poll</DropdownMenuItem>
                         <DropdownMenuItem onClick={() => setShowVoiceRecorder(true)} disabled={micPermissionStatus === 'denied'}><Mic className="mr-2"/>Record Voice</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
                <input type="file" ref={fileInputRef} onChange={(e) => e.target.files && handleFileUpload(e.target.files[0], 'image')} className="hidden" accept="image/*" />

                <Button type="submit" disabled={banStatus.isBanned || (!newMessage.trim() && !editingMessage)}>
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
  const [micPermissionStatus, setMicPermissionStatus] = useState<'idle' | 'granted' | 'denied'>('idle');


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
    
    // Prompt for microphone access as soon as the feature is opened.
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        setMicPermissionStatus('granted');
        // We only requested permission, we don't need the stream now, so stop it.
        stream.getTracks().forEach(track => track.stop());
      })
      .catch(err => {
        console.warn("Microphone permission was not granted:", err.message);
        setMicPermissionStatus('denied');
      });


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
      return <ChatRoom rank={selectedRank} onBack={() => setSelectedRank(null)} identity={identity} micPermissionStatus={micPermissionStatus} />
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
