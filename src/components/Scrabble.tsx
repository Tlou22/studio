
"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCw, CornerDownLeft, Send, Cpu, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';

type Tile = { letter: string; value: number; id: number; };
type BoardSquare = { tile: Tile | null; premium: string | null; premiumUsed: boolean; };
type PlacedTile = { tile: Tile; boardIndex: number; rackIndex: number; };
type Player = 'player' | 'cpu';

const TILE_DISTRIBUTION: Record<string, { value: number; count: number }> = {
    'A': { value: 1, count: 9 }, 'B': { value: 3, count: 2 }, 'C': { value: 3, count: 2 },
    'D': { value: 2, count: 4 }, 'E': { value: 1, count: 12 }, 'F': { value: 4, count: 2 },
    'G': { value: 2, count: 3 }, 'H': { value: 4, count: 2 }, 'I': { value: 1, count: 9 },
    'J': { value: 8, count: 1 }, 'K': { value: 5, count: 1 }, 'L': { value: 1, count: 4 },
    'M': { value: 3, count: 2 }, 'N': { value: 1, count: 6 }, 'O': { value: 1, count: 8 },
    'P': { value: 3, count: 2 }, 'Q': { value: 10, count: 1 }, 'R': { value: 1, count: 6 },
    'S': { value: 1, count: 4 }, 'T': { value: 1, count: 6 }, 'U': { value: 1, count: 4 },
    'V': { value: 4, count: 2 }, 'W': { value: 4, count: 2 }, 'X': { value: 8, count: 1 },
    'Y': { value: 4, count: 2 }, 'Z': { value: 10, count: 1 }, '_': { value: 0, count: 2 }
};

const BOARD_SIZE = 15;
const PREMIUM_SQUARES: Record<string, string> = {
    '0,0': 'TW', '0,7': 'TW', '0,14': 'TW', '7,0': 'TW', '7,14': 'TW', '14,0': 'TW', '14,7': 'TW', '14,14': 'TW',
    '1,1': 'DW', '2,2': 'DW', '3,3': 'DW', '4,4': 'DW', '10,10': 'DW', '11,11': 'DW', '12,12': 'DW', '13,13': 'DW',
    '1,13': 'DW', '2,12': 'DW', '3,11': 'DW', '4,10': 'DW', '10,4': 'DW', '11,3': 'DW', '12,2': 'DW', '13,1': 'DW',
    '7,7': 'DW',
    '1,5': 'TL', '1,9': 'TL', '5,1': 'TL', '5,5': 'TL', '5,9': 'TL', '5,13': 'TL',
    '9,1': 'TL', '9,5': 'TL', '9,9': 'TL', '9,13': 'TL', '13,5': 'TL', '13,9': 'TL',
    '0,3': 'DL', '0,11': 'DL', '2,6': 'DL', '2,8': 'DL', '3,0': 'DL', '3,7': 'DL', '3,14': 'DL', '6,2': 'DL', '6,6': 'DL', '6,8': 'DL', '6,12': 'DL',
    '7,3': 'DL', '7,11': 'DL', '8,2': 'DL', '8,6': 'DL', '8,8': 'DL', '8,12': 'DL', '11,0': 'DL', '11,7': 'DL', '11,14': 'DL', '12,6': 'DL', '12,8': 'DL', '14,3': 'DL', '14,11': 'DL',
};

// A small dictionary for the CPU
const WORD_LIST = ['AT', 'IT', 'IS', 'ON', 'NO', 'GO', 'SO', 'BE', 'AX', 'XI', 'XU', 'ZA', 'QI', 'JO', 'KA', 'KI', 'EX', 'OX', 'PI', 'UP', 'US', 'UT', 'WE', 'WO', 'YO', 'ACE', 'BAD', 'CAT', 'DOG', 'EAT', 'FLY', 'JET', 'WIN', 'ZAP', 'TAX', 'WAV'];


