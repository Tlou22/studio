"use client";

import { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Award, Puzzle, RefreshCw } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

type PuzzleType = 'number' | 'image';
type GridSize = 3 | 4;

interface SlidingPuzzleProps {
    imageSrc: string;
}

const SlidingPuzzle = ({ imageSrc }: SlidingPuzzleProps) => {
    const [gridSize, setGridSize] = useState<GridSize>(3);
    const [puzzleType, setPuzzleType] = useState<PuzzleType>('number');
    const [tiles, setTiles] = useState<number[]>([]);
    const [moves, setMoves] = useState(0);
    const [isSolved, setIsSolved] = useState(false);
    const [gameStarted, setGameStarted] = useState(false);

    const tileCount = useMemo(() => gridSize * gridSize, [gridSize]);
    const emptyTileIndex = useMemo(() => tiles.indexOf(tileCount - 1), [tiles, tileCount]);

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
            if (emptyRowFromBottom % 2 === 0) {
                return inversions % 2 === 1;
            } else {
                return inversions % 2 === 0;
            }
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

    const checkSolved = useCallback((currentTiles: number[]) => {
        for (let i = 0; i < tileCount; i++) {
            if (currentTiles[i] !== i) return false;
        }
        return true;
    }, [tileCount]);

    const handleTileClick = useCallback((index: number) => {
        if (isSolved) return;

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

            if (checkSolved(newTiles)) {
                setIsSolved(true);
            }
        }
    }, [isSolved, emptyTileIndex, gridSize, tiles, checkSolved]);

    const startGame = () => {
        setGameStarted(true);
    };

    useEffect(() => {
        if (gameStarted) {
            shuffleTiles();
        }
    }, [gridSize, puzzleType, gameStarted, shuffleTiles]);

    const renderTile = (tileValue: number, index: number) => {
        const isEmpty = tileValue === tileCount - 1;
        const tileStyle: React.CSSProperties = {};
        
        if (puzzleType === 'image' && !isEmpty) {
            const solvedRow = Math.floor(tileValue / gridSize);
            const solvedCol = tileValue % gridSize;
            
            tileStyle.backgroundImage = `url(${imageSrc})`;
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
                    "relative flex items-center justify-center font-bold text-2xl md:text-4xl rounded-md shadow-md select-none",
                    "aspect-square",
                    isEmpty ? "bg-muted/50 cursor-default" : "bg-card cursor-pointer",
                    puzzleType === 'number' && !isEmpty && "text-primary-foreground bg-primary",
                    puzzleType === 'image' && !isEmpty && "border border-background/20"
                )}
                onClick={() => handleTileClick(index)}
                style={tileStyle}
            >
                {puzzleType === 'number' && !isEmpty && <span>{tileValue + 1}</span>}
            </motion.div>
        );
    };
    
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
                        <RadioGroup defaultValue={puzzleType} onValueChange={(v) => setPuzzleType(v as PuzzleType)} className="flex gap-4">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="number" id="number" /><Label htmlFor="number">Numbers</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="image" id="image" /><Label htmlFor="image">Image</Label></div>
                        </RadioGroup>
                    </div>
                     <div className="space-y-4">
                        <Label>Grid Size</Label>
                         <RadioGroup defaultValue={String(gridSize)} onValueChange={(v) => setGridSize(Number(v) as GridSize)} className="flex gap-4">
                            <div className="flex items-center space-x-2"><RadioGroupItem value="3" id="3x3" /><Label htmlFor="3x3">8-Puzzle (3x3)</Label></div>
                            <div className="flex items-center space-x-2"><RadioGroupItem value="4" id="4x4" /><Label htmlFor="4x4">15-Puzzle (4x4)</Label></div>
                        </RadioGroup>
                    </div>
                    <Button onClick={startGame} className="w-full">
                        <Puzzle className="mr-2 h-4 w-4" /> Start Game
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
                    <Button onClick={shuffleTiles}><RefreshCw className="mr-2 h-4 w-4" />New Game</Button>
                </div>
            </div>
            <div
                className="relative grid bg-muted p-2 rounded-lg shadow-inner"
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
            {puzzleType === 'image' && (
                <div className="mt-4">
                    <p className="text-sm text-muted-foreground mb-2">Reference Image:</p>
                    <img src={imageSrc} alt="Reference Puzzle" className="w-32 h-32 rounded-md shadow-lg" />
                </div>
            )}
        </div>
    );
};

export default SlidingPuzzle;
