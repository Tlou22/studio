
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCw, User, Cpu, Expand, Minimize, Smartphone } from 'lucide-react';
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

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

const Stone = ({ index, color }: { index: number; color: string; }) => {
    // A grid-like layout for the first 9 stones
    const positions = [
        { top: '25%', left: '25%' }, { top: '25%', left: '50%' }, { top: '25%', left: '75%' },
        { top: '50%', left: '25%' }, { top: '50%', left: '50%' }, { top: '50%', left: '75%' },
        { top: '75%', left: '25%' }, { top: '75%', left: '50%' }, { top: '75%', left: '75%' },
    ];
    
    const getSpiralPosition = (i: number) => {
        const angle = i * 137.5; // Golden angle
        const radius = 3.5 * Math.sqrt(i);
        const x = 50 + radius * Math.cos(angle * Math.PI / 180);
        const y = 50 + radius * Math.sin(angle * Math.PI / 180);
        return { top: `${y}%`, left: `${x}%` };
    }

    const pos = index < positions.length ? positions[index] : getSpiralPosition(index);
    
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
            transition={{ type: 'spring', stiffness: 500, damping: 30, duration: 0.2 }}
            className="absolute h-5 w-5 rounded-full border border-black/30"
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
const PitIndicator = ({ count, isStore = false, isHighlighted = false }: { count: number, isStore?: boolean, isHighlighted?: boolean }) => (
    <div className={cn(
        "flex items-center justify-center h-10 w-full bg-yellow-600 border-2 border-yellow-800/50 rounded-md shadow-md text-slate-800 font-bold text-xl transition-all",
        isStore && "h-full",
        isHighlighted && "ring-4 ring-offset-2 ring-offset-yellow-600 ring-white/80"
    )}>
        <AnimatePresence mode="popLayout">
            <motion.span
                key={count}
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 10, opacity: 0 }}
                transition={{ duration: 0.15 }}
            >
                {count}
            </motion.span>
        </AnimatePresence>
    </div>
);