const ScrabbleTile = ({ tile, isSelected, onClick }: { tile: Tile | null; isSelected?: boolean; onClick?: () => void; }) => (
    <motion.div
        layout
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0 }}
        onClick={onClick}
        className={cn(
            "flex items-center justify-center w-full h-full aspect-square rounded-md shadow-md select-none font-bold transition-all",
            "bg-yellow-200 border-2 border-yellow-300 text-yellow-900",
            onClick && "cursor-pointer",
            isSelected ? "ring-4 ring-blue-500 ring-offset-2" : "hover:ring-2 hover:ring-blue-400"
        )}
    >
        {tile && (
            <div className="relative w-full h-full flex items-center justify-center">
                <span className="text-xl md:text-2xl">{tile.letter === '_' ? '' : tile.letter}</span>
                <span className="absolute bottom-0.5 right-1 text-xs">{tile.value}</span>
            </div>
        )}
    </motion.div>
);

const Scrabble = () => {
    const [board, setBoard] = useState<BoardSquare[]>([]);
    const [tileBag, setTileBag] = useState<Tile[]>([]);
    const [playerRack, setPlayerRack] = useState<(Tile | null)[]>([]);
    const [cpuRack, setCpuRack] = useState<(Tile | null)[]>([]);
    const [selectedRackIndex, setSelectedRackIndex] = useState<number | null>(null);
    const [turnPlacements, setTurnPlacements] = useState<PlacedTile[]>([]);
    const [scores, setScores] = useState({ player: 0, cpu: 0 });
    const [currentPlayer, setCurrentPlayer] = useState<Player>('player');
    const [statusMessage, setStatusMessage] = useState("Place your first word on the center star!");
    const [isCpuThinking, setIsCpuThinking] = useState(false);
    const { toast } = useToast();

    const createTileBag = useCallback(() => {
        let bag: Tile[] = [];
        let id = 0;
        for (const letter in TILE_DISTRIBUTION) {
            for (let i = 0; i < TILE_DISTRIBUTION[letter].count; i++) {
                bag.push({ letter, value: TILE_DISTRIBUTION[letter].value, id: id++ });
            }
        }
        for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        return bag;
    }, []);

    const createBoard = useCallback(() => {
        return Array(BOARD_SIZE * BOARD_SIZE).fill(null).map((_, index) => {
            const row = Math.floor(index / BOARD_SIZE);
            const col = index % BOARD_SIZE;
            return { tile: null, premium: PREMIUM_SQUARES[`${row},${col}`] || null, premiumUsed: false };
        });
    }, []);

    const drawTiles = useCallback((currentBag: Tile[], currentRack: (Tile | null)[]) => {
        const newBag = [...currentBag];
        const newRack = [...currentRack];
        const needed = 7 - newRack.filter(t => t !== null).length;

        for (let i = 0; i < needed && newBag.length > 0; i++) {
            const tile = newBag.pop();
            const emptyIndex = newRack.findIndex(t => t === null);
            if (tile && emptyIndex !== -1) {
                newRack[emptyIndex] = tile;
            }
        }
        return { updatedBag: newBag, updatedRack: newRack };
    }, []);

    const startGame = useCallback(() => {
        const newBag = createTileBag();
        const initialPlayerRack = Array(7).fill(null);
        const initialCpuRack = Array(7).fill(null);

        const { updatedBag: bagAfterPlayer, updatedRack: finalPlayerRack } = drawTiles(newBag, initialPlayerRack);
        const { updatedBag: finalBag, updatedRack: finalCpuRack } = drawTiles(bagAfterPlayer, initialCpuRack);

        setBoard(createBoard());
        setTileBag(finalBag);
        setPlayerRack(finalPlayerRack);
        setCpuRack(finalCpuRack);
        setTurnPlacements([]);
        setSelectedRackIndex(null);
        setCurrentPlayer('player');
        setScores({ player: 0, cpu: 0 });
        setStatusMessage("Place your first word on the center star!");
    }, [createTileBag, createBoard, drawTiles]);

    useEffect(() => {
        startGame();
    }, [startGame]);

    const handleRackTileClick = (index: number) => {
        if (playerRack[index] && currentPlayer === 'player' && !isCpuThinking) {
            setSelectedRackIndex(index === selectedRackIndex ? null : index);
        }
    };

    const handleBoardSquareClick = (index: number) => {
        if (selectedRackIndex === null || board[index].tile !== null || currentPlayer !== 'player') return;

        const tileToPlace = playerRack[selectedRackIndex];
        if (!tileToPlace) return;

        // First move must cover the center
        const isFirstMove = board.every(sq => sq.tile === null);
        if (isFirstMove && turnPlacements.length === 0 && index !== 112) { // 112 is the center square
            toast({ variant: 'destructive', title: 'Invalid Move', description: 'The first word must be placed on the center star.' });
            return;
        }

        const newBoard = [...board];
        newBoard[index] = { ...newBoard[index], tile: tileToPlace };
        setBoard(newBoard);

        const newRack = [...playerRack];
        newRack[selectedRackIndex] = null;
        setPlayerRack(newRack);

        setTurnPlacements(prev => [...prev, { tile: tileToPlace, rackIndex: selectedRackIndex, boardIndex: index }]);
        setSelectedRackIndex(null);
    };

    const recallTiles = () => {
        if (turnPlacements.length === 0) return;
        const newBoard = [...board];
        const newRack = [...playerRack];
        turnPlacements.forEach(p => {
            newBoard[p.boardIndex].tile = null;
            newRack[p.rackIndex] = p.tile;
        });
        setBoard(newBoard);
        setPlayerRack(newRack);
        setTurnPlacements([]);
        setSelectedRackIndex(null);
    };
    
    const calculateScore = useCallback((placements: PlacedTile[]) => {
        if (placements.length === 0) return 0;
        
        let wordScore = 0;
        let wordMultiplier = 1;
        
        placements.forEach(p => {
            let letterScore = p.tile.value;
            const square = board[p.boardIndex];
            if (square.premium && !square.premiumUsed) {
                switch(square.premium) {
                    case 'DL': letterScore *= 2; break;
                    case 'TL': letterScore *= 3; break;
                    case 'DW': wordMultiplier *= 2; break;
                    case 'TW': wordMultiplier *= 3; break;
                }
            }
            wordScore += letterScore;
        });
        
        wordScore *= wordMultiplier;
        
        // BINGO bonus
        if (placements.length === 7) {
            wordScore += 50;
        }

        return wordScore;
    }, [board]);

    const submitWord = useCallback(() => {
        if (turnPlacements.length === 0) {
            setStatusMessage("Place at least one tile.");
            return;
        }
        
        // TODO: Word validation would go here. For now, we assume it's valid.

        const turnScore = calculateScore(turnPlacements);
        
        const newBoard = board.map((sq, i) => 
            turnPlacements.some(p => p.boardIndex === i) ? { ...sq, premiumUsed: true } : sq
        );
        setBoard(newBoard);
        
        setScores(s => ({ ...s, player: s.player + turnScore }));
        
        const { updatedBag, updatedRack } = drawTiles(tileBag, playerRack);
        setTileBag(updatedBag);
        setPlayerRack(updatedRack);
        
        setTurnPlacements([]);
        setCurrentPlayer('cpu');
        setStatusMessage(`You scored ${turnScore} points! CPU's turn.`);
    }, [turnPlacements, calculateScore, drawTiles, tileBag, playerRack]);
    
     // CPU Logic
    useEffect(() => {
        if (currentPlayer === 'cpu') {
            setIsCpuThinking(true);
            
            const cpuTurnTimeout = setTimeout(() => {
                // For now, a very simple CPU: passes its turn.
                // In a real game, this is where CPU logic would go.
                setStatusMessage("CPU passed. Your turn!");
                setCurrentPlayer('player');
                setIsCpuThinking(false);
            }, 2000);

            return () => clearTimeout(cpuTurnTimeout);
        }
    }, [currentPlayer]);


    const getPremiumSquareContent = (premium: string | null) => {
        if (!premium) return null;
        switch (premium) {
            case 'TW': return 'Triple Word';
            case 'DW': return 'Double Word';
            case 'TL': return 'Triple Letter';
            case 'DL': return 'Double Letter';
            default: return null;
        }
    }

    const getPremiumSquareClass = (square: BoardSquare) => {
        const baseClass = "border border-black/20 ";
        if (square.tile) return baseClass + 'bg-green-700/60';
        if (!square.premium) return baseClass + 'bg-green-700/60';
        switch (square.premium) {
            case 'TW': return baseClass + 'bg-red-500';
            case 'DW': return baseClass + 'bg-pink-400';
            case 'TL': return baseClass + 'bg-blue-500';
            case 'DL': return baseClass + 'bg-sky-300';
            default: return baseClass + 'bg-green-700/60';
        }
    }

    const isPlayerTurn = currentPlayer === 'player' && !isCpuThinking;

    return (
        <div className="flex flex-col items-center gap-4 p-2 bg-green-900/80 rounded-lg w-full">
            <div className="w-full max-w-xl flex justify-between items-center text-white px-2">
                <div className={cn("text-center p-2 rounded-lg transition-all", isPlayerTurn && "bg-blue-500/50 ring-2 ring-blue-300")}>
                    <div className="flex items-center gap-2 font-bold"><User /> You</div>
                    <div className="text-2xl font-mono">{scores.player}</div>
                </div>
                <div className="text-center">
                    <p className="font-bold text-lg">{isCpuThinking ? 'CPU is thinking...' : statusMessage}</p>
                    <p className="text-sm">Tiles in bag: {tileBag.length}</p>
                </div>
                <div className={cn("text-center p-2 rounded-lg transition-all", !isPlayerTurn && "bg-red-500/50 ring-2 ring-red-300")}>
                    <div className="flex items-center gap-2 font-bold"><Cpu /> CPU</div>
                    <div className="text-2xl font-mono">{scores.cpu}</div>
                </div>
            </div>

            <div className="grid grid-cols-15 w-full max-w-xl aspect-square p-1 bg-green-800 rounded-md shadow-inner" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
                {board.map((square, index) => (
                    <div
                        key={index}
                        onClick={() => handleBoardSquareClick(index)}
                        className={cn(
                            "relative flex items-center justify-center text-white text-[8px] text-center font-bold uppercase transition-colors",
                            getPremiumSquareClass(square),
                            !square.tile && isPlayerTurn && "cursor-pointer hover:brightness-125"
                        )}
                    >
                        <AnimatePresence>
                            {square.tile ? (
                                <div className="w-full h-full p-0.5"><ScrabbleTile tile={square.tile} /></div>
                            ) : (
                                <span className="p-1 leading-none">{getPremiumSquareContent(square.premium)}</span>
                            )}
                        </AnimatePresence>
                    </div>
                ))}
            </div>

            <div className="w-full max-w-xl p-2 bg-slate-700 rounded-lg shadow-lg space-y-2">
                <div className="flex justify-center items-center gap-1.5 h-16">
                    {playerRack.map((tile, index) => (
                        <div key={index} className="w-12 h-12 md:w-14 md:h-14">
                            {tile && <ScrabbleTile tile={tile} isSelected={selectedRackIndex === index} onClick={() => handleRackTileClick(index)} />}
                        </div>
                    ))}
                </div>
                <div className="flex justify-between items-center gap-2">
                    <div className="flex gap-2">
                        <Button onClick={recallTiles} variant="secondary" size="sm" disabled={turnPlacements.length === 0 || !isPlayerTurn}><CornerDownLeft className="mr-2 h-4 w-4" /> Recall</Button>
                        <Button onClick={submitWord} variant="default" size="sm" className="bg-green-600 hover:bg-green-700" disabled={turnPlacements.length === 0 || !isPlayerTurn}><Send className="mr-2 h-4 w-4" /> Submit</Button>
                    </div>
                    <Button onClick={startGame} variant="destructive" size="sm"><RotateCw className="mr-2 h-4 w-4" /> New Game</Button>
                </div>
            </div>
        </div>
    );
};

export default Scrabble;

    