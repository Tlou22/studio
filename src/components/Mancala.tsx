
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
const INITIAL_BOARD = Array(14).fill(INITIAL_STONES);
INITIAL_BOARD[PLAYER_1_STORE] = 0;
INITIAL_BOARD[PLAYER_2_STORE] = 0;

// Component for a single glossy stone
const Stone = ({ index, color }: { index: number; color: string; }) => {
    // A direct positioning grid to ensure stones are visible and spread out.
    const positions = [
        { top: '30%', left: '30%' }, // Top-left
        { top: '30%', left: '70%' }, // Top-right
        { top: '70%', left: '30%' }, // Bottom-left
        { top: '70%', left: '70%' }, // Bottom-right
        { top: '50%', left: '50%' }, // Center (for 5th stone)
        { top: '50%', left: '30%' }, // Left-middle (for 6th stone)
        { top: '50%', left: '70%' }, // Right-middle (for 7th stone)
        { top: '30%', left: '50%' }, // Top-middle (for 8th stone)
        { top: '70%', left: '50%' }, // Bottom-middle (for 9th stone)
    ];

    const pos = positions[index] || { top: '50%', left: '50%' }; // Fallback to center
    
    const stoneStyles: Record<string, React.CSSProperties> = {
        red: { background: 'radial-gradient(circle at 65% 35%, hsl(0, 100%, 85%), hsl(0, 70%, 40%))' },
        green: { background: 'radial-gradient(circle at 65% 35%, hsl(120, 100%, 85%), hsl(120, 70%, 30%))' },
        blue: { background: 'radial-gradient(circle at 65% 35%, hsl(210, 100%, 85%), hsl(210, 70%, 35%))' },
        purple: { background: 'radial-gradient(circle at 65% 35%, hsl(280, 100%, 85%), hsl(280, 70%, 40%))' }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            className="absolute h-6 w-6 rounded-full border border-black/30"
            style={{
                ...stoneStyles[color],
                top: pos.top,
                left: pos.left,
                transform: 'translate(-50%, -50%)',
            }}
        />
    );
};

// Component for the wooden pit count indicators
const PitIndicator = ({ count, isStore = false }: { count: number, isStore?: boolean }) => (
    <div className={cn(
        "flex items-center justify-center h-10 w-full bg-yellow-600 border-2 border-yellow-800/50 rounded-md shadow-md text-slate-800 font-bold text-xl",
        isStore && "h-full"
    )}>
        {count}
    </div>
);

