
"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCw, User, Cpu } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Player = 0 | 1; // 0 is Player 1 (bottom), 1 is Player 2 (CPU, top)

const PLAYER_1_STORE = 6;
const PLAYER_2_STORE = 13;
const INITIAL_STONES = 4;
const INITIAL_BOARD = [
    INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, 0,
    INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, INITIAL_STONES, 0
];

// Component for a single stone with a random-ish but deterministic position
const Stone = ({ index, pitStones }: { index: number, pitStones: number }) => {
    // Generate pseudo-random but stable positions based on index
    const angle = (index * 137.5) % 360; // Golden angle for distribution
    const radius = Math.sqrt(index / pitStones) * 50; // Increased radius for better spread
    const x = Math.cos(angle * (Math.PI / 180)) * radius;
    const y = Math.sin(angle * (Math.PI / 180)) * radius;
    const colors = ['bg-sky-300', 'bg-rose-300', 'bg-amber-300', 'bg-emerald-300', 'bg-violet-300'];
    const color = colors[index % colors.length];

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ duration: 0.3 }}
            className={cn("absolute h-5 w-5 rounded-full border-2 border-black/20", color)} // Increased size
            style={{
                top: `calc(50% + ${y}px - 10px)`,
                left: `calc(50% + ${x}px - 10px)`
            }}
        />
    );
};


