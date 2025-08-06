
"use client";

import React, { useState, useEffect, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Send, MessageSquare, Edit, Trash2, Pin, PinOff, PlusCircle, Check, X } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import * as idb from '@/lib/idb';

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
import { useSettings } from '@/context/SettingsContext';

const commonPhrases = [
  "I'm getting off just now",
  "Please open the window",
  "Can you please pass this money up?",
  "Thank you!",
  "Excuse me",
];

const commonEmojis = ["👍", "👎", "😊", "👋", "🙏", "❤️"];


const VisualMessengerContent = () => {
    const searchParams = useSearchParams();
    const textFromQuery = searchParams.get('text');

    const [message, setMessage] = useState('');
    const [fullScreenMessage, setFullScreenMessage] = useState<string | null>(null);

    const [phrases, setPhrases] = useState<idb.DisplayPhrase[]>([]);
    const [isEditing, setIsEditing] = useState<idb.DisplayPhrase | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const { toast } = useToast();
    const { theme } = useSettings();

    const loadPhrases = useCallback(async () => {
        try {
            const savedPhrases = await idb.getAllDisplayPhrases();
            setPhrases(savedPhrases);
        } catch (error) {
            toast({ variant: "destructive", title: "Error loading phrases" });
        }
    }, [toast]);
    
    useEffect(() => {
        loadPhrases();
    }, [loadPhrases]);

    useEffect(() => {
        if (textFromQuery) {
            setFullScreenMessage(textFromQuery);
        }
    }, [textFromQuery]);

    const handleDisplayMessage = () => {
        if (message.trim()) {
            setFullScreenMessage(message);
        }
    };
    
    const handleSavePhrase = async (text: string) => {
        if (!text.trim()) {
            toast({ variant: 'destructive', title: 'Phrase cannot be empty' });
            return;
        }

        try {
            const phraseToSave: idb.DisplayPhrase = {
                id: isEditing ? isEditing.id : Date.now().toString(),
                text,
                pinned: isEditing ? isEditing.pinned : false,
            };
            await idb.saveDisplayPhrase(phraseToSave);
            loadPhrases();
            toast({
                variant: 'success',
                title: isEditing ? 'Phrase Updated' : 'Phrase Saved',
                description: `"${text}" has been saved.`,
            });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error saving phrase' });
        } finally {
            setIsEditing(null);
            setIsModalOpen(false);
        }
    };

    const handleDeletePhrase = async (id: string) => {
        try {
            await idb.deleteDisplayPhrase(id);
            loadPhrases();
            toast({ title: 'Phrase Deleted' });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error deleting phrase' });
        }
    };
    
    const handleTogglePin = async (phrase: idb.DisplayPhrase) => {
        try {
            const updatedPhrase = { ...phrase, pinned: !phrase.pinned };
            await idb.saveDisplayPhrase(updatedPhrase);
            loadPhrases();
            toast({
                variant: 'success',
                title: updatedPhrase.pinned ? 'Phrase Pinned' : 'Phrase Unpinned',
            });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error updating phrase' });
        }
    };

    const handleOpenModal = (phrase: idb.DisplayPhrase | null) => {
        setIsEditing(phrase);
        setIsModalOpen(true);
    };

    if (fullScreenMessage) {
        return (
            <div
                className="fixed inset-0 bg-background z-50 flex flex-col items-center justify-center p-4 text-center cursor-pointer"
                onClick={() => setFullScreenMessage(null)}
            >
                <p className="absolute top-4 text-muted-foreground text-sm">Tap anywhere to close</p>
                <h1 className="w-full font-bold break-words break-all" style={{ fontSize: 'clamp(2rem, 12vw, 6rem)' }}>
                    {fullScreenMessage}
                </h1>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Quick Message Input */}
            <Card>
                <CardContent className="p-4 space-y-4">
                     <div className="flex items-start gap-2">
                        <Textarea
                            placeholder="Type a quick message..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleDisplayMessage();
                                }
                            }}
                            rows={1}
                            className="resize-none"
                        />
                         <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" size="icon">😊</Button>
                            </PopoverTrigger>
                            <PopoverContent className="p-0 border-none w-auto">
                                <EmojiPicker theme={theme === 'dark' ? EmojiTheme.DARK : EmojiTheme.LIGHT} onEmojiClick={(emojiObject) => setMessage(m => m + emojiObject.emoji)} />
                            </PopoverContent>
                        </Popover>
                        <Button onClick={handleDisplayMessage} disabled={!message.trim()}>
                            <Send className="w-4 h-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Common Phrases & Emojis */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold">Common Phrases</h3>
                <div className="flex flex-wrap gap-2">
                    {commonPhrases.map((phrase) => (
                        <Button key={phrase} variant="secondary" onClick={() => setFullScreenMessage(phrase)}>
                            {phrase}
                        </Button>
                    ))}
                </div>
                 <div className="flex flex-wrap gap-2">
                    {commonEmojis.map((emoji) => (
                        <Button key={emoji} variant="outline" size="icon" className="text-2xl" onClick={() => setFullScreenMessage(emoji)}>
                            {emoji}
                        </Button>
                    ))}
                </div>
            </div>

             {/* My Saved Phrases */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">My Saved Phrases</h3>
                    <Button variant="outline" size="sm" onClick={() => handleOpenModal(null)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add New
                    </Button>
                </div>

                <AnimatePresence>
                    {phrases.length > 0 ? (
                        <div className="space-y-2">
                            {phrases.map((phrase) => (
                                <motion.div
                                    key={phrase.id}
                                    layout
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                >
                                <Card
                                    className={cn(
                                        "flex items-center justify-between p-3 transition-colors",
                                        phrase.pinned ? "bg-primary/10 border-primary/30" : "bg-card"
                                    )}
                                >
                                    <p 
                                        className="font-medium flex-grow cursor-pointer"
                                        onClick={() => setFullScreenMessage(phrase.text)}
                                    >
                                        {phrase.text}
                                    </p>
                                    <div className="flex items-center">
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleTogglePin(phrase)}>
                                            {phrase.pinned ? <PinOff className="h-4 w-4 text-primary" /> : <Pin className="h-4 w-4" />}
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => handleOpenModal(phrase)}>
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>This will permanently delete the phrase "{phrase.text}".</AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeletePhrase(phrase.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                    </div>
                                </Card>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">You haven't saved any phrases yet.</p>
                    )}
                </AnimatePresence>
            </div>

            {/* Add/Edit Modal */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent>
                    <form onSubmit={(e) => {
                        e.preventDefault();
                        const formData = new FormData(e.currentTarget);
                        const text = formData.get('phrase-text') as string;
                        handleSavePhrase(text);
                    }}>
                        <DialogHeader>
                            <DialogTitle>{isEditing ? 'Edit Phrase' : 'Add New Phrase'}</DialogTitle>
                        </DialogHeader>
                        <div className="py-4">
                            <Label htmlFor="phrase-text">Phrase</Label>
                            <Textarea
                                id="phrase-text"
                                name="phrase-text"
                                defaultValue={isEditing?.text || ''}
                                placeholder="e.g., Please stop at the next corner."
                                className="mt-2"
                                rows={3}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                            <Button type="submit">Save Phrase</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}


// The main component that uses Suspense
export default function VisualMessenger() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <VisualMessengerContent />
        </Suspense>
    );
};

    
