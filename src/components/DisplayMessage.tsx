
"use client";

import { useState, useEffect, Suspense, useCallback, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Save, Trash2, X, ArrowLeft, Contrast, Search, Pencil, PlusCircle, History, Smile, Pin, PinOff, FolderPlus, MoreVertical, Move, Languages, Loader2 } from "lucide-react";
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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { translateText } from '@/ai/flows/translate-text-flow';

const commonPhrases = [
    "Short Left",
    "Short Right",
    "After Robot",
    "Please drop me here.",
    "Please stop at the next traffic light.",
    "Thank you, have a good day!",
];

const commonEmojis = ['👋', '👍', '👎', '✅', '❌', '➡️', '⬅️', '🙏', '😊', '😭'];

function DisplayMessageContent() {
    const searchParams = useSearchParams();
    const { toast } = useToast();

    // Core state
    const [message, setMessage] = useState('');
    const [savedPhrases, setSavedPhrases] = useState<idb.DisplayPhrase[]>([]);
    const [isDisplaying, setIsDisplaying] = useState(false);
    const [isScreenInverted, setIsScreenInverted] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [history, setHistory] = useState<string[]>([]);
    const [isTranslating, setIsTranslating] = useState(false);
    const [targetLanguage, setTargetLanguage] = useState("Spanish");

    // Category & Batch Management state
    const [categories, setCategories] = useState<idb.DisplayCategory[]>([]);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedPhraseIds, setSelectedPhraseIds] = useState<Set<string>>(new Set());

    // Modal states
    const [isPhraseModalOpen, setIsPhraseModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingPhrase, setEditingPhrase] = useState<idb.DisplayPhrase | null>(null);
    const [phraseText, setPhraseText] = useState("");
    const [phraseCategoryId, setPhraseCategoryId] = useState<string | null>(null);
    const [newCategoryName, setNewCategoryName] = useState("");

    const loadData = useCallback(async () => {
        try {
            const [phrases, cats] = await Promise.all([
                idb.getAllDisplayPhrases(),
                idb.getAllDisplayCategories(),
            ]);
            setSavedPhrases(phrases);
            setCategories(cats);
        } catch (error) {
            console.error("Error loading data:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({
                title: "Error Loading Data",
                description: `Could not load saved data. ${errorMessage}`,
                variant: "destructive"
            });
        }
    }, [toast]);

    useEffect(() => {
        loadData();
    }, [loadData]);
    
    useEffect(() => {
        const messageFromUrl = searchParams.get('text');
        if (messageFromUrl) {
            const decodedMessage = decodeURIComponent(messageFromUrl);
            setMessage(decodedMessage);
            toast({
                variant: "success",
                title: "Message Loaded",
                description: `"${decodedMessage}" has been loaded and is ready to display.`
            });
        }
    }, [searchParams, toast]);

    const handleDisplay = () => {
        const textToDisplay = message.trim();
        if (!textToDisplay) return;
        if (navigator.vibrate) navigator.vibrate(50);
        setHistory(prev => [textToDisplay, ...prev.filter(h => h !== textToDisplay)].slice(0, 5));
        setIsDisplaying(true);
    };

    const handlePhraseClick = (text: string) => {
        if (isSelectionMode) return;
        if (navigator.vibrate) navigator.vibrate(50);
        setMessage(text);
    };

    const handleTranslate = async () => {
        const textToTranslate = message.trim();
        if (!textToTranslate) {
            toast({ title: "No message to translate.", variant: "destructive"});
            return;
        }

        setIsTranslating(true);
        try {
            const result = await translateText({
                text: textToTranslate,
                targetLanguage: targetLanguage,
            });
            setMessage(result.translatedText);
            toast({
                variant: "success",
                title: `Translated to ${targetLanguage}`,
                description: `"${textToTranslate}" → "${result.translatedText}"`
            });
        } catch (error) {
            console.error("Translation error:", error);
            toast({
                title: "Translation Failed",
                description: "Could not translate the message. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsTranslating(false);
        }
    };
    
    // --- Phrase CRUD ---
    const handleOpenPhraseModal = (phrase: idb.DisplayPhrase | null) => {
        setEditingPhrase(phrase);
        setPhraseText(phrase ? phrase.text : "");
        setPhraseCategoryId(phrase?.categoryId ?? null);
        setIsPhraseModalOpen(true);
    };

    const handleSavePhrase = async () => {
        const textToSave = phraseText.trim();
        if (!textToSave) {
            toast({ title: "Cannot save empty phrase.", variant: "destructive" });
            return;
        }
        const phraseToSave: idb.DisplayPhrase = {
            id: editingPhrase ? editingPhrase.id : Date.now().toString(),
            text: textToSave,
            pinned: editingPhrase ? editingPhrase.pinned : false,
            categoryId: phraseCategoryId,
        };
        try {
            await idb.saveDisplayPhrase(phraseToSave);
            await loadData();
            toast({ variant: "success", title: "Success!", description: `Phrase has been ${editingPhrase ? 'updated' : 'saved'}.`});
            setIsPhraseModalOpen(false);
        } catch(error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({ title: "Error Saving Phrase", description: `Could not save. ${errorMessage}`, variant: "destructive"});
        }
    };
    
    const handleDeletePhrase = async (idToDelete: string, text: string) => {
        try {
            await idb.deleteDisplayPhrase(idToDelete);
            await loadData();
            toast({ title: "Phrase Deleted", description: `"${text}" has been removed.` });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({ title: "Error Deleting Phrase", description: `Could not delete. ${errorMessage}`, variant: "destructive" });
        }
    };
    
    const handleTogglePin = async (phrase: idb.DisplayPhrase) => {
        const updatedPhrase = { ...phrase, pinned: !phrase.pinned };
        await idb.saveDisplayPhrase(updatedPhrase);
        await loadData();
        toast({ variant: "success", title: phrase.pinned ? "Phrase Unpinned" : "Phrase Pinned!" });
    }

    // --- Category CRUD ---
    const handleSaveCategory = async () => {
        const name = newCategoryName.trim();
        if (!name) {
            toast({ title: "Category name cannot be empty.", variant: "destructive" });
            return;
        }
        if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
            toast({ title: "A category with this name already exists.", variant: "destructive" });
            return;
        }
        try {
            await idb.saveDisplayCategory({ id: Date.now().toString(), name });
            await loadData();
            setNewCategoryName("");
            setIsCategoryModalOpen(false);
            toast({ variant: "success", title: "Category Created", description: `"${name}" has been added.`});
        } catch (error) {
            toast({ title: "Error Creating Category", variant: "destructive" });
        }
    };
    
    const handleDeleteCategory = async (id: string, name: string) => {
        try {
            await idb.deleteDisplayCategory(id);
            await loadData();
            toast({ title: 'Category Deleted', description: `"${name}" was deleted and its phrases are now uncategorized.` });
        } catch(e) {
            toast({ title: "Error Deleting Category", variant: "destructive" });
        }
    }

    // --- Batch Actions ---
    const toggleSelectionMode = () => {
        if (isSelectionMode) {
            setSelectedPhraseIds(new Set());
        }
        setIsSelectionMode(!isSelectionMode);
    };

    const handlePhraseSelection = (phraseId: string, isSelected: boolean | 'indeterminate') => {
        const newSet = new Set(selectedPhraseIds);
        if (isSelected) {
            newSet.add(phraseId);
        } else {
            newSet.delete(phraseId);
        }
        setSelectedPhraseIds(newSet);
    };
    
    const handleBatchAction = async (action: 'delete' | 'pin' | 'unpin' | 'move', payload?: any) => {
        const ids = Array.from(selectedPhraseIds);
        if (ids.length === 0) {
            toast({ title: "No phrases selected.", variant: 'destructive' });
            return;
        }

        try {
            let successMessage = "";
            if (action === 'delete') {
                await idb.deleteMultipleDisplayPhrases(ids);
                successMessage = `${ids.length} phrase(s) deleted.`;
            } else if (action === 'pin' || action === 'unpin') {
                await idb.updateMultipleDisplayPhrases(ids, { pinned: action === 'pin' });
                successMessage = `${ids.length} phrase(s) ${action}ned.`;
            } else if (action === 'move') {
                await idb.updateMultipleDisplayPhrases(ids, { categoryId: payload.categoryId });
                const catName = categories.find(c => c.id === payload.categoryId)?.name || 'Uncategorized';
                successMessage = `${ids.length} phrase(s) moved to ${catName}.`;
            }

            await loadData();
            toggleSelectionMode();
            toast({ variant: "success", title: "Success", description: successMessage });
        } catch (error) {
            toast({ title: "Batch Action Failed", description: "Could not update all selected phrases.", variant: "destructive"});
        }
    };
    
    // Grouping phrases for rendering
    const groupedPhrases = useMemo(() => {
        const groups: Record<string, idb.DisplayPhrase[]> = { uncategorized: [] };
        categories.forEach(cat => groups[cat.id] = []);

        const filtered = savedPhrases.filter(p => p.text.toLowerCase().includes(searchTerm.toLowerCase()));

        filtered.forEach(phrase => {
            const key = phrase.categoryId && groups[phrase.categoryId] ? phrase.categoryId : 'uncategorized';
            groups[key].push(phrase);
        });
        return groups;
    }, [savedPhrases, categories, searchTerm]);


    const lowercasedTerm = searchTerm.toLowerCase();
    const filteredCommonPhrases = commonPhrases.filter(phrase => phrase.toLowerCase().includes(lowercasedTerm));
    
    if (isDisplaying) { /* ... existing display logic ... */
        return (
            <div className={cn(
                "fixed inset-0 flex flex-col items-center justify-center z-50 p-8",
                isScreenInverted ? "bg-white text-black" : "bg-black text-white"
            )}>
                <p className="text-6xl md:text-8xl lg:text-9xl font-bold text-center leading-tight break-words">{message}</p>
                <Button onClick={() => setIsScreenInverted(prev => !prev)} variant="outline" size="icon" className="absolute top-8 right-8 bg-transparent border-current hover:bg-current/20" aria-label="Invert Colors"><Contrast className="h-6 w-6" /></Button>
                <Button onClick={() => setIsDisplaying(false)} variant="outline" className={cn("absolute bottom-8", isScreenInverted ? "bg-gray-200/50 text-black border-black/50 hover:bg-black hover:text-white" : "bg-gray-800/50 text-white border-white/50 hover:bg-white hover:text-black")}><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
            </div>
        );
    }
    
    const renderPhraseItem = (phrase: idb.DisplayPhrase) => (
        <div key={phrase.id} className={cn("group flex items-center gap-2 rounded-lg bg-card p-3 transition-colors hover:bg-accent", phrase.pinned && "bg-primary/10 border border-primary/50")}>
            {isSelectionMode && (
                <Checkbox id={`select-${phrase.id}`} checked={selectedPhraseIds.has(phrase.id)} onCheckedChange={(checked) => handlePhraseSelection(phrase.id, checked)} />
            )}
            <p className="flex-grow cursor-pointer" onClick={() => handlePhraseClick(phrase.text)}>{phrase.text}</p>
            {!isSelectionMode && (
                <div className="flex items-center">
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100 hover:text-primary" onClick={() => handleTogglePin(phrase)} title={phrase.pinned ? "Unpin phrase" : "Pin phrase"}>
                        {phrase.pinned ? <PinOff className="h-4 w-4 text-primary" /> : <Pin className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100 hover:text-primary" onClick={() => handleOpenPhraseModal(phrase)}><Pencil className="h-4 w-4" /></Button>
                    <AlertDialog>
                        <AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 text-muted-foreground opacity-50 group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button></AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader><AlertDialogTitle>Delete this phrase?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                            <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => handleDeletePhrase(phrase.id, phrase.text)}>Delete</AlertDialogAction></AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            )}
        </div>
    );
    

    return (
        <div className="space-y-8">
            <Card>
                <CardHeader><CardTitle className="text-xl">Your Message</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                    <Textarea placeholder="Type an address or message here..." value={message} onChange={(e) => setMessage(e.target.value)} className="min-h-[100px] text-lg" />
                    <div className="flex flex-wrap gap-2">{commonEmojis.map(emoji => (<Button key={emoji} variant="outline" size="icon" className="text-2xl" onClick={() => setMessage(p => p + emoji)}>{emoji}</Button>))}</div>
                    <div className="flex flex-wrap items-center gap-4">
                        <Button onClick={handleDisplay} disabled={!message.trim()}>Display on Screen</Button>
                        <div className="flex items-center gap-2">
                            <Select onValueChange={setTargetLanguage} defaultValue="Spanish">
                                <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Select language" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Spanish">Spanish</SelectItem>
                                    <SelectItem value="French">French</SelectItem>
                                    <SelectItem value="Zulu">isiZulu</SelectItem>
                                    <SelectItem value="Xhosa">isiXhosa</SelectItem>
                                    <SelectItem value="Sotho">Sesotho</SelectItem>
                                    <SelectItem value="Portuguese">Portuguese</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button onClick={handleTranslate} variant="outline" disabled={!message.trim() || isTranslating}>
                                {isTranslating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Languages className="mr-2 h-4 w-4" />}
                                Translate
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {history.length > 0 && (
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold flex items-center gap-2"><History className="h-5 w-5"/>Recently Displayed</h3>
                    <div className="space-y-2">{history.map((histItem, index) => (<div key={index} className="group flex items-center justify-between gap-2 rounded-lg bg-card p-3 transition-colors hover:bg-accent"><p className="flex-grow cursor-pointer truncate" onClick={() => setMessage(histItem)}>{histItem}</p><Button variant="ghost" size="sm" onClick={() => handleOpenPhraseModal({id: Date.now().toString(), text: histItem})}><Save className="h-4 w-4 mr-2"/> Save</Button></div>))}</div>
                </div>
            )}

            <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search your custom phrases..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
            </div>
            
            {filteredCommonPhrases.length > 0 && !searchTerm && (
                <div className="space-y-4">
                    <h3 className="text-xl font-semibold">Quick Phrases</h3>
                    <div className="flex flex-wrap gap-2">{filteredCommonPhrases.map((phrase, index) => (<Button key={index} variant="outline" onClick={() => handlePhraseClick(phrase)}>{phrase}</Button>))}</div>
                </div>
            )}
            
            {/* SAVED PHRASES SECTION */}
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <h3 className="text-xl font-semibold">My Saved Phrases</h3>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={toggleSelectionMode}>{isSelectionMode ? 'Cancel' : 'Manage'}</Button>
                        <Button onClick={() => handleOpenPhraseModal(null)}><PlusCircle className="mr-2 h-4 w-4"/> Add Phrase</Button>
                    </div>
                </div>

                {isSelectionMode && (
                    <Card className="p-2 bg-muted/50">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium px-2">{selectedPhraseIds.size} selected</p>
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" variant="outline" onClick={() => handleBatchAction('pin')}>Pin</Button>
                                <Button size="sm" variant="outline" onClick={() => handleBatchAction('unpin')}>Unpin</Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild><Button size="sm" variant="outline"><Move className="mr-2 h-4 w-4"/>Move</Button></DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onClick={() => handleBatchAction('move', { categoryId: null })}>Uncategorized</DropdownMenuItem>
                                        {categories.length > 0 && <DropdownMenuSeparator />}
                                        {categories.map(cat => <DropdownMenuItem key={cat.id} onClick={() => handleBatchAction('move', { categoryId: cat.id })}>{cat.name}</DropdownMenuItem>)}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild><Button size="sm" variant="destructive">Delete</Button></AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader><AlertDialogTitle>Delete {selectedPhraseIds.size} phrase(s)?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                                        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive" onClick={() => handleBatchAction('delete')}>Delete</AlertDialogAction></AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        </div>
                    </Card>
                )}

                <Accordion type="multiple" className="w-full space-y-4" defaultValue={['uncategorized', ...categories.map(c => c.id)]}>
                    {/* Uncategorized Section */}
                    {groupedPhrases.uncategorized.length > 0 && (
                        <Card className="overflow-hidden"><AccordionItem value="uncategorized" className="border-b-0">
                            <AccordionTrigger className="px-4 py-2 bg-muted/50 hover:no-underline">Uncategorized</AccordionTrigger>
                            <AccordionContent className="p-2 space-y-2">{groupedPhrases.uncategorized.map(renderPhraseItem)}</AccordionContent>
                        </AccordionItem></Card>
                    )}

                    {/* Categorized Sections */}
                    {categories.map(cat => {
                        const phrasesInCategory = groupedPhrases[cat.id] || [];
                        if (phrasesInCategory.length === 0 && !searchTerm) return null;
                        return (
                           <Card key={cat.id} className="overflow-hidden"><AccordionItem value={cat.id} className="border-b-0">
                                <AccordionTrigger className="px-4 py-2 bg-muted/50 hover:no-underline flex justify-between w-full">
                                    <span>{cat.name}</span>
                                    <DropdownMenu onOpenChange={(open) => open && isSelectionMode && toggleSelectionMode()}>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => e.stopPropagation()}><MoreVertical className="h-4 w-4"/></Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild><DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">Delete Category</DropdownMenuItem></AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader><AlertDialogTitle>Delete "{cat.name}"?</AlertDialogTitle><AlertDialogDescription>This will delete the category, but its phrases will become uncategorized.</AlertDialogDescription></AlertDialogHeader>
                                                    <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive" onClick={() => handleDeleteCategory(cat.id, cat.name)}>Delete</AlertDialogAction></AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </AccordionTrigger>
                                <AccordionContent className="p-2 space-y-2">{phrasesInCategory.map(renderPhraseItem)}</AccordionContent>
                           </AccordionItem></Card>
                        )
                    })}
                </Accordion>

                <div className="pt-2">
                    <Button variant="outline" onClick={() => setIsCategoryModalOpen(true)}><FolderPlus className="mr-2 h-4 w-4"/>Add Category</Button>
                </div>
            </div>
            
            {/* Modals */}
            <Dialog open={isPhraseModalOpen} onOpenChange={setIsPhraseModalOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>{editingPhrase ? 'Edit' : 'Add'} Phrase</DialogTitle><DialogDescription>Create or modify a phrase to use later.</DialogDescription></DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="phrase-text" className="text-right">Text</Label><Input id="phrase-text" value={phraseText} onChange={e => setPhraseText(e.target.value)} className="col-span-3"/></div>
                        <div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="phrase-cat" className="text-right">Category</Label>
                            <Select value={phraseCategoryId || "uncategorized"} onValueChange={(val) => setPhraseCategoryId(val === "uncategorized" ? null : val)}>
                                <SelectTrigger className="col-span-3"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="uncategorized">Uncategorized</SelectItem>
                                    {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter><Button variant="ghost" onClick={() => setIsPhraseModalOpen(false)}>Cancel</Button><Button onClick={handleSavePhrase}>Save Phrase</Button></DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={isCategoryModalOpen} onOpenChange={setIsCategoryModalOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Add New Category</DialogTitle><DialogDescription>Create a new folder to organize your phrases.</DialogDescription></DialogHeader>
                    <div className="grid gap-4 py-4"><div className="grid grid-cols-4 items-center gap-4"><Label htmlFor="cat-name" className="text-right">Name</Label><Input id="cat-name" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} className="col-span-3" placeholder="e.g., Greetings"/></div></div>
                    <DialogFooter><Button variant="ghost" onClick={() => setIsCategoryModalOpen(false)}>Cancel</Button><Button onClick={handleSaveCategory}>Create Category</Button></DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Wrap the main component in Suspense to handle the use of useSearchParams
const DisplayMessage = () => (
    <Suspense fallback={<div>Loading...</div>}>
        <DisplayMessageContent />
    </Suspense>
);

export default DisplayMessage;

    
