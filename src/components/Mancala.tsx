
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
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

const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

// Component for a single glossy stone
const Stone = ({ index, color, isFlying = false }: { index: number; color: string; isFlying?: boolean }) => {
    const positions = [
        { top: '30%', left: '30%' }, { top: '30%', left: '70%' },
        { top: '70%', left: '30%' }, { top: '70%', left: '70%' },
        { top: '50%', left: '50%' }, { top: '50%', left: '30%' },
        { top: '50%', left: '70%' }, { top: '30%', left: '50%' },
        { top: '70%', left: '50%' },
    ];
    const pos = positions[index] || { top: '50%', left: '50%' };
    
    const stoneStyles: Record<string, React.CSSProperties> = {
        red: { background: 'radial-gradient(circle at 65% 35%, hsl(0, 100%, 85%), hsl(0, 70%, 40%))' },
        green: { background: 'radial-gradient(circle at 65% 35%, hsl(120, 100%, 85%), hsl(120, 70%, 30%))' },
        blue: { background: 'radial-gradient(circle at 65% 35%, hsl(210, 100%, 85%), hsl(210, 70%, 35%))' },
        purple: { background: 'radial-gradient(circle at 65% 35%, hsl(280, 100%, 85%), hsl(280, 70%, 40%))' }
    };

    if (isFlying) {
         return (
             <div
                className="absolute h-8 w-8 rounded-full border border-black/30 z-50"
                style={{ ...stoneStyles[color] }}
             />
         )
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30, duration: 0.2 }}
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
const PitIndicator = ({ count, isStore = false, setRef }: { count: number, isStore?: boolean, setRef: (el: HTMLDivElement | null) => void }) => (
    <div ref={setRef} className={cn(
        "flex items-center justify-center h-10 w-full bg-yellow-600 border-2 border-yellow-800/50 rounded-md shadow-md text-slate-800 font-bold text-xl transition-all",
        isStore && "h-full"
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
    const [scores, setScores] = useState({ player1: 0, cpu: 0 });
    const [flyingStone, setFlyingStone] = useState<{ x: number, y: number, color: string, isVisible: boolean } | null>(null);

    const flyingStoneControls = useAnimation();
    const boardRef = useRef<HTMLDivElement>(null);
    const pitRefs = useRef<(HTMLDivElement | null)[]>([]);

    const stoneColors = ['red', 'green', 'blue', 'purple'];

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

    const getRelativeCoords = (pitIndex: number) => {
        const boardRect = boardRef.current?.getBoundingClientRect();
        const pitRect = pitRefs.current[pitIndex]?.getBoundingClientRect();
        if (!boardRect || !pitRect) return { x: 0, y: 0 };
        return {
            x: pitRect.left - boardRect.left + (pitRect.width / 2) - 16, // 16 is half stone width
            y: pitRect.top - boardRect.top + (pitRect.height / 2) - 16,
        };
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
    
    const handleSow = useCallback(async (pitIndex: number, player: Player) => {
        if (board[pitIndex] === 0) return;

        setIsAnimating(true);
        let tempBoard = [...board];
        let stonesToSow = tempBoard[pitIndex];
        tempBoard[pitIndex] = 0;
        setBoard([...tempBoard]); // Visually empty the pit

        const startCoords = getRelativeCoords(pitIndex);
        setFlyingStone({ ...startCoords, isVisible: true, color: stoneColors[0] });

        let currentIndex = pitIndex;
        for (let i = 0; i < stonesToSow; i++) {
            currentIndex = (currentIndex + 1) % 14;
            if ((player === 0 && currentIndex === PLAYER_2_STORE) || (player === 1 && currentIndex === PLAYER_1_STORE)) {
                currentIndex = (currentIndex + 1) % 14;
            }
            
            const targetCoords = getRelativeCoords(currentIndex);
            await flyingStoneControls.start({ ...targetCoords, transition: { duration: 0.25, ease: 'easeInOut' }});
            
            tempBoard[currentIndex]++;
            setBoard([...tempBoard]);
        }
        
        setFlyingStone(f => f ? { ...f, isVisible: false } : null);
        await delay(200);

        // Capture logic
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
        
        if (checkAndEndGame(tempBoard)) {
            setIsAnimating(false);
            return;
        }

        const lastStoneInPlayerStore = player === 0 && currentIndex === PLAYER_1_STORE;
        const lastStoneInCpuStore = player === 1 && currentIndex === PLAYER_2_STORE;

        if (lastStoneInPlayerStore || lastStoneInCpuStore) {
            setMessage(player === 0 ? "You get another turn!" : "Computer gets another turn!");
            if (player === 1) {
                const nextCpuMove = getCpuMove(tempBoard);
                if (nextCpuMove !== -1) {
                    await delay(500);
                    handleSow(nextCpuMove, 1);
                } else {
                     setIsAnimating(false);
                }
            } else {
                setIsAnimating(false);
            }
        } else {
            const newPlayer = player === 0 ? 1 : 0;
            setCurrentPlayer(newPlayer);
            setMessage(newPlayer === 0 ? "Your Turn" : "Computer's Turn");
            if (newPlayer === 1) {
                const cpuMove = getCpuMove(tempBoard);
                if(cpuMove !== -1) {
                    await delay(500);
                    handleSow(cpuMove, 1);
                } else {
                    checkAndEndGame(tempBoard);
                    setIsAnimating(false);
                }
            } else {
                setIsAnimating(false);
            }
        }
    }, [board, checkAndEndGame, flyingStoneControls]);

    const getCpuMove = (currentBoard: number[]) => {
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

        if (captureMoves.length > 0) return captureMoves[0].index;


        return availableMoves.reduce((prev, current) => (prev.stones > current.stones) ? prev : current).index;
    };

    const handlePitClick = (pitIndex: number) => {
        if (isAnimating || isGameOver || currentPlayer !== 0 || board[pitIndex] === 0) return;
        handleSow(pitIndex, 0);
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
        setFlyingStone(null);
        if (fullReset) setScores({ player1: 0, cpu: 0 });
    };

    const renderPit = (pitIndex: number, isCpuPit: boolean) => {
        const stones = board[pitIndex];
        const isPlayer1Turn = currentPlayer === 0;
        const isClickable = !isCpuPit && isPlayer1Turn && stones > 0 && !isAnimating && !isGameOver;

        return (
            <div
                ref={el => pitRefs.current[pitIndex] = el}
                key={pitIndex}
                className={cn(
                    "relative flex items-center justify-center bg-yellow-800/70 rounded-full aspect-square shadow-inner transition-all duration-300",
                    "w-full h-full min-w-[50px] min-h-[50px]",
                    isClickable && "cursor-pointer ring-2 ring-offset-2 ring-offset-yellow-600 ring-green-400 hover:ring-green-500",
                    !isCpuPit && isPlayer1Turn && "border-2 border-blue-400/50",
                    isCpuPit && currentPlayer === 1 && "border-2 border-red-400/50",
                    (isAnimating || isGameOver) && "cursor-not-allowed"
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
                <Button onClick={() => resetGame()} variant="ghost" size="icon" className="rounded-full h-10 w-10 bg-pink-400 hover:bg-pink-500 text-white border-2 border-white/50 shadow-lg">
                    <RotateCw />
                </Button>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-8 gap-2 md:gap-4 items-center">
                <div className="col-start-2 col-span-6 grid grid-cols-6 gap-2 md:gap-4">
                    {board.slice(7, 13).reverse().map((s, i) => <PitIndicator key={i} count={s} setRef={el => pitRefs.current[12 - i] = el} />)}
                </div>
            </div>

            <div ref={boardRef} className="relative w-full max-w-4xl p-2 md:p-4 bg-yellow-600 border-4 border-yellow-800/50 rounded-2xl shadow-lg grid grid-cols-8 gap-2 md:gap-4 items-center">
                <PitIndicator count={board[PLAYER_2_STORE]} isStore={true} setRef={el => pitRefs.current[PLAYER_2_STORE] = el} />
                <div className="col-span-6 grid grid-cols-6 gap-2 md:gap-4">
                    {board.slice(7, 13).reverse().map((_, i) => renderPit(12 - i, true))}
                    {board.slice(0, 6).map((_, i) => renderPit(i, false))}
                </div>
                <PitIndicator count={board[PLAYER_1_STORE]} isStore={true} setRef={el => pitRefs.current[PLAYER_1_STORE] = el}/>
                <AnimatePresence>
                    {flyingStone?.isVisible && (
                        <motion.div
                            className="absolute pointer-events-none"
                            style={{ x: flyingStone.x, y: flyingStone.y }}
                            animate={flyingStoneControls}
                        >
                            <Stone index={0} color={flyingStone.color} isFlying={true} />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className="w-full max-w-4xl grid grid-cols-8 gap-2 md:gap-4 items-center">
                 <div className="col-start-2 col-span-6 grid grid-cols-6 gap-2 md:gap-4">
                    {board.slice(0, 6).map((s, i) => <PitIndicator key={i} count={s} setRef={el => pitRefs.current[i] = el}/>)}
                </div>
            </div>

            <div className="w-full max-w-4xl flex justify-between items-center px-2">
                <div className="flex items-center gap-2 text-lg font-bold text-slate-700 dark:text-slate-200">
                    <User className="h-6 w-6" /> <span>You ({scores.player1} wins)</span>
                </div>
                <div className="h-10 flex items-center min-w-[120px] justify-center">
                    <p className="text-xl font-bold text-center text-slate-700 dark:text-slate-200 transition-all">
                        {isAnimating ? "Sowing..." : message}
                    </p>
                </div>
                 <div className="w-24"></div>
            </div>

            <Button onClick={() => resetGame(true)} variant="link" className="text-slate-600 dark:text-slate-400 mt-auto">
                Reset Scoreboard
            </Button>
        </div>
    );
};

export default Mancala;
