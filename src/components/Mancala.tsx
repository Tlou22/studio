"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCw, User, Cpu } from 'lucide-react';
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
    const radius = Math.sqrt(index / pitStones) * 40;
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
            className={cn("absolute h-4 w-4 rounded-full border-2 border-black/20", color)}
            style={{
                top: `calc(50% + ${y}px - 8px)`,
                left: `calc(50% + ${x}px - 8px)`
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

    const checkGameOver = useCallback((currentBoard: number[]) => {
        const player1Pits = currentBoard.slice(0, 6).reduce((a, b) => a + b, 0);
        const player2Pits = currentBoard.slice(7, 12).reduce((a, b) => a + b, 0);

        if (player1Pits === 0 || player2Pits === 0) {
            const finalBoard = [...currentBoard];
            const p1Remaining = finalBoard.slice(0, 6).reduce((a, b) => a + b, 0);
            const p2Remaining = finalBoard.slice(7, 12).reduce((a, b) => a + b, 0);

            // Clear pits
            for (let i = 0; i < 6; i++) finalBoard[i] = 0;
            for (let i = 7; i < 13; i++) finalBoard[i] = 0;

            finalBoard[PLAYER_1_STORE] += p1Remaining;
            finalBoard[PLAYER_2_STORE] += p2Remaining;

            setBoard(finalBoard);
            setIsGameOver(true);
            
            const p1Score = finalBoard[PLAYER_1_STORE];
            const p2Score = finalBoard[PLAYER_2_STORE];

            if (p1Score > p2Score) setMessage("Player 1 Wins!");
            else if (p2Score > p1Score) setMessage("CPU Wins!");
            else setMessage("It's a Draw!");
            return true;
        }
        return false;
    }, []);

    const handlePitClick = useCallback((pitIndex: number) => {
        if (isGameOver || isCpuThinking) return;
        
        // Validate move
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
            // Skip opponent's store
            if ((isPlayer1 && currentIndex === PLAYER_2_STORE) ||
                (!isPlayer1 && currentIndex === PLAYER_1_STORE)) {
                continue;
            }
            newBoard[currentIndex]++;
            stonesToSow--;
        }

        // Apply rules based on last stone's position
        const lastStoneIsOnPlayer1Side = currentIndex >= 0 && currentIndex < 6;
        const lastStoneIsOnPlayer2Side = currentIndex >= 7 && currentIndex < 13;
        
        // Capture rule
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

        // Check for another turn
        const lastStoneInPlayer1Store = isPlayer1 && currentIndex === PLAYER_1_STORE;
        const lastStoneInPlayer2Store = !isPlayer1 && currentIndex === PLAYER_2_STORE;

        if (lastStoneInPlayer1Store || lastStoneInPlayer2Store) {
            setMessage(currentPlayer === 0 ? "Player 1 gets another turn!" : "CPU gets another turn!");
            // It's still the same player's turn, if it's CPU, trigger its next move.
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
    
    // CPU Logic
    useEffect(() => {
        if (currentPlayer === 1 && !isGameOver && isCpuThinking) {
            const timer = setTimeout(() => {
                // Simple CPU: find the best move that gives another turn or a capture
                let bestMove = -1;
                let maxStones = -1;

                // Find a move that lands in the store
                for (let i = 7; i < 13; i++) {
                    if (board[i] === 0) continue;
                    if ((board[i] % 13) === (13 - i)) {
                        bestMove = i;
                        break;
                    }
                }
                
                // If no "go again" move, pick the one with the most stones
                if (bestMove === -1) {
                    for (let i = 7; i < 13; i++) {
                        if (board[i] > maxStones) {
                            maxStones = board[i];
                            bestMove = i;
                        }
                    }
                }
                
                // If all pits are empty, this won't happen because of game over check, but as a fallback.
                const availableMoves = board.slice(7, 13).map((stones, index) => stones > 0 ? index + 7 : -1).filter(i => i !== -1);
                if(bestMove === -1 && availableMoves.length > 0) {
                    bestMove = availableMoves[0];
                }

                setIsCpuThinking(false);
                if (bestMove !== -1) {
                    handlePitClick(bestMove);
                }
            }, 1000); // Simulate thinking
            return () => clearTimeout(timer);
        }
    }, [currentPlayer, board, isGameOver, handlePitClick, isCpuThinking]);

    const resetGame = () => {
        setBoard(INITIAL_BOARD);
        setCurrentPlayer(0);
        setMessage("Player 1's Turn");
        setIsGameOver(false);
        setIsCpuThinking(false);
    };

    const renderPit = (pitIndex: number, isStore: boolean) => {
        const stones = board[pitIndex];
        const isPlayer1 = pitIndex <= 6;
        const isPlayer1Turn = currentPlayer === 0;
        const isClickable = !isStore && ((isPlayer1Turn && isPlayer1) || (!isPlayer1Turn && !isPlayer1)) && stones > 0 && !isCpuThinking;

        return (
            <div
                key={pitIndex}
                className={cn(
                    "relative flex items-center justify-center bg-amber-900/60 border-4 border-amber-900/80 shadow-inner",
                    isStore ? "rounded-3xl col-span-1 row-span-2" : "rounded-full aspect-square",
                    isClickable && "cursor-pointer hover:border-amber-500/80 transition-colors",
                    (isPlayer1Turn && pitIndex <= 5) && "bg-amber-800/50",
                    (!isPlayer1Turn && pitIndex >= 7 && pitIndex <= 12) && "bg-amber-800/50"
                )}
                onClick={() => isClickable && handlePitClick(pitIndex)}
            >
                <AnimatePresence>
                    {Array.from({ length: stones }).map((_, i) => (
                        <Stone key={i} index={i} pitStones={stones} />
                    ))}
                </AnimatePresence>

                <span className={cn(
                    "absolute text-2xl font-bold text-white opacity-60 transition-opacity",
                    stones > 0 && 'opacity-0' // hide count if stones are visible
                )}>
                    {stones}
                </span>
            </div>
        );
    };

    const player1Pits = board.slice(0, 6).map((_, i) => renderPit(i, false));
    const player2Pits = board.slice(7, 13).reverse().map((_, i) => renderPit(12 - i, false));

    return (
        <div className="flex flex-col items-center gap-4 p-4 bg-amber-800/40 rounded-lg">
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
                        <AlertDialogAction onClick={resetGame}>Play Again</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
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

            <div className="w-full max-w-4xl p-4 bg-amber-800 border-8 border-amber-900 rounded-full shadow-2xl">
                <div className="grid grid-cols-8 grid-rows-2 gap-4 items-center">
                    {renderPit(PLAYER_2_STORE, true)}
                    <div className="col-span-6 grid grid-cols-6 gap-4">
                        {player2Pits}
                        {player1Pits}
                    </div>
                    {renderPit(PLAYER_1_STORE, true)}
                </div>
            </div>

            <Button onClick={resetGame} variant="outline">
                <RotateCw className="mr-2" />
                Reset Game
            </Button>
        </div>
    );
};

export default Mancala;
