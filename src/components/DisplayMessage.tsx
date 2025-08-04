<<<<<<< HEAD

"use client";

import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MessageSquare, Edit, Trash2, X, PlusCircle, Check, Thumbtack,
  ThumbsUp, Hand, Car, Clock, Star, MapPin, AlertTriangle, Coffee, Info, MessageCircle as MessageCircleIcon
} from "lucide-react";
import * as idb from '@/lib/idb';
<<<<<<< HEAD
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import EmojiPicker, { Emoji, EmojiStyle } from 'emoji-picker-react';
=======

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { AnimatePresence, motion } from 'framer-motion';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import EmojiPicker, { Theme as EmojiTheme } from 'emoji-picker-react';
>>>>>>> a0b875b (ReferenceError: AlertDialogTrigger is not defined)
import { useSettings } from '@/context/SettingsContext';

const commonPhrases = [
    { text: "I'd like to get off here, please.", icon: Car },
    { text: "After the robot, please.", icon: AlertTriangle },
    { text: "Short left, thanks.", icon: Hand },
    { text: "Short right, thanks.", icon: Hand },
    { text: "How much is it to the next stop?", icon: MessageCircleIcon },
    { text: "Thank you, driver!", icon: ThumbsUp },
];

const commonEmojis = [
    { emoji: "👋", name: "Waving Hand" },
    { emoji: "👍", name: "Thumbs Up" },
    { emoji: "😊", name: "Smiling Face" },
    { emoji: "🙏", name: "Folded Hands" },
    { emoji: "✔️", name: "Check Mark" },
    { emoji: "❌", name: "Cross Mark" },
    { emoji: "📍", name: "Round Pushpin" },
    { emoji: "➡️", name: "Right Arrow" },
    { emoji: "⬅️", name: "Left Arrow" },
    { emoji: "🛑", name: "Stop Sign" },
];


