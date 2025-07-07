
"use client";

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Save, Trash2, X, ArrowLeft, Contrast, Search } from "lucide-react";
import * as idb from '@/lib/idb';
import { useToast } from "@/hooks/use-toast";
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
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const commonPhrases = [
    "Short Left",
    "Short Right",
    "After Robot",
    "Please drop me here.",
    "Please stop at the next traffic light.",
    "Thank you, have a good day!",
];

const DisplayMessage = () => {
    const [message, setMessage] = useState('');
    const [savedPhrases, setSavedPhrases] = useState<idb.DisplayPhrase[]>([]);
    const [isDisplaying, setIsDisplaying] = useState(false);
    const [isScreenInverted, setIsScreenInverted] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const { toast } = useToast();

    useEffect(() => {
        const loadPhrases = async () => {
            try {
                const phrases = await idb.getAllDisplayPhrases();
                setSavedPhrases(phrases);
            } catch (error) {
                console.error("Error loading phrases:", error);
                const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
                toast({
                    title: "Error Loading Phrases",
                    description: `Could not load saved phrases. ${errorMessage}`,
                    variant: "destructive"
                });
            }
        };
        loadPhrases();
    }, [toast]);

    const handleSaveCurrentPhrase = async () => {
        const textToSave = message.trim();
        if (!textToSave) {
            toast({ title: "Cannot save empty phrase.", variant: "destructive" });
            return;
        }
        if (savedPhrases.some(p => p.text.toLowerCase() === textToSave.toLowerCase())) {
             toast({ title: "This phrase is already saved.", variant: "destructive" });
             return;
        }

        try {
            const newPhrase = { id: Date.now().toString(), text: textToSave };
            await idb.saveDisplayPhrase(newPhrase);
            setSavedPhrases(prev => [newPhrase, ...prev]);
            toast({ variant: "success", title: "Phrase Saved!", description: `"${textToSave}" has been added to your list.` });
        } catch (error) {
            console.error("Error saving phrase:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({
                title: "Error Saving Phrase",
                description: `Could not save. ${errorMessage}`,
                variant: "destructive"
            });
        }
    };

    const handleDeletePhrase = async (idToDelete: string, text: string) => {
        try {
            await idb.deleteDisplayPhrase(idToDelete);
            setSavedPhrases(prev => prev.filter(p => p.id !== idToDelete));
            toast({ title: "Phrase Deleted", description: `"${text}" has been removed.` });
        } catch (error) {
            console.error("Error deleting phrase:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({
                title: "Error Deleting Phrase",
                description: `Could not delete. ${errorMessage}`,
                variant: "destructive"
            });
        }
    };

    const lowercasedTerm = searchTerm.toLowerCase();
    const filteredCommonPhrases = commonPhrases.filter(phrase =>
        phrase.toLowerCase().includes(lowercasedTerm)
    );
    const filteredSavedPhrases = savedPhrases.filter(phrase =>
        phrase.text.toLowerCase().includes(lowercasedTerm)
    );

    if (isDisplaying) {
        return (
            <div className={cn(
                "fixed inset-0 flex flex-col items-center justify-center z-50 p-8",
                isScreenInverted ? "bg-white text-black" : "bg-black text-white"
            )}>
                <p className="text-6xl md:text-8xl lg:text-9xl font-bold text-center leading-tight break-words">
                    {message}
                </p>
                <Button
                    onClick={() => setIsScreenInverted(prev => !prev)}
                    variant="outline"
                    size="icon"
                    className="absolute top-8 right-8 bg-transparent border-current hover:bg-current/20"
                    aria-label="Invert Colors"
                >
                    <Contrast className="h-6 w-6" />
                </Button>
                <Button
                    onClick={() => setIsDisplaying(false)}
                    variant="outline"
                    className={cn(
                        "absolute bottom-8",
                        isScreenInverted 
                            ? "bg-gray-200/50 text-black border-black/50 hover:bg-black hover:text-white"
                            : "bg-gray-800/50 text-white border-white/50 hover:bg-white hover:text-black"
                    )}
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Input Section */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-xl">Your Message</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Textarea
                        placeholder="Type an address or message here..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="min-h-[100px] text-lg"
                    />
                    <div className="flex flex-wrap gap-2">
                        <Button
                            onClick={handleSaveCurrentPhrase}
                            disabled={!message.trim()}
                        >
                            <Save className="mr-2 h-4 w-4" /> Save as a Quick Phrase
                        </Button>
                        <Button
                            onClick={() => setIsDisplaying(true)}
                            disabled={!message.trim()}
                        >
                            Display on Screen
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search all quick phrases..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                />
            </div>
            
            {filteredCommonPhrases.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold">Common Phrases</h3>
                    <div className="flex flex-wrap gap-2">
                        {filteredCommonPhrases.map((phrase, index) => (
                            <Button
                                key={index}
                                variant="outline"
                                onClick={() => setMessage(phrase)}
                            >
                                {phrase}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {filteredSavedPhrases.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold">Your Saved Phrases</h3>
                    <div className="space-y-2">
                        {filteredSavedPhrases.map((phrase) => (
                            <div
                                key={phrase.id}
                                className="group flex items-center justify-between gap-2 rounded-lg bg-card p-3 transition-colors hover:bg-accent"
                            >
                                <p
                                    className="flex-grow cursor-pointer"
                                    onClick={() => setMessage(phrase.text)}
                                >
                                    {phrase.text}
                                </p>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete this phrase?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete "{phrase.text}". This action cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDeletePhrase(phrase.id, phrase.text)}>
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {searchTerm && filteredCommonPhrases.length === 0 && filteredSavedPhrases.length === 0 && (
                 <p className="text-muted-foreground text-center py-4">
                    No phrases found for "{searchTerm}".
                </p>
            )}

            {!searchTerm && savedPhrases.length === 0 && (
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold">Your Saved Phrases</h3>
                    <p className="text-muted-foreground text-center py-4">
                        You haven't saved any phrases yet. Type a message above and click "Save" to add one.
                    </p>
                </div>
            )}
        </div>
    );
};

export default DisplayMessage;
