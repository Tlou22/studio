
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { RotateCw, User, Cpu, Award } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

type Player = 'User' | 'AI';
type LineState = { owner: Player | null };
type BoxState = { owner: Player | null };

const PlayerIcon = ({ player }: { player: Player }) => {
    if (player === 'User') return <User className="h-6 w-6 text-blue-400" />;
    return <Cpu className="h-6 w-6 text-red-400" />;
};

const DotsAndBoxes = () => {
    const [gridSize, setGridSize] = useState(3);
    const [difficulty, setDifficulty] = useState('easy');
    const [gameState, setGameState] = useState<'setup' | 'playing' | 'over'>('setup');
    const [horizontalLines, setHorizontalLines] = useState<LineState[][]>([]);
    const [verticalLines, setVerticalLines] = useState<LineState[][]>([]);
    const [boxes, setBoxes] = useState<BoxState[][]>([]);
    const [currentPlayer, setCurrentPlayer] = useState<Player>('User');
    const [scores, setScores] = useState({ User: 0, AI: 0 });
    const [winner, setWinner] = useState<Player | 'Draw' | null>(null);
    const [isAiThinking, setIsAiThinking] = useState(false);
    
    const [totalWins, setTotalWins] = useState(0);

    useEffect(() => {
        try {
            const wins = localStorage.getItem('dotsAndBoxesWins');
            setTotalWins(wins ? parseInt(wins, 10) : 0);
        } catch (e) { console.error(e); }
    }, []);

    const initializeBoard = useCallback((size: number) => {
        const hLines = Array(size + 1).fill(null).map(() => Array(size).fill({ owner: null }));
        const vLines = Array(size).fill(null).map(() => Array(size + 1).fill({ owner: null }));
        const gameBoxes = Array(size).fill(null).map(() => Array(size).fill({ owner: null }));
        setHorizontalLines(hLines);
        setVerticalLines(vLines);
        setBoxes(gameBoxes);
        setScores({ User: 0, AI: 0 });
        setCurrentPlayer('User');
        setWinner(null);
        setGameState('playing');
    }, []);

    const handleLineClick = useCallback(async (row: number, col: number, type: 'horizontal' | 'vertical') => {
        if (gameState !== 'playing' || currentPlayer !== 'User' || isAiThinking) return;

        let isMoveValid = false;
        if (type === 'horizontal' && !horizontalLines[row][col].owner) {
            const newLines = horizontalLines.map(r => r.slice());
            newLines[row][col] = { owner: 'User' };
            setHorizontalLines(newLines);
            isMoveValid = true;
        } else if (type === 'vertical' && !verticalLines[row][col].owner) {
            const newLines = verticalLines.map(r => r.slice());
            newLines[row][col] = { owner: 'User' };
            setVerticalLines(newLines);
            isMoveValid = true;
        }

        if (isMoveValid) {
            const { newBoxes, boxesCompleted } = checkForCompletedBox(row, col, type, 'User');
            
            if (boxesCompleted > 0) {
                 setBoxes(newBoxes);
                 setScores(s => ({ ...s, User: s.User + boxesCompleted }));
                 checkGameOver(newBoxes);
            } else {
                 setCurrentPlayer('AI');
            }
        }
    }, [gameState, currentPlayer, isAiThinking, horizontalLines, verticalLines]);

    const checkForCompletedBox = useCallback((row: number, col: number, type: 'horizontal' | 'vertical', player: Player) => {
        let boxesCompleted = 0;
        const newBoxes = boxes.map(r => r.map(b => ({...b})));

        if (type === 'horizontal') {
            // Check box below
            if (row < gridSize) {
                if (horizontalLines[row+1]?.[col]?.owner && verticalLines[row]?.[col]?.owner && verticalLines[row]?.[col+1]?.owner) {
                    if (!newBoxes[row][col].owner) {
                        newBoxes[row][col].owner = player;
                        boxesCompleted++;
                    }
                }
            }
            // Check box above
            if (row > 0) {
                 if (horizontalLines[row-1]?.[col]?.owner && verticalLines[row-1]?.[col]?.owner && verticalLines[row-1]?.[col+1]?.owner) {
                    if (!newBoxes[row-1][col].owner) {
                        newBoxes[row-1][col].owner = player;
                        boxesCompleted++;
                    }
                }
            }
        } else { // vertical
             // Check box to the right
            if (col < gridSize) {
                if (verticalLines[row]?.[col+1]?.owner && horizontalLines[row]?.[col]?.owner && horizontalLines[row+1]?.[col]?.owner) {
                    if (!newBoxes[row][col].owner) {
                        newBoxes[row][col].owner = player;
                        boxesCompleted++;
                    }
                }
            }
            // Check box to the left
            if (col > 0) {
                if (verticalLines[row]?.[col-1]?.owner && horizontalLines[row]?.[col-1]?.owner && horizontalLines[row+1]?.[col-1]?.owner) {
                    if (!newBoxes[row][col-1].owner) {
                        newBoxes[row][col-1].owner = player;
                        boxesCompleted++;
                    }
                }
            }
        }
        return { newBoxes, boxesCompleted };
    }, [boxes, horizontalLines, verticalLines, gridSize]);

    const checkGameOver = (currentBoxes: BoxState[][]) => {
        const totalBoxes = gridSize * gridSize;
        const currentScore = currentBoxes.flat().filter(b => b.owner).length;
        if (currentScore === totalBoxes) {
            setGameState('over');
            let newTotalWins = totalWins;
            if (scores.User > scores.AI) {
                setWinner('User');
                newTotalWins++;
            } else if (scores.AI > scores.User) {
                setWinner('AI');
            } else {
                setWinner('Draw');
            }
            setTotalWins(newTotalWins);
            try { localStorage.setItem('dotsAndBoxesWins', String(newTotalWins)); } catch(e) { console.error(e); }
            return true;
        }
        return false;
    };
    
    const aiTurn = useCallback(async () => {
        if (gameState !== 'playing') return;
        setIsAiThinking(true);
        await new Promise(res => setTimeout(res, 500 + Math.random() * 500));

        let moveMade = false;
        let tempH = horizontalLines.map(r => r.slice());
        let tempV = verticalLines.map(r => r.slice());
        let tempBoxes = boxes.map(r => r.map(b => ({...b})));

        // --- AI LOGIC ---
        // 1. Find a move that completes a box
        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                 const lines = [
                    { r, c, type: 'h', line: tempH[r][c], count: [tempH[r+1]?.[c], tempV[r]?.[c], tempV[r]?.[c+1]].filter(Boolean).filter(l => l.owner).length },
                    { r, c:c+1, type: 'v', line: tempV[r][c+1], count: [tempH[r]?.[c], tempH[r+1]?.[c], tempV[r]?.[c]].filter(Boolean).filter(l => l.owner).length },
                    { r:r+1, c, type: 'h', line: tempH[r+1][c], count: [tempH[r]?.[c], tempV[r]?.[c], tempV[r]?.[c+1]].filter(Boolean).filter(l => l.owner).length },
                    { r, c, type: 'v', line: tempV[r][c], count: [tempH[r]?.[c], tempH[r+1]?.[c], tempV[r]?.[c+1]].filter(Boolean).filter(l => l.owner).length }
                ];
                const winningMove = lines.find(l => !l.line.owner && l.count === 3);

                if (winningMove) {
                    if (winningMove.type === 'h') tempH[winningMove.r][winningMove.c] = { owner: 'AI' };
                    else tempV[winningMove.r][winningMove.c] = { owner: 'AI' };
                    
                    const { newBoxes, boxesCompleted } = checkForCompletedBox(winningMove.r, winningMove.c, winningMove.type as 'horizontal' | 'vertical', 'AI');
                    if (boxesCompleted > 0) {
                        tempBoxes = newBoxes;
                        setScores(s => ({ ...s, AI: s.AI + boxesCompleted }));
                    }
                    moveMade = true;
                    break;
                }
            }
            if(moveMade) break;
        }

        // 2. If no winning move, find a safe move (doesn't give opponent a box)
        if (!moveMade) {
             const availableMoves: { r: number, c: number, type: 'h' | 'v' }[] = [];
             for (let r = 0; r <= gridSize; r++) for (let c = 0; c < gridSize; c++) if (!tempH[r][c].owner) availableMoves.push({ r, c, type: 'h' });
             for (let r = 0; r < gridSize; r++) for (let c = 0; c <= gridSize; c++) if (!tempV[r][c].owner) availableMoves.push({ r, c, type: 'v' });
            
            const safeMoves = availableMoves.filter(move => {
                const box1Lines = move.type === 'h' ? [tempH[move.r+1]?.[move.c], tempV[move.r]?.[move.c], tempV[move.r]?.[move.c+1]] : [tempV[move.r]?.[move.c+1], tempH[move.r]?.[move.c], tempH[move.r+1]?.[move.c]];
                const box2Lines = move.type === 'h' ? [tempH[move.r-1]?.[move.c], tempV[move.r-1]?.[move.c], tempV[move.r-1]?.[move.c+1]] : [tempV[move.r]?.[move.c-1], tempH[move.r]?.[move.c-1], tempH[move.r+1]?.[move.c-1]];
                return box1Lines.filter(l => l?.owner).length < 2 && box2Lines.filter(l => l?.owner).length < 2;
            });
            
            const movePool = safeMoves.length > 0 ? safeMoves : availableMoves;
            if(movePool.length > 0) {
                const randomMove = movePool[Math.floor(Math.random() * movePool.length)];
                if (randomMove.type === 'h') tempH[randomMove.r][randomMove.c] = { owner: 'AI' };
                else tempV[randomMove.r][randomMove.c] = { owner: 'AI' };
                moveMade = true;
            }
        }
        
        setHorizontalLines(tempH);
        setVerticalLines(tempV);
        setBoxes(tempBoxes);

        if (checkGameOver(tempBoxes)) {
            setIsAiThinking(false);
            return;
        }

        // Check if the move completed a box, if so, AI gets another turn
        const { boxesCompleted } = checkForCompletedBox(0, 0, 'horizontal', 'AI'); // This check is just for the turn logic
        if (moveMade && boxesCompleted > 0) {
            aiTurn(); // Recursive call for another turn
        } else {
            setCurrentPlayer('User');
            setIsAiThinking(false);
        }

    }, [gameState, horizontalLines, verticalLines, boxes, gridSize, checkForCompletedBox]);

    useEffect(() => {
        if (currentPlayer === 'AI' && gameState === 'playing' && !isAiThinking) {
            aiTurn();
        }
    }, [currentPlayer, gameState, aiTurn, isAiThinking]);


    const renderGrid = () => {
        const gridElements = [];
        for (let r = 0; r < gridSize * 2 + 1; r++) {
            for (let c = 0; c < gridSize * 2 + 1; c++) {
                const isDotRow = r % 2 === 0;
                const isDotCol = c % 2 === 0;
                const key = `${r}-${c}`;

                if (isDotRow && isDotCol) {
                    gridElements.push(<div key={key} className="bg-primary/50 rounded-full" />);
                } else if (isDotRow && !isDotCol) {
                    const row = r / 2;
                    const col = (c - 1) / 2;
                    const line = horizontalLines[row]?.[col];
                    gridElements.push(
                        <div key={key} className="relative flex items-center justify-center cursor-pointer group" onClick={() => handleLineClick(row, col, 'horizontal')}>
                            <div className={cn("absolute w-full h-1 transition-colors", line?.owner ? (line.owner === 'User' ? 'bg-blue-500' : 'bg-red-500') : 'bg-border/50 group-hover:bg-primary/50')} />
                        </div>
                    );
                } else if (!isDotRow && isDotCol) {
                     const row = (r - 1) / 2;
                     const col = c / 2;
                     const line = verticalLines[row]?.[col];
                    gridElements.push(
                        <div key={key} className="relative flex items-center justify-center cursor-pointer group" onClick={() => handleLineClick(row, col, 'vertical')}>
                           <div className={cn("absolute h-full w-1 transition-colors", line?.owner ? (line.owner === 'User' ? 'bg-blue-500' : 'bg-red-500') : 'bg-border/50 group-hover:bg-primary/50')} />
                        </div>
                    );
                } else {
                    const row = (r - 1) / 2;
                    const col = (c - 1) / 2;
                    const box = boxes[row]?.[col];
                    gridElements.push(
                        <div key={key} className={cn("flex items-center justify-center transition-colors", box?.owner && (box.owner === 'User' ? 'bg-blue-500/20' : 'bg-red-500/20'))}>
                            {box?.owner && <PlayerIcon player={box.owner} />}
                        </div>
                    );
                }
            }
        }
        return gridElements;
    };
    
    if (gameState === 'setup') {
        return (
            <div className="w-full max-w-md mx-auto p-4">
                <Card>
                    <CardContent className="p-6 space-y-6">
                        <div className="text-center">
                            <h3 className="text-xl font-semibold">Game Setup</h3>
                            <p className="text-muted-foreground">Choose your settings</p>
                        </div>
                        <div className="space-y-4">
                            <Label>Grid Size</Label>
                            <RadioGroup defaultValue={String(gridSize)} onValueChange={(v) => setGridSize(Number(v))} className="flex gap-4">
                                {[3,4,5,6].map(size => (
                                    <div key={size} className="flex items-center space-x-2">
                                        <RadioGroupItem value={String(size)} id={`size-${size}`} />
                                        <Label htmlFor={`size-${size}`}>{size}x{size}</Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                        <div className="space-y-4">
                            <Label>AI Difficulty (Total Wins: {totalWins})</Label>
                             <RadioGroup defaultValue={difficulty} onValueChange={setDifficulty} className="flex gap-4">
                                <div className="flex items-center space-x-2"><RadioGroupItem value="easy" id="easy" /><Label htmlFor="easy">Easy</Label></div>
                                <div className="flex items-center space-x-2"><RadioGroupItem value="medium" id="medium" /><Label htmlFor="medium">Medium</Label></div>
                                <div className="flex items-center space-x-2"><RadioGroupItem value="hard" id="hard" /><Label htmlFor="hard">Hard</Label></div>
                            </RadioGroup>
                        </div>
                        <Button onClick={() => initializeBoard(gridSize)} className="w-full">Start Game</Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="flex flex-col items-center gap-4 py-4">
             <AnimatePresence>
                {gameState === 'over' && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center gap-2 p-4 rounded-lg bg-card border"
                    >
                         <Award className="h-10 w-10 text-yellow-400" />
                        <h2 className="text-2xl font-bold">
                            {winner === 'Draw' ? "It's a Draw!" : `${winner} Wins!`}
                        </h2>
                        <div className="flex gap-4">
                           <Button onClick={() => initializeBoard(gridSize)}>Play Again</Button>
                           <Button variant="outline" onClick={() => setGameState('setup')}>Change Settings</Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <div className="flex justify-between items-center w-full max-w-lg px-2">
                <div className={cn("flex items-center gap-2 p-2 rounded-md", currentPlayer === 'User' && gameState === 'playing' && 'bg-blue-500/20')}>
                    <User className="h-5 w-5 text-blue-500"/>
                    <span className="font-bold text-lg">{scores.User}</span>
                </div>
                <h3 className="text-xl font-semibold text-muted-foreground">
                    {gameState === 'playing' ? (isAiThinking ? 'AI Thinking...' : `${currentPlayer}'s Turn`) : ''}
                </h3>
                 <div className={cn("flex items-center gap-2 p-2 rounded-md", currentPlayer === 'AI' && gameState === 'playing' && 'bg-red-500/20')}>
                    <span className="font-bold text-lg">{scores.AI}</span>
                    <Cpu className="h-5 w-5 text-red-500"/>
                </div>
            </div>

            <div
                className="grid aspect-square w-full max-w-sm"
                style={{
                    gridTemplateColumns: `1rem repeat(${gridSize}, 1fr 1rem)`,
                    gridTemplateRows: `1rem repeat(${gridSize}, 1fr 1rem)`,
                }}
            >
                {horizontalLines.length > 0 && renderGrid()}
            </div>

            <Button onClick={() => setGameState('setup')} variant="ghost">
                <RotateCw className="mr-2 h-4 w-4" /> End Game
            </Button>
        </div>
    );
};

export default DotsAndBoxes;

    