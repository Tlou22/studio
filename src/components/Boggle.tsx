
'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { generateBoggleGame } from '@/ai/flows/generate-boggle-game-flow';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, RefreshCw, Gamepad2, AlertTriangle, Clock, Trophy, BookOpen, Eraser } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { ScrollArea } from './ui/scroll-area';
import { Progress } from './ui/progress';

type GameState = 'setup' | 'loading' | 'playing' | 'results';

const Boggle = () => {
    const { toast } = useToast();
    const [gameState, setGameState] = useState<GameState>('setup');
    const [gridSize, setGridSize] = useState(4);
    const [gameDuration, setGameDuration] = useState(180); // 3 minutes in seconds
    const [board, setBoard] = useState<string[][]>([]);
    const [allWords, setAllWords] = useState<string[]>([]);
    const [foundWords, setFoundWords] = useState<string[]>([]);
    
    const [isSelecting, setIsSelecting] = useState(false);
    const [currentPath, setCurrentPath] = useState<number[]>([]);
    const [currentWordDisplay, setCurrentWordDisplay] = useState('');

    const [score, setScore] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [timeLeft, setTimeLeft] = useState(gameDuration);

    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const startGame = useCallback(async () => {
        setGameState('loading');
        setError(null);
        setFoundWords([]);
        setScore(0);
        
        try {
            const { board: newBoard, allWords: newAllWords } = await generateBoggleGame({ gridSize });
            setBoard(newBoard);
            setAllWords(newAllWords);
            setTimeLeft(gameDuration);
            setGameState('playing');
        } catch (e: any) {
            console.error(e);
            setError(e.message || "Failed to start the game. The AI might be busy. Please try again.");
            setGameState('setup');
        }
    }, [gridSize, gameDuration]);

    useEffect(() => {
        if (gameState === 'playing') {
            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        clearInterval(timerRef.current!);
                        setGameState('results');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [gameState]);

    const getScoreForWord = (word: string): number => {
        const len = word.length;
        if (len < 3) return 0;
        if (len <= 4) return 1;
        if (len === 5) return 2;
        if (len === 6) return 3;
        if (len === 7) return 5;
        return 11;
    };

    const submitWord = (word: string) => {
        if (word.length < 3) {
            toast({ variant: 'destructive', title: 'Too short!', description: 'Words must be at least 3 letters long.' });
            return;
        }

        if (foundWords.includes(word)) {
            toast({ variant: 'destructive', title: 'Already Found!', description: 'You have already found this word.' });
        } else if (allWords.includes(word)) {
            const wordScore = getScoreForWord(word);
            setFoundWords(prev => [word, ...prev]);
            setScore(prev => prev + wordScore);
            toast({ variant: 'success', title: `+${wordScore} Points!`, description: `You found "${word}"` });
        } else {
            toast({ variant: 'destructive', title: 'Not a valid word', description: 'That word is not on the board or is not a valid word.' });
        }
    }
    
    const clearSelection = () => {
        setCurrentPath([]);
        setCurrentWordDisplay('');
    };

    const handleInteractionStart = (index: number) => {
        setIsSelecting(true);
        clearSelection();
        setCurrentPath([index]);
        const letter = board.flat()[index];
        setCurrentWordDisplay(letter === 'Q' ? 'QU' : letter);
    };

    const handleInteractionMove = (index: number) => {
        if (!isSelecting || currentPath.includes(index)) return;

        const lastIndex = currentPath[currentPath.length - 1];
        const lastRow = Math.floor(lastIndex / gridSize);
        const lastCol = lastIndex % gridSize;
        const newRow = Math.floor(index / gridSize);
        const newCol = index % gridSize;

        const isAdjacent = Math.abs(lastRow - newRow) <= 1 && Math.abs(lastCol - newCol) <= 1;

        if (isAdjacent) {
            setCurrentPath([...currentPath, index]);
            const newLetter = board.flat()[index];
            setCurrentWordDisplay(prev => prev + (newLetter === 'Q' ? 'QU' : newLetter));
        }
    };

    const handleInteractionEnd = () => {
        if (!isSelecting) return;
        setIsSelecting(false);
        if (currentWordDisplay) {
            submitWord(currentWordDisplay);
        }
        clearSelection();
    };

    // Mouse event handlers
    const onMouseDown = (index: number) => handleInteractionStart(index);
    const onMouseEnter = (index: number) => handleInteractionMove(index);
    const onMouseUp = () => handleInteractionEnd();
    
    // Touch event handlers
    const onTouchStart = (e: React.TouchEvent, index: number) => {
        e.preventDefault();
        handleInteractionStart(index);
    };
    const onTouchMove = (e: React.TouchEvent) => {
        e.preventDefault();
        const touch = e.touches[0];
        const element = document.elementFromPoint(touch.clientX, touch.clientY);
        if (element && element.getAttribute('data-tile-index')) {
            const index = parseInt(element.getAttribute('data-tile-index')!, 10);
            handleInteractionMove(index);
        }
    };
    const onTouchEnd = () => handleInteractionEnd();

    const renderSetup = () => (
        <Card className="w-full max-w-md">
            <CardContent className="p-6 space-y-6">
                <div className="text-center">
                    <h3 className="text-xl font-semibold">Boggle Setup</h3>
                    <p className="text-muted-foreground">Configure your game</p>
                </div>
                {error && <Alert variant="destructive"><AlertTriangle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription></Alert>}
                <div className="space-y-2">
                    <Label>Grid Size</Label>
                    <RadioGroup defaultValue={String(gridSize)} onValueChange={v => setGridSize(Number(v))} className="flex gap-4"><div className="flex items-center space-x-2"><RadioGroupItem value="4" id="4x4" /><Label htmlFor="4x4">4x4</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="5" id="5x5" /><Label htmlFor="5x5">5x5</Label></div></RadioGroup>
                </div>
                <div className="space-y-2">
                    <Label>Game Duration</Label>
                    <RadioGroup defaultValue={String(gameDuration)} onValueChange={v => setGameDuration(Number(v))} className="flex gap-4"><div className="flex items-center space-x-2"><RadioGroupItem value="120" id="2min" /><Label htmlFor="2min">2 min</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="180" id="3min" /><Label htmlFor="3min">3 min</Label></div><div className="flex items-center space-x-2"><RadioGroupItem value="300" id="5min" /><Label htmlFor="5min">5 min</Label></div></RadioGroup>
                </div>
                <Button onClick={startGame} className="w-full"><Gamepad2 className="mr-2 h-4 w-4" /> Start Game</Button>
            </CardContent>
        </Card>
    );

    const renderLoading = () => (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
            <p className="text-lg text-muted-foreground">AI is building your Boggle board...</p>
        </div>
    );
    
    const renderGame = () => (
        <div 
            className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full"
            onMouseUp={onMouseUp}
            onTouchEnd={onTouchEnd}
            onMouseLeave={onMouseUp} // End selection if mouse leaves the grid
        >
            {/* Left/Top: Game Board */}
            <div className="md:col-span-2 space-y-4">
                <div className="h-10 px-3 py-2 border rounded-md bg-muted flex items-center justify-center text-2xl font-bold tracking-widest min-h-[44px]">
                    {currentWordDisplay}
                </div>
                <div
                    className="grid gap-2 p-2 bg-muted rounded-lg"
                    style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
                    onTouchMove={onTouchMove}
                >
                    {board.flat().map((letter, index) => (
                        <div 
                            key={index}
                            data-tile-index={index}
                            className={cn(
                                "aspect-square border rounded-md flex items-center justify-center text-3xl md:text-4xl font-bold shadow-sm cursor-pointer transition-colors",
                                currentPath.includes(index) ? "bg-primary text-primary-foreground" : "bg-card text-primary"
                            )}
                            onMouseDown={() => onMouseDown(index)}
                            onMouseEnter={() => onMouseEnter(index)}
                            onTouchStart={(e) => onTouchStart(e, index)}
                        >
                            {letter === 'Q' ? 'Qu' : letter}
                        </div>
                    ))}
                </div>
                 <Button onClick={clearSelection} variant="outline" className="w-full">
                    <Eraser className="mr-2 h-4 w-4"/> Clear Selection
                </Button>
            </div>
            {/* Right/Bottom: Info & Found Words */}
            <div className="space-y-4">
                <Card>
                    <CardHeader className="p-4">
                        <CardTitle className="flex justify-between items-center text-lg">
                            <span className="flex items-center gap-2"><Clock className="h-5 w-5"/> Time Left</span>
                            <span className="font-mono">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 pt-0"><Progress value={(timeLeft/gameDuration)*100} /></CardContent>
                </Card>
                <Card>
                    <CardHeader className="p-4"><CardTitle className="text-lg flex items-center gap-2"><Trophy className="h-5 w-5"/>Score: {score}</CardTitle></CardHeader>
                </Card>
                <Card className="flex flex-col">
                    <CardHeader className="p-4"><CardTitle className="text-lg">Found Words ({foundWords.length})</CardTitle></CardHeader>
                    <CardContent className="p-4 pt-0 flex-grow min-h-0"><ScrollArea className="h-48 pr-4"><div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-sm">{foundWords.map(word => <p key={word}>{word}</p>)}</div></ScrollArea></CardContent>
                </Card>
            </div>
        </div>
    );
    
    const renderResults = () => {
        const missedWords = allWords.filter(word => !foundWords.includes(word));
        return (
            <div className="w-full max-w-4xl">
                 <Card className="text-center">
                    <CardHeader><CardTitle className="text-3xl">Time's Up!</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-xl">You found <span className="font-bold text-primary">{foundWords.length}</span> words for a total of <span className="font-bold text-primary">{score}</span> points!</p>
                        <p className="text-muted-foreground">There were a total of {allWords.length} possible words.</p>
                        <div className="flex justify-center gap-4">
                            <Button onClick={startGame}><RefreshCw className="mr-2 h-4 w-4"/>Play Again</Button>
                            <Button variant="outline" onClick={() => setGameState('setup')}>Change Settings</Button>
                        </div>
                    </CardContent>
                </Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Trophy className="h-5 w-5 text-green-500"/>Your Words ({foundWords.length})</CardTitle></CardHeader>
                        <CardContent><ScrollArea className="h-64 pr-4"><div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 font-mono">{foundWords.sort().map(word => <p key={word}>{word}</p>)}</div></ScrollArea></CardContent>
                    </Card>
                     <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="h-5 w-5 text-red-500"/>Missed Words ({missedWords.length})</CardTitle></CardHeader>
                        <CardContent><ScrollArea className="h-64 pr-4"><div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 font-mono text-muted-foreground">{missedWords.sort().map(word => <p key={word}>{word}</p>)}</div></ScrollArea></CardContent>
                    </Card>
                </div>
            </div>
        )
    };

    return (
        <div className="w-full">
            {gameState === 'setup' && renderSetup()}
            {gameState === 'loading' && renderLoading()}
            {gameState === 'playing' && renderGame()}
            {gameState === 'results' && renderResults()}
        </div>
    );
};

export default Boggle;