const Mancala = () => {
    const [board, setBoard] = useState(INITIAL_BOARD);
    const [currentPlayer, setCurrentPlayer] = useState<Player>(0);
    const [message, setMessage] = useState("Player 1's Turn");
    const [isGameOver, setIsGameOver] = useState(false);
    const [isCpuThinking, setIsCpuThinking] = useState(false);
    const [scores, setScores] = useState({ player1: 0, cpu: 0 });

    // Load and save scores from/to localStorage
    useEffect(() => {
        try {
            const savedScores = localStorage.getItem('mancalaScores');
            if (savedScores) {
                setScores(JSON.parse(savedScores));
            }
        } catch (error) {
            console.error("Could not load scores from localStorage", error);
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('mancalaScores', JSON.stringify(scores));
        } catch (error) {
            console.error("Could not save scores to localStorage", error);
        }
    }, [scores]);

    const checkGameOver = useCallback((currentBoard: number[]) => {
        const player1PitsTotal = currentBoard.slice(0, 6).reduce((a, b) => a + b, 0);
        const player2PitsTotal = currentBoard.slice(7, 13).reduce((a, b) => a + b, 0);

        if (player1PitsTotal === 0 || player2PitsTotal === 0) {
            const finalBoard = [...currentBoard];
            const p1Remaining = finalBoard.slice(0, 6).reduce((a, b) => a + b, 0);
            const p2Remaining = finalBoard.slice(7, 13).reduce((a, b) => a + b, 0);

            // Clear pits
            for (let i = 0; i < 6; i++) finalBoard[i] = 0;
            for (let i = 7; i < 13; i++) finalBoard[i] = 0;

            finalBoard[PLAYER_1_STORE] += p1Remaining;
            finalBoard[PLAYER_2_STORE] += p2Remaining;

            setBoard(finalBoard);
            setIsGameOver(true);
            
            const p1Score = finalBoard[PLAYER_1_STORE];
            const p2Score = finalBoard[PLAYER_2_STORE];

            if (p1Score > p2Score) {
                setMessage("Player 1 Wins!");
                setScores(prev => ({ ...prev, player1: prev.player1 + 1 }));
            } else if (p2Score > p1Score) {
                setMessage("CPU Wins!");
                setScores(prev => ({ ...prev, cpu: prev.cpu + 1 }));
            } else {
                setMessage("It's a Draw!");
            }
            return true;
        }
        return false;
    }, []);

    const handlePitClick = useCallback((pitIndex: number) => {
        if (isGameOver || isCpuThinking) return;
        
        const isPlayer1 = currentPlayer === 0;
        if ((isPlayer1 && (pitIndex > 5 || pitIndex < 0)) ||
            (!isPlayer1 && (pitIndex > 12 || pitIndex < 7))) {
            return;
        }
        if (board[pitIndex] === 0) return;

        let newBoard = [...board];
        let stonesToSow = newBoard[pitIndex];
        newBoard[pitIndex] = 0;

        let currentIndex = pitIndex;
        while (stonesToSow > 0) {
            currentIndex = (currentIndex + 1) % 14;
            if ((isPlayer1 && currentIndex === PLAYER_2_STORE) ||
                (!isPlayer1 && currentIndex === PLAYER_1_STORE)) {
                continue;
            }
            newBoard[currentIndex]++;
            stonesToSow--;
        }

        const lastStoneIsOnPlayer1Side = currentIndex >= 0 && currentIndex < 6;
        const lastStoneIsOnPlayer2Side = currentIndex >= 7 && currentIndex < 13;
        
        if (isPlayer1 && lastStoneIsOnPlayer1Side && newBoard[currentIndex] === 1) {
            const oppositeIndex = 12 - currentIndex;
            if (newBoard[oppositeIndex] > 0) {
                newBoard[PLAYER_1_STORE] += newBoard[oppositeIndex] + 1;
                newBoard[oppositeIndex] = 0;
                newBoard[currentIndex] = 0;
            }
        } else if (!isPlayer1 && lastStoneIsOnPlayer2Side && newBoard[currentIndex] === 1) {
            const oppositeIndex = 12 - currentIndex;
            if (newBoard[oppositeIndex] > 0) {
                newBoard[PLAYER_2_STORE] += newBoard[oppositeIndex] + 1;
                newBoard[oppositeIndex] = 0;
                newBoard[currentIndex] = 0;
            }
        }
        
        setBoard(newBoard);

        if (checkGameOver(newBoard)) return;

        const lastStoneInPlayer1Store = isPlayer1 && currentIndex === PLAYER_1_STORE;
        const lastStoneInPlayer2Store = !isPlayer1 && currentIndex === PLAYER_2_STORE;

        if (lastStoneInPlayer1Store || lastStoneInPlayer2Store) {
            setMessage(currentPlayer === 0 ? "Player 1 gets another turn!" : "CPU gets another turn!");
            if (currentPlayer === 1) {
                setIsCpuThinking(true);
            }
        } else {
            const newPlayer = currentPlayer === 0 ? 1 : 0;
            setCurrentPlayer(newPlayer);
            setMessage(newPlayer === 0 ? "Player 1's Turn" : "CPU's Turn");
             if (newPlayer === 1) {
                setIsCpuThinking(true);
            }
        }

    }, [board, currentPlayer, isGameOver, checkGameOver, isCpuThinking]);
    
    useEffect(() => {
        if (currentPlayer === 1 && !isGameOver && isCpuThinking) {
            const timer = setTimeout(() => {
                let bestMove = -1;
                let maxStones = -1;

                for (let i = 7; i < 13; i++) {
                    if (board[i] === 0) continue;
                    if ((board[i] % 13) === (13 - i)) {
                        bestMove = i;
                        break;
                    }
                }
                
                if (bestMove === -1) {
                    for (let i = 7; i < 13; i++) {
                        if (board[i] > maxStones) {
                            maxStones = board[i];
                            bestMove = i;
                        }
                    }
                }
                
                const availableMoves = board.slice(7, 13).map((stones, index) => stones > 0 ? index + 7 : -1).filter(i => i !== -1);
                if(bestMove === -1 && availableMoves.length > 0) {
                    bestMove = availableMoves[0];
                }

                setIsCpuThinking(false);
                if (bestMove !== -1) {
                    handlePitClick(bestMove);
                }
            }, 1000); 
            return () => clearTimeout(timer);
        }
    }, [currentPlayer, board, isGameOver, handlePitClick, isCpuThinking]);

    const resetGame = (fullReset = false) => {
        setBoard(INITIAL_BOARD);
        setCurrentPlayer(0);
        setMessage("Player 1's Turn");
        setIsGameOver(false);
        setIsCpuThinking(false);
        if (fullReset) {
            setScores({ player1: 0, cpu: 0 });
        }
    };

    const renderPit = (pitIndex: number, isStore: boolean) => {
        const stones = board[pitIndex];
        const isPlayer1Pit = pitIndex <= 5;
        const isPlayer2Pit = pitIndex >= 7 && pitIndex <= 12;
        const isPlayer1Turn = currentPlayer === 0;
        const isClickable = !isStore && ((isPlayer1Turn && isPlayer1Pit) || (!isPlayer1Turn && isPlayer2Pit)) && stones > 0 && !isCpuThinking;

        return (
            <div
                key={pitIndex}
                className={cn(
                    "relative flex items-center justify-center bg-amber-900/60 border-4 border-amber-900/80 shadow-inner",
                    isStore ? "rounded-3xl col-span-1 row-span-2 min-h-[220px]" : "rounded-full aspect-square",
                    isClickable && "cursor-pointer hover:border-amber-500/80 transition-colors",
                    (isPlayer1Turn && isPlayer1Pit) && "bg-amber-800/50",
                    (!isPlayer1Turn && isPlayer2Pit) && "bg-amber-800/50"
                )}
                onClick={() => isClickable && handlePitClick(pitIndex)}
            >
                <AnimatePresence>
                    {Array.from({ length: stones }).map((_, i) => (
                        <Stone key={i} index={i} pitStones={stones} />
                    ))}
                </AnimatePresence>

                <span className={cn(
                    "absolute text-3xl font-bold text-white opacity-60 transition-opacity",
                    stones > 0 && 'opacity-0'
                )}>
                    {stones}
                </span>
            </div>
        );
    };

    const player1Pits = board.slice(0, 6).map((_, i) => renderPit(i, false));
    const player2Pits = board.slice(7, 13).reverse().map((_, i) => renderPit(12 - i, false));

    return (
        <div className="flex flex-col items-center gap-6 p-4 bg-amber-800/40 rounded-lg">
             <AlertDialog open={isGameOver} onOpenChange={setIsGameOver}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Game Over!</AlertDialogTitle>
                        <AlertDialogDescription>
                            {message}
                            <div className="flex justify-around text-lg font-bold mt-4">
                                <span>Player 1: {board[PLAYER_1_STORE]}</span>
                                <span>CPU: {board[PLAYER_2_STORE]}</span>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => resetGame()}>Play Again</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-center text-primary text-2xl">Scoreboard</CardTitle>
                </CardHeader>
                <CardContent>
                     <div className="flex justify-around text-xl font-bold">
                        <div className="text-center">
                            <p className="flex items-center justify-center gap-2 text-blue-500"><User /> You</p>
                            <p className="text-2xl">{scores.player1}</p>
                        </div>
                        <div className="text-center">
                            <p className="flex items-center justify-center gap-2 text-red-500"><Cpu /> CPU</p>
                            <p className="text-2xl">{scores.cpu}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="flex justify-between w-full max-w-2xl items-center px-4">
                 <div className={cn("flex items-center gap-2 p-2 rounded-lg transition-all", currentPlayer === 1 && "bg-primary text-primary-foreground shadow-lg")}>
                    <Cpu />
                    <span className="font-bold">CPU</span>
                </div>
                 <div className="text-center">
                    <h3 className="text-xl font-bold">{isCpuThinking ? "CPU is thinking..." : message}</h3>
                </div>
                <div className={cn("flex items-center gap-2 p-2 rounded-lg transition-all", currentPlayer === 0 && "bg-primary text-primary-foreground shadow-lg")}>
                    <User />
                    <span className="font-bold">Player 1</span>
                </div>
            </div>

            <div className="w-full max-w-5xl p-4 bg-amber-800 border-8 border-amber-900 rounded-full shadow-2xl">
                <div className="grid grid-cols-8 grid-rows-2 gap-6 items-center">
                    {renderPit(PLAYER_2_STORE, true)}
                    <div className="col-span-6 grid grid-cols-6 gap-6">
                        {player2Pits}
                        {player1Pits}
                    </div>
                    {renderPit(PLAYER_1_STORE, true)}
                </div>
            </div>

            <div className="flex gap-4">
                <Button onClick={() => resetGame()} variant="outline">
                    <RotateCw className="mr-2" />
                    New Game
                </Button>
                <Button onClick={() => resetGame(true)} variant="outline">
                    Reset Score
                </Button>
            </div>
        </div>
    );
};

export default Mancala;

    