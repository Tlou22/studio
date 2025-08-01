
"use client";

import { useState, useEffect } from 'react';
import { generateMemoryMatchImages } from '@/ai/flows/generate-memory-match-images-flow';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw, AlertTriangle, CheckCircle, BrainCircuit } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Card, CardContent } from './ui/card';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import Image from 'next/image';

interface Card {
  id: number;
  pairId: number;
  imageSrc: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const themes = ["South African animals", "Common fruits", "Household objects", "Geometric shapes", "Musical instruments"];

const MemoryMatch = () => {
    const [gridSize, setGridSize] = useState(4);
    const [cards, setCards] = useState<Card[]>([]);
    const [flippedCards, setFlippedCards] = useState<number[]>([]);
    const [moves, setMoves] = useState(0);
    const [isChecking, setIsChecking] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isGameStarted, setIsGameStarted] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);
    const [theme, setTheme] = useState(themes[0]);

    const { toast } = useToast();

    const createGameBoard = async () => {
        setIsLoading(true);
        setError(null);
        setIsGameOver(false);
        try {
            const numPairs = (gridSize * gridSize) / 2;
            const imagePairs = await generateMemoryMatchImages({ theme, numPairs });
            
            const gameCards = imagePairs.flatMap((pair, index) => {
                const cardPair: Card[] = [
                    { id: index * 2, pairId: pair.id, imageSrc: pair.imageSrc, isFlipped: false, isMatched: false },
                    { id: index * 2 + 1, pairId: pair.id, imageSrc: pair.imageSrc, isFlipped: false, isMatched: false },
                ];
                return cardPair;
            });

            // Fisher-Yates shuffle
            for (let i = gameCards.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [gameCards[i], gameCards[j]] = [gameCards[j], gameCards[i]];
            }
            
            setCards(gameCards);
            setMoves(0);
            setFlippedCards([]);
            setIsGameStarted(true);

        } catch (e: any) {
            console.error("Failed to generate game board:", e);
            const errorMessage = e.message || 'An unknown error occurred while setting up the game.';
            setError(errorMessage);
            toast({
                variant: 'destructive',
                title: 'Game Setup Failed',
                description: errorMessage,
            });
        } finally {
            setIsLoading(false);
        }
    };
    
    useEffect(() => {
        if (flippedCards.length === 2) {
            setIsChecking(true);
            const [firstIndex, secondIndex] = flippedCards;
            const firstCard = cards[firstIndex];
            const secondCard = cards[secondIndex];

            setTimeout(() => {
                if (firstCard.pairId === secondCard.pairId) {
                    // It's a match
                    setCards(prev => prev.map(card => 
                        card.pairId === firstCard.pairId ? { ...card, isMatched: true, isFlipped: true } : card
                    ));
                } else {
                    // Not a match
                    setCards(prev => prev.map((card, index) =>
                        index === firstIndex || index === secondIndex ? { ...card, isFlipped: false } : card
                    ));
                }
                setFlippedCards([]);
                setIsChecking(false);
            }, 1000);
        }
    }, [flippedCards, cards]);

    useEffect(() => {
        if (isGameStarted && cards.length > 0 && cards.every(card => card.isMatched)) {
            setIsGameOver(true);
        }
    }, [cards, isGameStarted]);

    const handleCardClick = (index: number) => {
        if (isChecking || cards[index].isFlipped || flippedCards.length === 2) {
            return;
        }

        setCards(prev => prev.map((card, i) => i === index ? { ...card, isFlipped: true } : card));
        setFlippedCards(prev => [...prev, index]);
        if (flippedCards.length === 0) {
            setMoves(prev => prev + 1);
        }
    };

    if (!isGameStarted) {
        return (
            <Card className="w-full max-w-md">
                <CardContent className="p-6 space-y-6">
                    <div className="text-center">
                        <h3 className="text-xl font-semibold">Game Setup</h3>
                        <p className="text-muted-foreground">Configure your memory game</p>
                    </div>
                     {error && (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>Error</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}
                    <div className="space-y-2">
                        <Label htmlFor="theme">Theme</Label>
                        <Input id="theme" value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="e.g., Cute monsters"/>
                        <div className="flex flex-wrap gap-1 pt-1">
                            {themes.map(t => (
                                <Button key={t} size="sm" variant="outline" onClick={() => setTheme(t)}>{t}</Button>
                            ))}
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label>Grid Size</Label>
                        <RadioGroup defaultValue={String(gridSize)} onValueChange={(v) => setGridSize(Number(v))} className="flex gap-4">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="4" id="4x4" /><Label htmlFor="4x4">4x4 (8 pairs)</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="6" id="6x6" /><Label htmlFor="6x6">6x6 (18 pairs)</Label></div>
                        </RadioGroup>
                         <p className="text-xs text-muted-foreground">Note: 6x6 grid requires generating 18 images and may take a while.</p>
                    </div>
                    <Button onClick={createGameBoard} disabled={isLoading} className="w-full">
                        {isLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Generating Game...</> : "Start Game"}
                    </Button>
                </CardContent>
            </Card>
        );
    }
    
    return (
        <div className="flex flex-col items-center gap-4 w-full">
             <div className="flex justify-between items-center w-full max-w-2xl px-2">
                <div className="font-mono text-lg">Moves: <span className="font-bold">{moves}</span></div>
                <div className="flex gap-2">
                    <Button onClick={() => setIsGameStarted(false)} variant="outline">Change Setup</Button>
                    <Button onClick={createGameBoard} disabled={isLoading}>{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <RefreshCw className="mr-2 h-4 w-4" />}New Game</Button>
                </div>
            </div>
            <div 
                className="relative grid gap-2 md:gap-4 p-2 md:p-4 bg-muted/50 rounded-lg"
                style={{
                    gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                    width: 'clamp(320px, 90vw, 700px)',
                }}
            >
                <AnimatePresence>
                {isGameOver && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 rounded-lg gap-4"
                    >
                        <CheckCircle className="w-16 h-16 text-green-400" />
                        <h2 className="text-3xl md:text-4xl font-bold text-white">You Won!</h2>
                        <p className="text-white/80 text-lg">Completed in {moves} moves.</p>
                        <Button onClick={createGameBoard} disabled={isLoading}>Play Again with Same Theme</Button>
                    </motion.div>
                )}
                </AnimatePresence>

                {cards.map((card, index) => (
                    <div key={card.id} className="relative aspect-square" style={{ perspective: '1000px' }} onClick={() => handleCardClick(index)}>
                        <motion.div
                            className="relative w-full h-full"
                            style={{ transformStyle: 'preserve-3d' }}
                            animate={{ rotateY: card.isFlipped ? 180 : 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            {/* Card Back */}
                            <div className="absolute w-full h-full bg-primary rounded-md flex items-center justify-center cursor-pointer shadow-md" style={{ backfaceVisibility: 'hidden' }}>
                                <BrainCircuit className="w-1/2 h-1/2 text-primary-foreground/50"/>
                            </div>
                            {/* Card Front */}
                            <div className={cn(
                                "absolute w-full h-full bg-card rounded-md flex items-center justify-center shadow-md p-2",
                                card.isMatched && "ring-2 ring-green-500"
                            )} style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                                <Image src={card.imageSrc} alt={`Card ${card.pairId}`} layout="fill" objectFit="contain" className="p-1"/>
                            </div>
                        </motion.div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default MemoryMatch;