const DisplayMessage = () => {
    const searchParams = useSearchParams();
    const initialText = searchParams.get('text');

    const [message, setMessage] = useState('');
    const [fullScreenText, setFullScreenText] = useState<string | null>(initialText);

    const [userPhrases, setUserPhrases] = useState<idb.DisplayPhrase[]>([]);
    const [isPhrasesModalOpen, setIsPhrasesModalOpen] = useState(false);
    const [editingPhrase, setEditingPhrase] = useState<idb.DisplayPhrase | null>(null);
    const [editText, setEditText] = useState('');
    
    const { toast } = useToast();
    const { theme } = useSettings();

    useEffect(() => {
        const loadPhrases = async () => {
            try {
                const phrases = await idb.getAllDisplayPhrases();
                setUserPhrases(phrases);
            } catch (error) {
                console.error("Error loading display phrases from IDB:", error);
                toast({ variant: 'destructive', title: "Storage Error", description: "Could not load saved phrases." });
            }
        };
        loadPhrases();
    }, [toast]);
    
    const showFullScreen = (text: string) => {
        if (text.trim()) {
            setFullScreenText(text.trim());
        }
    };
    
    const handleSavePhrase = async () => {
        const textToSave = editText.trim();
        if (!textToSave) {
            toast({ variant: 'destructive', title: 'Cannot save empty phrase' });
            return;
        }

        try {
            let phraseToSave: idb.DisplayPhrase;
            if (editingPhrase) {
                phraseToSave = { ...editingPhrase, text: textToSave };
            } else {
                phraseToSave = { id: Date.now().toString(), text: textToSave };
            }
            await idb.saveDisplayPhrase(phraseToSave);
            setUserPhrases(await idb.getAllDisplayPhrases());
            setEditingPhrase(null);
            setEditText('');
            toast({ variant: 'success', title: `Phrase "${textToSave}" saved!` });
        } catch (error) {
            console.error("Error saving phrase:", error);
            toast({ variant: 'destructive', title: "Storage Error", description: "Could not save the phrase." });
        }
    };

    const handleDeletePhrase = async (id: string) => {
        try {
            await idb.deleteDisplayPhrase(id);
            setUserPhrases(userPhrases.filter(p => p.id !== id));
            toast({ title: "Phrase deleted." });
        } catch (error) {
            console.error("Error deleting phrase:", error);
            toast({ variant: 'destructive', title: "Storage Error", description: "Could not delete the phrase." });
        }
    };

    const handlePinPhrase = async (phrase: idb.DisplayPhrase) => {
        try {
            const updatedPhrase = { ...phrase, pinned: !phrase.pinned };
            await idb.saveDisplayPhrase(updatedPhrase);
            setUserPhrases(await idb.getAllDisplayPhrases());
            toast({ title: `Phrase ${updatedPhrase.pinned ? 'pinned' : 'unpinned'}.` });
        } catch (error) {
            console.error("Error pinning phrase:", error);
            toast({ variant: 'destructive', title: "Storage Error", description: "Could not update the phrase." });
        }
    };

    const sortedUserPhrases = useMemo(() => {
        return [...userPhrases].sort((a, b) => {
            if (a.pinned && !b.pinned) return -1;
            if (!a.pinned && b.pinned) return 1;
            return 0; // Keep original order for same-pinned status
        });
    }, [userPhrases]);


    return (
        <div className="space-y-6">
             {/* Quick Message Input */}
            <div className="flex flex-col sm:flex-row gap-2">
                <Input
                    type="text"
                    placeholder="Type a quick message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="flex-grow text-base"
                />
                <Button onClick={() => showFullScreen(message)} disabled={!message.trim()} className="bg-accent-green hover:bg-accent-green/90">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Display Quick Message
                </Button>
            </div>
            
            {/* Common Phrases & Emojis */}
            <Tabs defaultValue="phrases" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="phrases">Common Phrases</TabsTrigger>
                <TabsTrigger value="emojis">Common Emojis</TabsTrigger>
                <TabsTrigger value="custom" onClick={() => setIsPhrasesModalOpen(true)}>My Phrases</TabsTrigger>
              </TabsList>
              
              <TabsContent value="phrases">
                <ScrollArea className="h-64">
                    <div className="p-1 space-y-2">
                        {commonPhrases.map((phrase, idx) => (
                            <button key={idx} onClick={() => showFullScreen(phrase.text)} className="w-full text-left p-3 rounded-lg border bg-card hover:bg-accent hover:text-accent-foreground transition-colors flex items-center gap-3">
                                <phrase.icon className="h-5 w-5 text-primary"/>
                                <span>{phrase.text}</span>
                            </button>
                        ))}
                    </div>
                </ScrollArea>
              </TabsContent>
              
              <TabsContent value="emojis">
                 <ScrollArea className="h-64">
                    <div className="p-1 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                        {commonEmojis.map((emoji, idx) => (
                            <button key={idx} onClick={() => showFullScreen(emoji.emoji)} className="w-full aspect-square text-4xl rounded-lg border bg-card hover:bg-accent hover:text-accent-foreground transition-colors flex items-center justify-center">
                                <Emoji unified={emoji.emoji} emojiStyle={EmojiStyle.NATIVE} size={48} />
                            </button>
                        ))}
                    </div>
                 </ScrollArea>
              </TabsContent>
            </Tabs>
            
            {/* Manage Phrases Modal */}
            <Dialog open={isPhrasesModalOpen} onOpenChange={setIsPhrasesModalOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>My Custom Phrases</DialogTitle>
                        <DialogDescription>Manage your saved phrases for quick access.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                       <div className="flex items-end gap-2">
                           <div className="flex-grow space-y-1">
                                <label htmlFor="new-phrase-input" className="text-sm font-medium">{editingPhrase ? "Edit phrase:" : "Add a new phrase:"}</label>
                                <Input
                                    id="new-phrase-input"
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                    placeholder="e.g., Please stop at the corner"
                                />
                           </div>
                           <Button onClick={handleSavePhrase} className={cn(editingPhrase ? "bg-accent-green hover:bg-accent-green/90" : "bg-primary")}>
                               {editingPhrase ? <Check className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
                               <span className="ml-2">{editingPhrase ? 'Save' : 'Add'}</span>
                           </Button>
                           {editingPhrase && <Button variant="ghost" onClick={() => { setEditingPhrase(null); setEditText(''); }}><X className="h-4 w-4"/> Cancel</Button>}
                       </div>
                       <ScrollArea className="h-64 border rounded-lg">
                            <div className="p-2 space-y-2">
                               {sortedUserPhrases.length > 0 ? sortedUserPhrases.map(phrase => (
                                   <div key={phrase.id} className="group p-2 rounded-md hover:bg-accent flex items-center justify-between">
                                       <span className="font-medium flex items-center gap-2">
                                           {phrase.pinned && <Thumbtack className="h-4 w-4 text-primary" />}
                                           {phrase.text}
                                       </span>
                                       <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                           <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handlePinPhrase(phrase)}><Thumbtack className={cn("h-4 w-4", phrase.pinned ? "text-primary" : "text-muted-foreground")} /></Button>
                                           <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingPhrase(phrase); setEditText(phrase.text); }}><Edit className="h-4 w-4" /></Button>
                                           <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeletePhrase(phrase.id)}><Trash2 className="h-4 w-4" /></Button>
                                       </div>
                                   </div>
                               )) : <p className="text-center text-muted-foreground p-4">You have no saved phrases.</p>}
                            </div>
                       </ScrollArea>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Fullscreen Display */}
            {fullScreenText && (
                <div className="fixed inset-0 bg-background z-50 flex flex-col items-center justify-center p-4">
                    <button onClick={() => setFullScreenText(null)} className="absolute top-4 right-4 text-foreground rounded-full bg-background/50 p-2">
                        <X className="h-8 w-8" />
                        <span className="sr-only">Close</span>
                    </button>
                    <div className="text-[14vw] sm:text-[12vw] md:text-[10vw] lg:text-[8vw] font-bold leading-tight text-center break-words">
                        {fullScreenText}
                    </div>
                </div>
            )}
        </div>
    );
};

<<<<<<< HEAD
export default DisplayMessage;
=======
    
>>>>>>> a0b875b (ReferenceError: AlertDialogTrigger is not defined)
=======
DELETE
>>>>>>> a98c1e0 (DisplayMessage rename it to VisualMessenger)
