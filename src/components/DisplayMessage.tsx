
"use client";

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Save, Trash2, X, ArrowLeft } from "lucide-react";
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

const commonPhrases = [
    "Short Left",
    "Short Right",
    "After Robot",
    "Stop here, please.",
    "Please take me to this address.",
    "Thank you, have a good day!",
    "I only have cash.",
    "Can you take me to the airport?",
    "Go straight.",
    "Turn left at the next street.",
    "Turn right at the next corner.",
    "Is this taxi available?",
    "How much to...",
    "Please turn on the meter.",
    "I am in a hurry.",
    "Can you drive a bit slower, please?",
    "Keep the change.",
    "Do you have change for...",
    "To the train station, please.",
    "To the bus terminal, please.",
    "Please drop me off here.",
    "Just around the corner is fine.",
    "Please wait for me.",
    "I need a receipt, please.",
    "Can you open the boot?",
    "Is it okay to eat in the car?",
    "Can we open a window?",
    "Please turn the music down.",
    "Please turn the music up.",
    "I think we are lost.",
    "My destination is on the left.",
    "My destination is on the right.",
    "Can you take a different route?",
    "Avoid the highway, please.",
    "I need to make one more stop.",
    "Are you the driver I called?",
    "I'll pay with card.",
    "To the city center.",
    "How long will the trip take?",
    "Please stop at the next traffic light.",
];

const DisplayMessage = () => {
    const [message, setMessage] = useState('');
    const [savedPhrases, setSavedPhrases] = useState<idb.DisplayPhrase[]>([]);
    const [isDisplaying, setIsDisplaying] = useState(false);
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

    if (isDisplaying) {
        return (
            <div className="fixed inset-0 bg-black text-white flex flex-col items-center justify-center z-50 p-8">
                <p className="text-6xl md:text-8xl lg:text-9xl font-bold text-center leading-tight break-words">
                    {message}
                </p>
                <Button
                    onClick={() => setIsDisplaying(false)}
                    variant="outline"
                    className="absolute bottom-8 bg-gray-800/50 text-white border-white/50 hover:bg-white hover:text-black mt-8"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Input Section */}
            <Card className="bg-gray-800/80 border-purple-500/40">
                <CardHeader>
                    <CardTitle className="text-xl text-purple-300">Your Message</CardTitle>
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
                            variant="secondary"
                        >
                            <Save className="mr-2" /> Save as a Quick Phrase
                        </Button>
                        <Button
                            onClick={() => setIsDisplaying(true)}
                            disabled={!message.trim()}
                            className="bg-green-600 hover:bg-green-700"
                        >
                            Display on Screen
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Common Phrases Section */}
            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-purple-400">Common Phrases</h3>
                <div className="flex flex-wrap gap-2">
                    {commonPhrases.map((phrase, index) => (
                        <Button
                            key={index}
                            variant="outline"
                            className="bg-indigo-600 border-indigo-500 hover:bg-indigo-700"
                            onClick={() => setMessage(phrase)}
                        >
                            {phrase}
                        </Button>
                    ))}
                </div>
            </div>

            {/* Saved Phrases Section */}
            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-purple-400">Your Saved Phrases</h3>
                {savedPhrases.length > 0 ? (
                    <div className="space-y-2">
                        {savedPhrases.map((phrase) => (
                            <div
                                key={phrase.id}
                                className="group flex items-center justify-between gap-2 rounded-lg bg-card p-3 transition-colors hover:bg-gray-800"
                            >
                                <p
                                    className="flex-grow cursor-pointer text-gray-300 group-hover:text-white"
                                    onClick={() => setMessage(phrase.text)}
                                >
                                    {phrase.text}
                                </p>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-red-400 opacity-50 group-hover:opacity-100">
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
                                            <AlertDialogAction className="bg-red-700 hover:bg-red-800" onClick={() => handleDeletePhrase(phrase.id, phrase.text)}>
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-muted-foreground text-center py-4">
                        You haven't saved any phrases yet. Type a message above and click "Save" to add one.
                    </p>
                )}
            </div>
        </div>
    );
};

export default DisplayMessage;
