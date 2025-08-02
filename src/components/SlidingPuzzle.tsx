
"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Award, Puzzle, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Input } from './ui/input';
import { generatePuzzleImage } from '@/ai/flows/generate-puzzle-image-flow';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

type PuzzleType = 'number' | 'image';
type GridSize = 3 | 4;

const MAX_DAILY_GENERATIONS = 3;

const SlidingPuzzle = () => {
    const [gridSize, setGridSize] = useState<GridSize>(3);
    const [puzzleType, setPuzzleType] = useState<PuzzleType>('number');
    const [tiles, setTiles] = useState<number[]>([]);
    const [moves, setMoves] = useState(0);
    const [isSolved, setIsSolved] = useState(false);
    const [gameStarted, setGameStarted] = useState(false);

    const [imageTheme, setImageTheme] = useState('A cute baby tiger');
    const [generatedImageSrc, setGeneratedImageSrc] = useState<string | null>(null);
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const { toast } = useToast();

    const [dailyGenerations, setDailyGenerations] = useState(0);

    const tileCount = useMemo(() => gridSize * gridSize, [gridSize]);

    useEffect(() => {
        try {
            const today = new Date().toISOString().split('T')[0];
            const storedDate = localStorage.getItem('puzzleLastGenDate');
            const storedCount = localStorage.getItem('puzzleGenCount');

            if (storedDate === today) {
                setDailyGenerations(Number(storedCount) || 0);
            } else {
                // New day, reset the count
                localStorage.setItem('puzzleLastGenDate', today);
                localStorage.setItem('puzzleGenCount', '0');
                setDailyGenerations(0);
            }
        } catch (error) {
            console.warn("Could not access localStorage for puzzle generation count.", error);
        }
    }, []);

    const isSolvable = useCallback((shuffledTiles: number[]): boolean => {
        let inversions = 0;
        const filteredTiles = shuffledTiles.filter(t => t !== tileCount - 1);
        for (let i = 0; i < filteredTiles.length; i++) {
            for (let j = i + 1; j < filteredTiles.length; j++) {
                if (filteredTiles[i] > filteredTiles[j]) {
                    inversions++;
                }
            }
        }

        if (gridSize % 2 === 1) { // Odd grid
            return inversions % 2 === 0;
        } else { // Even grid
            const emptyRow = Math.floor(shuffledTiles.indexOf(tileCount - 1) / gridSize);
            const emptyRowFromBottom = gridSize - emptyRow;
            return (emptyRowFromBottom % 2 === 0) ? (inversions % 2 === 1) : (inversions % 2 === 0);
        }
    }, [gridSize, tileCount]);

    const shuffleTiles = useCallback(() => {
        const solvedTiles = Array.from({ length: tileCount }, (_, i) => i);
        let shuffled;
        do {
            shuffled = [...solvedTiles].sort(() => Math.random() - 0.5);
        } while (!isSolvable(shuffled));
        
        setTiles(shuffled);
        setMoves(0);
        setIsSolved(false);
    }, [tileCount, isSolvable]);

    const handleTileClick = useCallback((index: number) => {
        if (isSolved) return;
        
        const emptyTileIndex = tiles.indexOf(tileCount - 1);

        const emptyRow = Math.floor(emptyTileIndex / gridSize);
        const emptyCol = emptyTileIndex % gridSize;
        const tileRow = Math.floor(index / gridSize);
        const tileCol = index % gridSize;

        const isAdjacent = (Math.abs(emptyRow - tileRow) + Math.abs(emptyCol - tileCol)) === 1;

        if (isAdjacent) {
            const newTiles = [...tiles];
            [newTiles[emptyTileIndex], newTiles[index]] = [newTiles[index], newTiles[emptyTileIndex]];
            
            setTiles(newTiles);
            setMoves(m => m + 1);

            if (newTiles.every((val, i) => val === i)) {
                setIsSolved(true);
            }
        }
    }, [tiles, gridSize, tileCount, isSolved]);
    
    useEffect(() => {
        if (gameStarted) {
            shuffleTiles();
        }
    }, [gameStarted, shuffleTiles]);
    
    const startGame = async () => {
        if (puzzleType === 'image') {
            if (dailyGenerations >= MAX_DAILY_GENERATIONS) {
                toast({ variant: 'destructive', title: 'Daily Limit Reached', description: 'You have used all your AI image generations for today.' });
                return;
            }
            if (!imageTheme.trim()) {
                toast({ variant: 'destructive', title: 'Theme is required', description: 'Please enter a theme for the AI to generate an image.' });
                return;
            }
            setIsGeneratingImage(true);
            try {
                const imageUrl = await generatePuzzleImage({ theme: imageTheme });
                setGeneratedImageSrc(imageUrl);

                const newCount = dailyGenerations + 1;
                setDailyGenerations(newCount);
                localStorage.setItem('puzzleGenCount', String(newCount));

                setGameStarted(true);
            } catch (error: any) {
                console.error("Image generation failed:", error);
                toast({ variant: 'destructive', title: 'Image Generation Failed', description: error.message || "Could not create the puzzle image." });
            } finally {
                setIsGeneratingImage(false);
            }
        } else {
            setGeneratedImageSrc(null);
            setGameStarted(true);
        }
    };

    const renderTile = (tileValue: number, index: number) => {
        const isEmpty = tileValue === tileCount - 1;
        const tileStyle: React.CSSProperties = {};
        
        if (puzzleType === 'image' && !isEmpty && generatedImageSrc) {
            const solvedRow = Math.floor(tileValue / gridSize);
            const solvedCol = tileValue % gridSize;
            
            tileStyle.backgroundImage = `url(${generatedImageSrc})`;
            tileStyle.backgroundSize = `${gridSize * 100}% ${gridSize * 100}%`;
            tileStyle.backgroundPosition = `${solvedCol * 100 / (gridSize - 1)}% ${solvedRow * 100 / (gridSize - 1)}%`;
        }

        return (
            <motion.div
                key={tileValue}
                layout
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className={cn(
                    "relative flex items-center justify-center font-bold text-4xl md:text-5xl rounded-lg shadow-lg select-none aspect-square transition-colors",
                    isEmpty 
                        ? "bg-muted cursor-default" 
                        : "bg-primary/20 text-primary-foreground border-2 border-primary/30 hover:border-primary/50 cursor-pointer",
                    puzzleType === 'image' && !isEmpty && "border-black/20 text-transparent" // hide number for image puzzle
                )}
                onClick={() => !isEmpty && handleTileClick(index)}
                style={tileStyle}
            >
                {puzzleType === 'number' && !isEmpty && <span>{tileValue + 1}</span>}
            </motion.div>
        );
    };
    
    const canGenerateImage = dailyGenerations < MAX_DAILY_GENERATIONS;

    if (!gameStarted) {
        return (
            <Card className="max-w-md mx-auto">
                <CardContent className="p-6 space-y-6">
                    <div className="text-center">
                        <h3 className="text-xl font-semibold">Sliding Puzzle Setup</h3>
                        <p className="text-muted-foreground">Choose your puzzle to begin</p>
                    </div>
                    <div className="space-y-4">
                        <Label>Puzzle Type</Label>
                        <RadioGroup value={puzzleType} onValueChange={(v) => setPuzzleType(v as PuzzleType)} className="flex gap-4">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="number" id="number" /><Label htmlFor="number">Numbers</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="image" id="image" /><Label htmlFor="image">AI Image</Label></div>
                        </RadioGroup>
                    </div>

                    {puzzleType === 'image' && (
                        <div className="space-y-2">
                            <Label htmlFor="image-theme">Image Theme</Label>
                            <Input 
                                id="image-theme"
                                placeholder="e.g., A majestic lion"
                                value={imageTheme}
                                onChange={(e) => setImageTheme(e.target.value)}
                                disabled={!canGenerateImage}
                            />
                             <p className={cn("text-xs", canGenerateImage ? "text-muted-foreground" : "text-destructive")}>
                                AI generations left today: {MAX_DAILY_GENERATIONS - dailyGenerations}
                            </p>
                            {!canGenerateImage && (
                                <Alert variant="destructive" className="mt-2">
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertTitle>Daily Limit Reached</AlertTitle>
                                    <AlertDescription>
                                        Please come back tomorrow to generate more images, or play the number puzzle.
                                    </AlertDescription>
                                </Alert>
                            )}
                        </div>
                    )}

                     <div className="space-y-4">
                        <Label>Grid Size</Label>
                         <RadioGroup value={String(gridSize)} onValueChange={(v) => setGridSize(Number(v) as GridSize)} className="flex gap-4">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="3" id="3x3" /><Label htmlFor="3x3">8-Puzzle (3x3)</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="4" id="4x4" /><Label htmlFor="4x4">15-Puzzle (4x4)</Label></div>
                        </RadioGroup>
                    </div>
                    <Button onClick={startGame} className="w-full" disabled={isGeneratingImage || (puzzleType === 'image' && !canGenerateImage)}>
                        {isGeneratingImage ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Puzzle className="mr-2 h-4 w-4" />}
                        {isGeneratingImage ? 'Generating Image...' : 'Start Game'}
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="flex justify-between items-center w-full max-w-lg">
                <div className="font-mono text-lg">Moves: <span className="font-bold">{moves}</span></div>
                <div className="flex gap-2">
                    <Button onClick={() => setGameStarted(false)} variant="outline">Change Puzzle</Button>
                    <Button onClick={() => gameStarted && shuffleTiles()}><RefreshCw className="mr-2 h-4 w-4" />New Game</Button>
                </div>
            </div>
            <div
                className="relative grid bg-muted/50 p-2 rounded-lg shadow-inner"
                style={{
                    gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                    gap: '8px',
                    width: 'clamp(300px, 90vw, 500px)',
                }}
            >
                <AnimatePresence>
                    {isSolved && (
                         <motion.div
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-10 rounded-lg"
                        >
                            <Award className="w-16 h-16 text-yellow-400" />
                            <h2 className="text-3xl font-bold text-white mt-2">You solved it!</h2>
                            <p className="text-white/80">Total moves: {moves}</p>
                        </motion.div>
                    )}
                </AnimatePresence>
                {tiles.map(renderTile)}
            </div>
            {puzzleType === 'image' && generatedImageSrc && (
                <div className="mt-4">
                    <p className="text-sm text-muted-foreground mb-2">Reference Image:</p>
                    <img src={generatedImageSrc} alt="Reference Puzzle" className="w-32 h-32 rounded-md shadow-lg" />
                </div>
            )}
        </div>
    );
};

export default SlidingPuzzle;
