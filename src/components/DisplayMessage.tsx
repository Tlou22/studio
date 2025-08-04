
"use client";

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Trash2, Edit, XCircle, Pin, PinOff, PlusCircle, Check, X, Send } from "lucide-react";
import * as idb from '@/lib/idb';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from './ui/checkbox';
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
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

const commonPhrases = [
    "I'm going straight.",
    "Please stop here.",
    "After the robot (traffic light).",
    "At the next corner, please.",
    "Thank you, driver!",
    "Short left.",
    "Short right.",
    "How much is it?",
];

const commonEmojis = ["👍", "👎", "✅", "❌", "👋", "🙏", "📍", "🗺️", "🚕", "💰", "💳", "🛑", "➡️", "⬅️", "❓", "⏰"];

// A small wrapper to use Suspense for the DisplayMessage component
function DisplayMessageWrapper() {
  return (
    <Suspense fallback={<div className="text-center p-4">Loading messages...</div>}>
      <DisplayMessage />
    </Suspense>
  );
}

const DisplayMessage = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const textToDisplay = searchParams.get('text');
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [immediateText, setImmediateText] = useState('');

    const [phrases, setPhrases] = useState<idb.DisplayPhrase[]>([]);
    const [categories, setCategories] = useState<idb.DisplayCategory[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPhrase, setEditingPhrase] = useState<idb.DisplayPhrase | null>(null);
    const [phraseText, setPhraseText] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);

    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [categoryName, setCategoryName] = useState('');
    const [editingCategory, setEditingCategory] = useState<idb.DisplayCategory | null>(null);

    const [selectedPhrases, setSelectedPhrases] = useState<string[]>([]);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [activeFilter, setActiveFilter] = useState<string | null>(null);

    const { toast } = useToast();

    useEffect(() => {
        if (textToDisplay) {
            setIsFullScreen(true);
        } else {
            setIsFullScreen(false);
        }
    }, [textToDisplay]);

    const loadData = async () => {
        try {
            const [loadedPhrases, loadedCategories] = await Promise.all([
                idb.getAllDisplayPhrases(),
                idb.getAllDisplayCategories()
            ]);
            setPhrases(loadedPhrases);
            setCategories(loadedCategories);
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not load data from the local database.' });
        }
    };

    useEffect(() => {
        loadData();
    }, []);
    
    const handleSavePhrase = async () => {
        if (!phraseText.trim()) {
            toast({ variant: "destructive", title: "Phrase is empty" });
            return;
        }

        const phrase: idb.DisplayPhrase = {
            id: editingPhrase ? editingPhrase.id : Date.now().toString(),
            text: phraseText,
            pinned: editingPhrase ? editingPhrase.pinned : false,
            categoryId: selectedCategory === 'none' ? null : selectedCategory,
        };
        await idb.saveDisplayPhrase(phrase);
        toast({ variant: "success", title: "Phrase saved" });
        setIsModalOpen(false);
        setEditingPhrase(null);
        setPhraseText('');
        loadData();
    };

    const handleOpenModal = (phrase: idb.DisplayPhrase | null) => {
        setEditingPhrase(phrase);
        setPhraseText(phrase ? phrase.text : '');
        setSelectedCategory(phrase?.categoryId || undefined);
        setIsModalOpen(true);
    };
    
    const handleTogglePin = async (phrase: idb.DisplayPhrase) => {
        const updatedPhrase = { ...phrase, pinned: !phrase.pinned };
        await idb.saveDisplayPhrase(updatedPhrase);
        loadData();
    };
    
    const handleSaveCategory = async () => {
        if (!categoryName.trim()) {
            toast({ variant: "destructive", title: "Category name is empty" });
            return;
        }
        const category: idb.DisplayCategory = {
            id: editingCategory ? editingCategory.id : Date.now().toString(),
            name: categoryName,
        };
        await idb.saveDisplayCategory(category);
        toast({ variant: "success", title: `Category "${category.name}" saved.` });
        setIsCategoryModalOpen(false);
        setEditingCategory(null);
        setCategoryName('');
        loadData();
    };
    
    const handleDeleteCategory = async (id: string, name: string) => {
        await idb.deleteDisplayCategory(id, name);
        toast({ title: `Category "${name}" deleted.` });
        loadData();
    };

    const handleToggleSelection = (id: string) => {
        setSelectedPhrases(prev =>
            prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
        );
    };

    const handleBulkDelete = async () => {
        await idb.deleteMultipleDisplayPhrases(selectedPhrases);
        toast({ title: `${selectedPhrases.length} phrase(s) deleted.` });
        exitSelectionMode();
        loadData();
    };

    const handleBulkCategorize = async (categoryId: string | null) => {
        await idb.updateMultipleDisplayPhrases(selectedPhrases, { categoryId: categoryId === 'none' ? null : categoryId });
        const category = categories.find(c => c.id === categoryId);
        toast({ title: `Moved ${selectedPhrases.length} phrase(s) to ${category ? category.name : 'Uncategorized'}.` });
        exitSelectionMode();
        loadData();
    };

    const exitSelectionMode = () => {
        setIsSelectionMode(false);
        setSelectedPhrases([]);
    };
    
    const showFullScreen = (text: string) => {
        router.push(`/message?text=${encodeURIComponent(text)}`);
    }
    
    const closeFullScreen = () => {
        router.push('/message');
    }

    const handleDisplayImmediateText = (e: React.FormEvent) => {
        e.preventDefault();
        if (immediateText.trim()) {
            showFullScreen(immediateText);
            setImmediateText('');
        }
    };

    const filteredPhrases = phrases.filter(p => {
        if (!activeFilter) return true;
        if (activeFilter === 'pinned') return p.pinned;
        if (activeFilter === 'uncategorized') return !p.categoryId;
        return p.categoryId === activeFilter;
    });

    if (isFullScreen && textToDisplay) {
        return (
            <div
                className="fixed inset-0 bg-background z-50 flex items-center justify-center p-4"
                onClick={closeFullScreen}
            >
                <button
                    className="absolute top-4 right-4 text-foreground/50 hover:text-foreground"
                    onClick={closeFullScreen}
                >
                    <XCircle size={32} />
                </button>
                <p className="text-5xl md:text-8xl font-bold text-center break-words">{textToDisplay}</p>
            </div>
        );
    }
    
    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Display a Quick Message</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleDisplayImmediateText} className="flex items-center gap-2">
                        <Input
                            id="quick-message-input"
                            name="quick-message"
                            placeholder="Type a message to show..."
                            value={immediateText}
                            onChange={(e) => setImmediateText(e.target.value)}
                        />
                        <Button type="submit" size="icon" disabled={!immediateText.trim()}>
                            <Send className="h-4 w-4" />
                            <span className="sr-only">Display message</span>
                        </Button>
                    </form>
                </CardContent>
            </Card>

            <div className="space-y-4">
                 <div className="flex flex-wrap items-center justify-between gap-2">
                    <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-primary/80 hover:bg-primary/90"><PlusCircle className="mr-2 h-4 w-4"/> Add New Phrase</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>{editingPhrase ? 'Edit Phrase' : 'Add Phrase'}</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                                <Input placeholder="Enter phrase text..." value={phraseText} onChange={e => setPhraseText(e.target.value)} />
                                 <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                    <SelectTrigger><SelectValue placeholder="Select a category (optional)" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Uncategorized</SelectItem>
                                        {categories.map(cat => (
                                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                                <Button onClick={handleSavePhrase}>Save</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                    
                    {!isSelectionMode && (
                        <Button variant="outline" onClick={() => setIsSelectionMode(true)}>Select Phrases</Button>
                    )}
                </div>

                {isSelectionMode && (
                     <div className="p-2 rounded-lg bg-muted border flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{selectedPhrases.length} selected</span>
                        <div className="flex-grow"/>
                        <AlertDialog>
                            <AlertDialogTrigger asChild><Button variant="destructive" size="sm" disabled={selectedPhrases.length === 0}><Trash2 className="mr-2 h-4 w-4"/>Delete</Button></AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader><AlertDialogTitle>Are you sure?</AlertDialogTitle><AlertDialogDescription>This will permanently delete {selectedPhrases.length} phrase(s).</AlertDialogDescription></AlertDialogHeader>
                                <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleBulkDelete}>Delete</AlertDialogAction></AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                         <Dialog>
                            <DialogTrigger asChild><Button variant="outline" size="sm" disabled={selectedPhrases.length === 0}>Categorize</Button></DialogTrigger>
                            <DialogContent>
                                <DialogHeader><DialogTitle>Move to Category</DialogTitle></DialogHeader>
                                <Select onValueChange={(val) => handleBulkCategorize(val === 'none' ? null : val)}>
                                    <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Uncategorized</SelectItem>
                                        {categories.map(cat => (<SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>))}
                                    </SelectContent>
                                </Select>
                            </DialogContent>
                        </Dialog>
                        <Button variant="secondary" size="sm" onClick={exitSelectionMode}>Done</Button>
                    </div>
                )}
            </div>

            <div className="space-y-4">
                <h4 className="text-lg font-semibold">Common Phrases</h4>
                <div className="flex flex-wrap gap-2">
                    {commonPhrases.map((text, i) => (
                        <Button key={i} variant="outline" onClick={() => showFullScreen(text)}>{text}</Button>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-lg font-semibold">Quick Emojis</h4>
                <div className="flex flex-wrap gap-2">
                    {commonEmojis.map((emoji, i) => (
                        <Button
                            key={i}
                            variant="outline"
                            className="text-2xl p-4 h-auto aspect-square"
                            onClick={() => showFullScreen(emoji)}
                        >
                            {emoji}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                <h4 className="text-lg font-semibold">My Phrases</h4>
                <div className="flex flex-wrap gap-2">
                    <Button variant={!activeFilter ? 'secondary' : 'ghost'} size="sm" onClick={() => setActiveFilter(null)}>All</Button>
                    <Button variant={activeFilter === 'pinned' ? 'secondary' : 'ghost'} size="sm" onClick={() => setActiveFilter('pinned')}>Pinned</Button>
                    {categories.map(cat => (
                         <Button key={cat.id} variant={activeFilter === cat.id ? 'secondary' : 'ghost'} size="sm" onClick={() => setActiveFilter(cat.id)}>{cat.name}</Button>
                    ))}
                    <Button variant={activeFilter === 'uncategorized' ? 'secondary' : 'ghost'} size="sm" onClick={() => setActiveFilter('uncategorized')}>Uncategorized</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {filteredPhrases.length > 0 ? filteredPhrases.map(phrase => (
                     <div key={phrase.id} className={cn("rounded-lg border bg-card text-card-foreground shadow-sm flex flex-col justify-between transition-all", isSelectionMode && "cursor-pointer", selectedPhrases.includes(phrase.id) && "ring-2 ring-primary")} onClick={() => isSelectionMode && handleToggleSelection(phrase.id)}>
                        <div className="p-4 flex-grow cursor-pointer" onClick={() => !isSelectionMode && showFullScreen(phrase.text)}>
                            <p className="font-medium text-center">{phrase.text}</p>
                        </div>
                        <div className="p-2 border-t flex justify-end items-center gap-1 bg-muted/50">
                            {isSelectionMode ? (
                                <Checkbox checked={selectedPhrases.includes(phrase.id)} onCheckedChange={() => handleToggleSelection(phrase.id)} />
                            ) : (
                                <>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleTogglePin(phrase)}>
                                        {phrase.pinned ? <PinOff className="h-4 w-4 text-primary"/> : <Pin className="h-4 w-4" />}
                                    </Button>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary" onClick={() => handleOpenModal(phrase)}><Edit className="h-4 w-4" /></Button>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader><AlertDialogTitle>Delete phrase?</AlertDialogTitle><AlertDialogDescription>This will permanently delete "{phrase.text}".</AlertDialogDescription></AlertDialogHeader>
                                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => idb.deleteDisplayPhrase(phrase.id).then(loadData)}>Delete</AlertDialogAction></AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </>
                            )}
                        </div>
                    </div>
                )) : (
                    <p className="text-muted-foreground col-span-full text-center p-8">No phrases in this category.</p>
                )}
            </div>

            <div className="mt-8 space-y-4">
                <div className="flex justify-between items-center">
                    <h4 className="text-lg font-semibold">Manage Categories</h4>
                     <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm" onClick={() => { setEditingCategory(null); setCategoryName('')}}><PlusCircle className="mr-2 h-4 w-4"/> New Category</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>{editingCategory ? 'Edit' : 'Create'} Category</DialogTitle></DialogHeader>
                            <Input placeholder="Enter category name..." value={categoryName} onChange={e => setCategoryName(e.target.value)} />
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setIsCategoryModalOpen(false)}>Cancel</Button>
                                <Button onClick={handleSaveCategory}>Save</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
                <div className="flex flex-wrap gap-2">
                    {categories.map(cat => (
                        <div key={cat.id} className="flex items-center gap-1 p-1 pr-2 rounded-full bg-muted border">
                            <span className="pl-2">{cat.name}</span>
                            <button onClick={() => {setEditingCategory(cat); setCategoryName(cat.name); setIsCategoryModalOpen(true);}} className="text-muted-foreground hover:text-primary"><Edit className="h-3 w-3"/></button>
                             <AlertDialog>
                                <AlertDialogTrigger asChild><button className="text-muted-foreground hover:text-destructive"><X className="h-4 w-4"/></button></AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Delete Category "{cat.name}"?</AlertDialogTitle><AlertDialogDescription>All phrases within this category will become uncategorized.</AlertDialogDescription></AlertDialogHeader>
                                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDeleteCategory(cat.id, cat.name)}>Delete</AlertDialogAction></AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default DisplayMessageWrapper;