const Mancala = () => {
    const [board, setBoard] = useState(INITIAL_BOARD);
    const [currentPlayer, setCurrentPlayer] = useState<Player>(0);
    const [message, setMessage] = useState("Your Turn");
    const [isGameOver, setIsGameOver] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);
    const [highlightedPit, setHighlightedPit] = useState<number | null>(null);
    const [scores, setScores] = useState({ player1: 0, cpu: 0 });
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [showRotateOverlay, setShowRotateOverlay] = useState(false);
    const stoneColors = ['red', 'green', 'blue', 'purple'];

    const handleSowRef = useRef(handleSow);

    useEffect(() => {
        try {
            const savedScores = localStorage.getItem('mancalaScores');
            if (savedScores) setScores(JSON.parse(savedScores));
        } catch (error) { console.error("Could not load scores", error); }
    }, []);

    useEffect(() => {
        try { localStorage.setItem('mancalaScores', JSON.stringify(scores)); }
        catch (error) { console.error("Could not save scores", error); }
    }, [scores]);

    useEffect(() => {
        const mobileCheck = /Mobi|Android/i.test(navigator.userAgent);
        setIsMobile(mobileCheck);

        const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFullscreenChange);

        const handleOrientationChange = () => {
            if (mobileCheck) {
                const isPortrait = window.innerHeight > window.innerWidth;
                setShowRotateOverlay(isPortrait);
            }
        };

        if (mobileCheck) {
            handleOrientationChange();
            if (screen.orientation?.lock) {
                screen.orientation.lock('landscape').catch(() => {
                    console.warn('Could not lock screen orientation.');
                });
            }
            window.addEventListener('resize', handleOrientationChange);
            if (screen.orientation) {
                screen.orientation.addEventListener('change', handleOrientationChange);
            }
        }

        return () => {
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            if (mobileCheck) {
                if (screen.orientation?.unlock) screen.orientation.unlock();
                window.removeEventListener('resize', handleOrientationChange);
                if (screen.orientation) {
                   screen.orientation.removeEventListener('change', handleOrientationChange);
                }
            }
        };
    }, []);

    const toggleFullscreen = () => {
        const element = document.documentElement;
        if (!document.fullscreenElement) {
            element.requestFullscreen().catch(err => {
                alert(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            document.exitFullscreen();
        }
    };

    const checkAndEndGame = useCallback((finalBoard: number[]) => {
        const player1PitsTotal = finalBoard.slice(0, 6).reduce((a, b) => a + b, 0);
        const player2PitsTotal = finalBoard.slice(7, 13).reduce((a, b) => a + b, 0);

        if (player1PitsTotal === 0 || player2PitsTotal === 0) {
            const finalScores = [...finalBoard];
            finalScores[PLAYER_1_STORE] += player1PitsTotal;
            finalScores[PLAYER_2_STORE] += player2PitsTotal;
            for (let i = 0; i < 6; i++) finalScores[i] = 0;
            for (let i = 7; i < 13; i++) finalScores[i] = 0;
            
            setBoard(finalScores);
            setIsGameOver(true);
            
            const p1Score = finalScores[PLAYER_1_STORE];
            const p2Score = finalScores[PLAYER_2_STORE];

            if (p1Score > p2Score) { setMessage("You Win!"); setScores(s => ({ ...s, player1: s.player1 + 1 })); }
            else if (p2Score > p1Score) { setMessage("Computer Wins!"); setScores(s => ({ ...s, cpu: s.cpu + 1 })); }
            else { setMessage("It's a Draw!"); }
            return true;
        }
        return false;
    }, []);
    
    const getCpuMove = useCallback((currentBoard: number[]) => {
        const availableMoves = currentBoard.slice(7, 13)
            .map((stones, index) => ({ stones, index: index + 7 }))
            .filter(pit => pit.stones > 0);
        
        if (availableMoves.length === 0) return -1;
        
        const goAgainMove = availableMoves.find(move => (move.stones % 13) === (13 - move.index));
        if (goAgainMove) return goAgainMove.index;

        const captureMoves = availableMoves.filter(move => {
            const endIndex = (move.index + move.stones) % 14;
            if (endIndex >= 7 && endIndex < 13 && currentBoard[endIndex] === 0) {
                const oppositeIndex = 12 - endIndex;
                return currentBoard[oppositeIndex] > 0;
            }
            return false;
        });

        if (captureMoves.length > 0) {
            return captureMoves.reduce((bestMove, currentMove) => {
                 const bestEndIndex = (bestMove.index + bestMove.stones) % 14;
                 const currentEndIndex = (currentMove.index + currentMove.stones) % 14;
                 const bestCapture = currentBoard[12 - bestEndIndex];
                 const currentCapture = currentBoard[12 - currentEndIndex];
                 return currentCapture > bestCapture ? currentMove : bestMove;
            }).index;
        }

        return availableMoves.reduce((prev, current) => (prev.stones > current.stones) ? prev : current).index;
    }, []);
    
    async function handleSow(pitIndex: number, player: Player) {
        let tempBoard = [...board];
        let stonesToSow = tempBoard[pitIndex];
        tempBoard[pitIndex] = 0;
        setBoard([...tempBoard]);
        await delay(200);

        let currentIndex = pitIndex;
        for (let i = 0; i < stonesToSow; i++) {
            currentIndex = (currentIndex + 1) % 14;
            if ((player === 0 && currentIndex === PLAYER_2_STORE) || (player === 1 && currentIndex === PLAYER_1_STORE)) {
                currentIndex = (currentIndex + 1) % 14;
            }
            
            setHighlightedPit(currentIndex);
            await delay(200);

            tempBoard[currentIndex]++;
            setBoard([...tempBoard]);
        }
        
        setHighlightedPit(null);
        await delay(200);

        const lastStoneOnPlayerSide = player === 0 && currentIndex >= 0 && currentIndex < 6;
        const lastStoneOnCpuSide = player === 1 && currentIndex >= 7 && currentIndex < 13;
        if ((lastStoneOnPlayerSide || lastStoneOnCpuSide) && tempBoard[currentIndex] === 1) {
            const oppositeIndex = 12 - currentIndex;
            if (tempBoard[oppositeIndex] > 0) {
                const storeIndex = player === 0 ? PLAYER_1_STORE : PLAYER_2_STORE;
                const capturedStones = tempBoard[oppositeIndex] + 1;
                tempBoard[storeIndex] += capturedStones;
                tempBoard[oppositeIndex] = 0;
                tempBoard[currentIndex] = 0;
                await delay(300);
                setBoard([...tempBoard]);
            }
        }
        
        if (checkAndEndGame(tempBoard)) return;

        const lastStoneInPlayerStore = player === 0 && currentIndex === PLAYER_1_STORE;
        const lastStoneInCpuStore = player === 1 && currentIndex === PLAYER_2_STORE;

        if (lastStoneInPlayerStore || lastStoneInCpuStore) {
            setMessage(player === 0 ? "You get another turn!" : "Computer gets another turn!");
            if (player === 1) {
                await delay(1000);
                const nextCpuMove = getCpuMove(tempBoard);
                if (nextCpuMove !== -1) {
                    await handleSowRef.current(nextCpuMove, 1);
                } else {
                     checkAndEndGame(tempBoard);
                }
            }
        } else {
            const newPlayer = player === 0 ? 1 : 0;
            setCurrentPlayer(newPlayer);
            setMessage(newPlayer === 0 ? "Your Turn" : "Computer's Turn");
            if (newPlayer === 1) {
                await delay(1000);
                const cpuMove = getCpuMove(tempBoard);
                if(cpuMove !== -1) {
                    await handleSowRef.current(cpuMove, 1);
                } else {
                    checkAndEndGame(tempBoard);
                }
            }
        }
    };
    
    useEffect(() => {
        handleSowRef.current = handleSow;
    }, [handleSow]);

    const handlePitClick = async (pitIndex: number) => {
        if (isAnimating || isGameOver || currentPlayer !== 0 || board[pitIndex] === 0) return;
        
        try {
            setIsAnimating(true);
            setMessage("Sowing...");
            await handleSowRef.current(pitIndex, 0);
        } finally {
            setIsAnimating(false);
        }
    };

    const resetGame = (fullReset = false) => {
        const newBoard = Array(14).fill(INITIAL_STONES);
        newBoard[PLAYER_1_STORE] = 0;
        newBoard[PLAYER_2_STORE] = 0;
        setBoard(newBoard);
        setCurrentPlayer(0);
        setMessage("Your Turn");
        setIsGameOver(false);
        setIsAnimating(false);
        setHighlightedPit(null);
        if (fullReset) setScores({ player1: 0, cpu: 0 });
    };

    const renderPit = (pitIndex: number, isCpuPit: boolean) => {
        const stones = board[pitIndex];
        const isPlayer1Turn = currentPlayer === 0;
        const isClickable = !isCpuPit && isPlayer1Turn && stones > 0 && !isAnimating && !isGameOver;

        return (
            <div
                key={pitIndex}
                className={cn(
                    "relative flex items-center justify-center bg-yellow-800/70 rounded-full aspect-square shadow-inner transition-all duration-300",
                    "w-full h-full min-w-[50px] min-h-[50px] md:min-w-[70px] md:min-h-[70px]",
                    isClickable && "cursor-pointer ring-2 ring-offset-2 ring-offset-yellow-600 ring-green-400 hover:ring-green-500",
                    !isCpuPit && isPlayer1Turn && "border-2 border-blue-400/50",
                    isCpuPit && currentPlayer === 1 && "border-2 border-red-400/50",
                    (isAnimating || isGameOver) && "cursor-not-allowed",
                    highlightedPit === pitIndex && "ring-4 ring-offset-2 ring-offset-yellow-600 ring-white/80"
                )}
                onClick={() => !isCpuPit && handlePitClick(pitIndex)}
            >
                <AnimatePresence>
                    {Array.from({ length: stones }).map((_, i) => (
                        <Stone key={`${pitIndex}-${i}`} index={i} color={stoneColors[i % stoneColors.length]} />
                    ))}
                </AnimatePresence>
            </div>
        );
    };
    
    if (showRotateOverlay) {
        return (
            <div className="fixed inset-0 bg-background/90 z-50 flex flex-col items-center justify-center text-center p-4">
                <Smartphone className="h-16 w-16 animate-pulse text-primary mb-4"/>
                <h2 className="text-2xl font-bold">Please Rotate Your Device</h2>
                <p className="text-muted-foreground mt-2">For the best experience, please play Mancala in landscape mode.</p>
            </div>
        )
    }

    return (
        <div className="flex flex-col items-center gap-2 md:gap-4 p-2 md:p-4 rounded-lg bg-gradient-to-b from-sky-200 to-green-300 dark:from-sky-800 dark:to-green-900 w-full h-full">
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
                 <div className="flex items-center gap-2">
                    <Button onClick={toggleFullscreen} variant="ghost" size="icon" className="rounded-full h-10 w-10 bg-blue-400 hover:bg-blue-500 text-white border-2 border-white/50 shadow-lg">
                        {isFullscreen ? <Minimize /> : <Expand />}
                        <span className="sr-only">{isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}</span>
                    </Button>
                    <Button onClick={() => resetGame()} variant="ghost" size="icon" className="rounded-full h-10 w-10 bg-pink-400 hover:bg-pink-500 text-white border-2 border-white/50 shadow-lg">
                        <RotateCw />
                    </Button>
                </div>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-8 gap-2 md:gap-4 items-center">
                <div className="col-start-2 col-span-6 grid grid-cols-6 gap-2 md:gap-4">
                    {board.slice(7, 13).reverse().map((s, i) => <PitIndicator key={i} count={s} isHighlighted={highlightedPit === (12-i)} />)}
                </div>
            </div>

            <div className="relative w-full max-w-4xl p-2 md:p-4 bg-yellow-600 border-4 border-yellow-800/50 rounded-2xl shadow-lg grid grid-cols-8 gap-2 md:gap-4 items-center">
                <div className="flex flex-col items-center justify-start gap-1 h-full">
                    <div className="font-bold text-slate-800 flex items-center gap-1 text-sm"><Cpu className="h-4 w-4" /> CPU</div>
                    <div className="w-full flex-grow">
                        <PitIndicator count={board[PLAYER_2_STORE]} isStore={true} isHighlighted={highlightedPit === PLAYER_2_STORE} />
                    </div>
                </div>
                
                <div className="col-span-6 grid grid-cols-6 gap-2 md:gap-4">
                    {board.slice(7, 13).reverse().map((_, i) => renderPit(12 - i, true))}
                    {board.slice(0, 6).map((_, i) => renderPit(i, false))}
                </div>

                <div className="flex flex-col items-center justify-start gap-1 h-full">
                    <div className="font-bold text-slate-800 flex items-center gap-1 text-sm"><User className="h-4 w-4" /> You</div>
                    <div className="w-full flex-grow">
                        <PitIndicator count={board[PLAYER_1_STORE]} isStore={true} isHighlighted={highlightedPit === PLAYER_1_STORE} />
                    </div>
                </div>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-8 gap-2 md:gap-4 items-center">
                 <div className="col-start-2 col-span-6 grid grid-cols-6 gap-2 md:gap-4">
                    {board.slice(0, 6).map((s, i) => <PitIndicator key={i} count={s} isHighlighted={highlightedPit === i} />)}
                </div>
            </div>

            <div className="w-full max-w-4xl flex justify-between items-center px-2">
                <div className="flex items-center gap-2 text-lg font-bold text-slate-700 dark:text-slate-200">
                    <User className="h-6 w-6" /> <span>You ({scores.player1} wins)</span>
                </div>
                <div className="h-10 flex items-center min-w-[120px] justify-center">
                    <p className="text-xl font-bold text-center text-slate-700 dark:text-slate-200 transition-all">
                        {message}
                    </p>
                </div>
                 <div className="w-40 text-right">
                    <Button onClick={() => resetGame(true)} variant="link" className="text-slate-600 dark:text-slate-400">
                        Reset Scoreboard
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default Mancala;

    