const Mancala = () => {
    const [board, setBoard] = useState(INITIAL_BOARD);
    const [currentPlayer, setCurrentPlayer] = useState<Player>(0);
    const [message, setMessage] = useState("Your Turn");
    const [isGameOver, setIsGameOver] = useState(false);
    const [isCpuThinking, setIsCpuThinking] = useState(false);
    const [scores, setScores] = useState({ player1: 0, cpu: 0 });

    const stoneColors = ['red', 'green', 'blue', 'purple'];

    useEffect(() => {
        try {
            const savedScores = localStorage.getItem('mancalaScores');
            if (savedScores) setScores(JSON.parse(savedScores));
        } catch (error) {
            console.error("Could not load scores", error);
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('mancalaScores', JSON.stringify(scores));
        } catch (error) {
            console.error("Could not save scores", error);
        }
    }, [scores]);

    const checkGameOver = useCallback((currentBoard: number[]) => {
        const player1PitsTotal = currentBoard.slice(0, 6).reduce((a, b) => a + b, 0);
        const player2PitsTotal = currentBoard.slice(7, 13).reduce((a, b) => a + b, 0);

        if (player1PitsTotal === 0 || player2PitsTotal === 0) {
            const finalBoard = [...currentBoard];
            finalBoard[PLAYER_1_STORE] += player1PitsTotal;
            finalBoard[PLAYER_2_STORE] += player2PitsTotal;
            for (let i = 0; i < 6; i++) finalBoard[i] = 0;
            for (let i = 7; i < 13; i++) finalBoard[i] = 0;

            setBoard(finalBoard);
            setIsGameOver(true);
            
            const p1Score = finalBoard[PLAYER_1_STORE];
            const p2Score = finalBoard[PLAYER_2_STORE];

            if (p1Score > p2Score) { setMessage("You Win!"); setScores(s => ({ ...s, player1: s.player1 + 1 })); }
            else if (p2Score > p1Score) { setMessage("Computer Wins!"); setScores(s => ({ ...s, cpu: s.cpu + 1 })); }
            else { setMessage("It's a Draw!"); }
            return true;
        }
        return false;
    }, []);

    const handlePitClick = useCallback((pitIndex: number) => {
        if (isGameOver || (currentPlayer === 0 && pitIndex > 5) || (currentPlayer === 1 && pitIndex < 7) || board[pitIndex] === 0) return;

        let newBoard = [...board];
        let stonesToSow = newBoard[pitIndex];
        newBoard[pitIndex] = 0;
        let currentIndex = pitIndex;

        while (stonesToSow > 0) {
            currentIndex = (currentIndex + 1) % 14;
            if ((currentPlayer === 0 && currentIndex === PLAYER_2_STORE) || (currentPlayer === 1 && currentIndex === PLAYER_1_STORE)) continue;
            newBoard[currentIndex]++;
            stonesToSow--;
        }

        const lastStoneOnPlayerSide = currentPlayer === 0 && currentIndex >= 0 && currentIndex < 6;
        const lastStoneOnCpuSide = currentPlayer === 1 && currentIndex >= 7 && currentIndex < 13;

        if ((lastStoneOnPlayerSide || lastStoneOnCpuSide) && newBoard[currentIndex] === 1) {
            const oppositeIndex = 12 - currentIndex;
            if (newBoard[oppositeIndex] > 0) {
                const storeIndex = currentPlayer === 0 ? PLAYER_1_STORE : PLAYER_2_STORE;
                newBoard[storeIndex] += newBoard[oppositeIndex] + 1;
                newBoard[oppositeIndex] = 0;
                newBoard[currentIndex] = 0;
            }
        }
        
        setBoard(newBoard);
        if (checkGameOver(newBoard)) return;

        const lastStoneInPlayerStore = currentPlayer === 0 && currentIndex === PLAYER_1_STORE;
        const lastStoneInCpuStore = currentPlayer === 1 && currentIndex === PLAYER_2_STORE;

        if (lastStoneInPlayerStore) {
            setMessage("You get another turn!");
        } else if (lastStoneInCpuStore) {
            setMessage("Computer gets another turn!");
            setIsCpuThinking(true);
        } else {
            const newPlayer = currentPlayer === 0 ? 1 : 0;
            setCurrentPlayer(newPlayer);
            setMessage(newPlayer === 0 ? "Your Turn" : "Computer's Turn");
            if (newPlayer === 1) setIsCpuThinking(true);
        }
    }, [board, currentPlayer, isGameOver, checkGameOver]);
    
    useEffect(() => {
        if (currentPlayer === 1 && !isGameOver && isCpuThinking) {
            const timer = setTimeout(() => {
                const availableMoves = board.slice(7, 13)
                    .map((stones, index) => ({ stones, index: index + 7 }))
                    .filter(pit => pit.stones > 0);
                
                if (availableMoves.length === 0) {
                    checkGameOver(board);
                    setIsCpuThinking(false);
                    return;
                }

                let bestMove = -1;

                // 1. Prioritize a move that allows another turn.
                const goAgainMove = availableMoves.find(move => (move.stones % 14) === (13 - move.index));
                if (goAgainMove) {
                    bestMove = goAgainMove.index;
                } else {
                    // 2. If not, just pick the move with the most stones (simple heuristic).
                    bestMove = availableMoves.reduce((prev, current) => (prev.stones > current.stones) ? prev : current).index;
                }
                
                setIsCpuThinking(false);
                if (bestMove !== -1) {
                    handlePitClick(bestMove);
                }
            }, 1200);
            return () => clearTimeout(timer);
        }
    }, [currentPlayer, board, isGameOver, handlePitClick, isCpuThinking, checkGameOver]);

    const resetGame = (fullReset = false) => {
        const newBoard = Array(14).fill(INITIAL_STONES);
        newBoard[PLAYER_1_STORE] = 0;
        newBoard[PLAYER_2_STORE] = 0;
        setBoard(newBoard);
        setCurrentPlayer(0);
        setMessage("Your Turn");
        setIsGameOver(false);
        setIsCpuThinking(false);
        if (fullReset) setScores({ player1: 0, cpu: 0 });
    };

    const renderPit = (pitIndex: number) => {
        const stones = board[pitIndex];
        const isPlayer1Turn = currentPlayer === 0;
        const isPlayer1Pit = pitIndex <= 5;
        const isClickable = isPlayer1Turn && isPlayer1Pit && stones > 0 && !isGameOver && !isCpuThinking;
        
        return (
            <div
                key={pitIndex}
                className={cn(
                    "relative flex items-center justify-center bg-yellow-800/70 rounded-full aspect-square shadow-inner",
                    isClickable && "cursor-pointer ring-2 ring-offset-2 ring-offset-yellow-600 ring-green-400",
                    isPlayer1Turn && isPlayer1Pit && "border-2 border-blue-400/50"
                )}
                onClick={() => isClickable && handlePitClick(pitIndex)}
            >
                <AnimatePresence>
                    {Array.from({ length: stones }).map((_, i) => (
                        <Stone key={`${pitIndex}-${i}`} index={i} color={stoneColors[i % stoneColors.length]} />
                    ))}
                </AnimatePresence>
            </div>
        );
    };

    const renderCpuPit = (pitIndex: number) => {
        const stones = board[pitIndex];
        const isPlayer2Turn = currentPlayer === 1;
        const isPlayer2Pit = pitIndex >= 7 && pitIndex <= 12;

        return (
            <div
                key={pitIndex}
                className={cn(
                    "relative flex items-center justify-center bg-yellow-800/70 rounded-full aspect-square shadow-inner",
                     isPlayer2Turn && isPlayer2Pit && "border-2 border-red-400/50"
                )}
            >
                <AnimatePresence>
                    {Array.from({ length: stones }).map((_, i) => (
                        <Stone key={`${pitIndex}-${i}`} index={i} color={stoneColors[i % stoneColors.length]} />
                    ))}
                </AnimatePresence>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col items-center gap-4 p-4 rounded-lg bg-gradient-to-b from-sky-200 to-green-300 dark:from-sky-800 dark:to-green-900 w-full">
            <AlertDialog open={isGameOver} onOpenChange={setIsGameOver}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Game Over!</AlertDialogTitle>
                        <AlertDialogDescription>
                            {message}
                            <div className="flex justify-around text-lg font-bold mt-4">
                                <span>You: {board[PLAYER_1_STORE]}</span>
                                <span>Computer: {board[PLAYER_2_STORE]}</span>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter><AlertDialogAction onClick={() => resetGame()}>Play Again</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            <div className="w-full max-w-4xl flex justify-between items-center px-2">
                <div className="flex items-center gap-2 text-lg font-bold text-slate-700 dark:text-slate-200">
                    <Cpu className="h-6 w-6" /> <span>Computer ({scores.cpu} wins)</span>
                </div>
                <Button onClick={() => resetGame()} variant="ghost" size="icon" className="rounded-full h-10 w-10 bg-pink-400 hover:bg-pink-500 text-white border-2 border-white/50 shadow-lg">
                    <RotateCw />
                </Button>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-8 gap-4 items-center">
                <div className="col-start-2 col-span-6 grid grid-cols-6 gap-4">
                    {board.slice(7, 13).reverse().map((s, i) => <PitIndicator key={i} count={s} />)}
                </div>
            </div>

            <div className="w-full max-w-4xl p-4 bg-yellow-600 border-4 border-yellow-800/50 rounded-2xl shadow-lg grid grid-cols-8 gap-4 items-center">
                <PitIndicator count={board[PLAYER_2_STORE]} isStore={true} />
                <div className="col-span-6 grid grid-cols-6 gap-4">
                    {board.slice(7, 13).reverse().map((_, i) => renderCpuPit(12 - i))}
                    {board.slice(0, 6).map((_, i) => renderPit(i))}
                </div>
                <PitIndicator count={board[PLAYER_1_STORE]} isStore={true} />
            </div>

            <div className="w-full max-w-4xl grid grid-cols-8 gap-4 items-center">
                 <div className="col-start-2 col-span-6 grid grid-cols-6 gap-4">
                    {board.slice(0, 6).map((s, i) => <PitIndicator key={i} count={s} />)}
                </div>
            </div>

            <div className="w-full max-w-4xl flex justify-between items-center px-2">
                <div className="flex items-center gap-2 text-lg font-bold text-slate-700 dark:text-slate-200">
                    <User className="h-6 w-6" /> <span>You ({scores.player1} wins)</span>
                </div>
                <div className="h-10 flex items-center">
                    <p className="text-xl font-bold text-center text-slate-700 dark:text-slate-200">
                        {isCpuThinking ? "Computer is thinking..." : message}
                    </p>
                </div>
                 <div className="w-24"></div>
            </div>

            <Button onClick={() => resetGame(true)} variant="link" className="text-slate-600 dark:text-slate-400">
                Reset Scoreboard
            </Button>
        </div>
    );
};

export default Mancala;
