"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCw, CornerDownLeft, Send, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

type Tile = { letter: string; value: number; id: number; };
type BoardSquare = { tile: Tile | null; premium: string | null; };
type PlacedTile = { tile: Tile; boardIndex: number; rackIndex: number; };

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
    '1,1': 'DW', '1,13': 'DW', '2,2': 'DW', '2,12': 'DW', '3,3': 'DW', '3,11': 'DW', '4,4': 'DW', '4,10': 'DW',
    '10,4': 'DW', '10,10': 'DW', '11,3': 'DW', '11,11': 'DW', '12,2': 'DW', '12,12': 'DW', '13,1': 'DW', '13,13': 'DW', '7,7':'DW',
    '0,3': 'DL', '0,11': 'DL', '2,6': 'DL', '2,8': 'DL', '3,0': 'DL', '3,7': 'DL', '3,14': 'DL', '6,2': 'DL', '6,6': 'DL', '6,8': 'DL', '6,12': 'DL',
    '7,3': 'DL', '7,11': 'DL', '8,2': 'DL', '8,6': 'DL', '8,8': 'DL', '8,12': 'DL', '11,0': 'DL', '11,7': 'DL', '11,14': 'DL', '12,6': 'DL', '12,8': 'DL', '14,3': 'DL', '14,11': 'DL',
    '1,5': 'TL', '1,9': 'TL', '5,1': 'TL', '5,5': 'TL', '5,9': 'TL', '5,13': 'TL',
    '9,1': 'TL', '9,5': 'TL', '9,9': 'TL', '9,13': 'TL', '13,5': 'TL', '13,9': 'TL',
};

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
    const [selectedRackIndex, setSelectedRackIndex] = useState<number | null>(null);
    const [turnPlacements, setTurnPlacements] = useState<PlacedTile[]>([]);
    const [statusMessage, setStatusMessage] = useState("Place your first word!");

    const createTileBag = useCallback(() => {
        let bag: Tile[] = [];
        let id = 0;
        for (const letter in TILE_DISTRIBUTION) {
            for (let i = 0; i < TILE_DISTRIBUTION[letter].count; i++) {
                bag.push({ letter, value: TILE_DISTRIBUTION[letter].value, id: id++ });
            }
        }
        // Shuffle the bag
        for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        return bag;
    }, []);

    const createBoard = useCallback(() => {
        const newBoard = Array(BOARD_SIZE * BOARD_SIZE).fill(null).map((_, index) => {
            const row = Math.floor(index / BOARD_SIZE);
            const col = index % BOARD_SIZE;
            return { tile: null, premium: PREMIUM_SQUARES[`${row},${col}`] || null };
        });
        return newBoard;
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
        const initialRack = Array(7).fill(null);
        
        const { updatedBag, updatedRack } = drawTiles(newBag, initialRack);
        
        setBoard(createBoard());
        setTileBag(updatedBag);
        setPlayerRack(updatedRack);
        setTurnPlacements([]);
        setSelectedRackIndex(null);
        setStatusMessage("Place your first word!");
    }, [createTileBag, createBoard, drawTiles]);

    useEffect(() => {
        startGame();
    }, [startGame]);

    const handleRackTileClick = (index: number) => {
        if(playerRack[index]) {
            setSelectedRackIndex(index === selectedRackIndex ? null : index);
        }
    };
    
    const handleBoardSquareClick = (index: number) => {
        if (selectedRackIndex === null || board[index].tile !== null) return;
        
        const tileToPlace = playerRack[selectedRackIndex];
        if (!tileToPlace) return;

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

        turnPlacements.forEach(placement => {
            newBoard[placement.boardIndex].tile = null;
            newRack[placement.rackIndex] = placement.tile;
        });
        
        setBoard(newBoard);
        setPlayerRack(newRack);
        setTurnPlacements([]);
        setSelectedRackIndex(null);
    };

    const submitWord = () => {
        // NOTE: Word validation and scoring logic to be added here in a future step.
        // For now, we just draw new tiles.
        if (turnPlacements.length === 0) {
            setStatusMessage("You must place at least one tile to submit.");
            return;
        }

        const { updatedBag, updatedRack } = drawTiles(tileBag, playerRack);
        setTileBag(updatedBag);
        setPlayerRack(updatedRack);
        setTurnPlacements([]);
        setStatusMessage("Word submitted! Your turn again.");
    };

    const getPremiumSquareContent = (premium: string | null) => {
        if (!premium) return null;
        switch(premium) {
            case 'TW': return 'Triple Word';
            case 'DW': return 'Double Word';
            case 'TL': return 'Triple Letter';
            case 'DL': return 'Double Letter';
            default: return null;
        }
    }

    const getPremiumSquareClass = (premium: string | null) => {
        if (!premium) return 'bg-green-700/60';
        switch(premium) {
            case 'TW': return 'bg-red-500';
            case 'DW': return 'bg-pink-400';
            case 'TL': return 'bg-blue-500';
            case 'DL': return 'bg-sky-300';
            default: return 'bg-green-700/60';
        }
    }

    return (
        <div className="flex flex-col items-center gap-4 p-2 bg-green-900/80 rounded-lg">
            <div className="grid grid-cols-15 w-full max-w-xl aspect-square p-1 bg-green-800 rounded-md shadow-inner" style={{ gridTemplateColumns: 'repeat(15, minmax(0, 1fr))' }}>
                {board.map((square, index) => (
                    <div 
                        key={index} 
                        onClick={() => handleBoardSquareClick(index)}
                        className={cn(
                            "relative flex items-center justify-center text-white text-[8px] text-center font-bold uppercase transition-colors",
                             getPremiumSquareClass(square.premium),
                             !square.tile && "cursor-pointer hover:brightness-125"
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
                    <p className="text-sm text-yellow-200">Tiles in bag: {tileBag.length}</p>
                    <div className="flex gap-2">
                        <Button onClick={recallTiles} variant="secondary" size="sm" disabled={turnPlacements.length === 0}><CornerDownLeft className="mr-2 h-4 w-4"/> Recall</Button>
                        <Button onClick={submitWord} variant="default" size="sm" className="bg-green-600 hover:bg-green-700"><Send className="mr-2 h-4 w-4"/> Submit</Button>
                        <Button onClick={startGame} variant="destructive" size="sm"><RotateCw className="mr-2 h-4 w-4"/> New Game</Button>
                    </div>
                 </div>
            </div>
             <p className="text-center text-sm text-yellow-300 h-5">{statusMessage}</p>
        </div>
    );
};

export default Scrabble;
