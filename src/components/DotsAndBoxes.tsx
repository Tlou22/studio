
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { RotateCw, User, Cpu, Award } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import useSound from 'use-sound';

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

    const [aiJustScored, setAiJustScored] = useState(false);
    const [playGameOver] = useSound('/audio/gameover.wav');

    useEffect(() => {
        try {
            const wins = localStorage.getItem('dotsAndBoxesWins');
            setTotalWins(wins ? parseInt(wins, 10) : 0);
        } catch (e) { console.error(e); }
    }, []);
    
    useEffect(() => {
        if (winner === 'AI') {
            playGameOver();
        }
    }, [winner, playGameOver]);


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
        setAiJustScored(false);
    }, []);

    const checkForCompletedBox = useCallback((row: number, col: number, type: 'horizontal' | 'vertical', player: Player, currentH: LineState[][], currentV: LineState[][], currentB: BoxState[][]) => {
        let boxesCompleted = 0;
        const newBoxes = currentB.map(r => r.map(b => ({...b})));

        const checkCompletion = (r: number, c: number) => {
            if (r >= 0 && r < gridSize && c >= 0 && c < gridSize) {
                if (
                    currentH[r][c].owner &&
                    currentH[r+1][c].owner &&
                    currentV[r][c].owner &&
                    currentV[r][c+1].owner &&
                    !newBoxes[r][c].owner
                ) {
                    newBoxes[r][c].owner = player;
                    boxesCompleted++;
                }
            }
        };

        if (type === 'horizontal') {
            checkCompletion(row - 1, col); // Box above
            checkCompletion(row, col);     // Box below
        } else { // vertical
            checkCompletion(row, col - 1); // Box to the left
            checkCompletion(row, col);     // Box to the right
        }
        
        return { newBoxes, boxesCompleted };
    }, [gridSize]);

    const checkGameOver = useCallback((currentScores: {User: number, AI: number}) => {
        const totalBoxes = gridSize * gridSize;
        const currentTotalScore = currentScores.User + currentScores.AI;

        if (currentTotalScore === totalBoxes) {
            setGameState('over');
            let newTotalWins = totalWins;
            if (currentScores.User > currentScores.AI) {
                setWinner('User');
                newTotalWins++;
            } else if (currentScores.AI > currentScores.User) {
                setWinner('AI');
            } else {
                setWinner('Draw');
            }
            setTotalWins(newTotalWins);
            try { localStorage.setItem('dotsAndBoxesWins', String(newTotalWins)); } catch(e) { console.error(e); }
            return true;
        }
        return false;
    }, [gridSize, totalWins]);
    
    const handleLineClick = useCallback((row: number, col: number, type: 'horizontal' | 'vertical') => {
        if (gameState !== 'playing' || currentPlayer !== 'User' || isAiThinking) return;

        let isMoveValid = false;
        let tempH = horizontalLines;
        let tempV = verticalLines;
        let tempB = boxes;

        if (type === 'horizontal' && !horizontalLines[row][col].owner) {
            tempH = horizontalLines.map((r, i) => i === row ? r.map((c, j) => j === col ? { owner: 'User' } : c) : r);
            isMoveValid = true;
        } else if (type === 'vertical' && !verticalLines[row][col].owner) {
            tempV = verticalLines.map((r, i) => i === row ? r.map((c, j) => j === col ? { owner: 'User' } : c) : r);
            isMoveValid = true;
        }

        if (isMoveValid) {
            const { newBoxes, boxesCompleted } = checkForCompletedBox(row, col, type, 'User', tempH, tempV, tempB);
            
            setHorizontalLines(tempH);
            setVerticalLines(tempV);

            if (boxesCompleted > 0) {
                const newScores = { ...scores, User: scores.User + boxesCompleted };
                 setBoxes(newBoxes);
                 setScores(newScores);
                 checkGameOver(newScores);
            } else {
                 setCurrentPlayer('AI');
            }
        }
    }, [gameState, currentPlayer, isAiThinking, horizontalLines, verticalLines, boxes, checkForCompletedBox, checkGameOver, scores]);
    
    const aiTurn = useCallback(() => {
        if (gameState !== 'playing') return;

        setIsAiThinking(true);
        setTimeout(() => {
            // --- ADAPTIVE AI LOGIC ---
            let moveStrategy: 'smart' | 'random' = 'smart';
            const randomChance = Math.random();
            let mistakeProbability = 0;

            // Base mistake probability on difficulty
            if (difficulty === 'easy') mistakeProbability = 0.5;
            if (difficulty === 'medium') mistakeProbability = 0.25;
            if (difficulty === 'hard') mistakeProbability = 0.05;

            // Reduce mistake probability based on player wins (it gets harder)
            // For every 2 wins, reduce mistake chance by 10% of its current value
            mistakeProbability *= Math.pow(0.9, Math.floor(totalWins / 2));

            if (randomChance < mistakeProbability) {
                moveStrategy = 'random';
            }

            const availableMoves: { r: number, c: number, type: 'horizontal' | 'vertical' }[] = [];
            for (let r = 0; r <= gridSize; r++) for (let c = 0; c < gridSize; c++) if (!horizontalLines[r][c].owner) availableMoves.push({ r, c, type: 'horizontal' });
            for (let r = 0; r < gridSize; r++) for (let c = 0; c <= gridSize; c++) if (!verticalLines[r][c].owner) availableMoves.push({ r, c, type: 'vertical' });

            if (availableMoves.length === 0) {
                setIsAiThinking(false);
                checkGameOver(scores);
                return;
            }

            let bestMove: { r: number, c: number, type: 'horizontal' | 'vertical' } | null = null;
            
            if (moveStrategy === 'random') {
                bestMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
            } else {
                // --- SMART AI LOGIC ---
                let maxBoxes = -1;

                // 1. Find a move that completes a box
                for (const move of availableMoves) {
                    const tempH = move.type === 'horizontal' ? horizontalLines.map((row, i) => i === move.r ? row.map((cell, j) => j === move.c ? { owner: 'AI' } : cell) : row) : horizontalLines;
                    const tempV = move.type === 'vertical' ? verticalLines.map((row, i) => i === move.r ? row.map((cell, j) => j === move.c ? { owner: 'AI' } : cell) : row) : verticalLines;
                    const { boxesCompleted } = checkForCompletedBox(move.r, move.c, move.type, 'AI', tempH, tempV, boxes);
                    if (boxesCompleted > maxBoxes) {
                        maxBoxes = boxesCompleted;
                        bestMove = move;
                    }
                }
                
                // 2. If no box can be completed, find a "safe" move
                if (maxBoxes <= 0) {
                    const safeMoves = availableMoves.filter(move => {
                        const tempHCopy = horizontalLines.map(row => [...row]);
                        const tempVCopy = verticalLines.map(row => [...row]);
                        if (move.type === 'horizontal') tempHCopy[move.r][move.c] = { owner: 'AI' };
                        else tempVCopy[move.r][move.c] = { owner: 'AI' };

                        const countLinesAroundBox = (r: number, c: number) => {
                            let count = 0;
                            if (tempHCopy[r]?.[c]?.owner) count++;
                            if (tempHCopy[r + 1]?.[c]?.owner) count++;
                            if (tempVCopy[r]?.[c]?.owner) count++;
                            if (tempVCopy[r]?.[c + 1]?.owner) count++;
                            return count;
                        };

                        let givesOpponentBox = false;
                        if (move.type === 'horizontal') {
                            if (move.r > 0 && countLinesAroundBox(move.r - 1, move.c) === 3) givesOpponentBox = true;
                            if (move.r < gridSize && countLinesAroundBox(move.r, move.c) === 3) givesOpponentBox = true;
                        } else { // vertical
                            if (move.c > 0 && countLinesAroundBox(move.r, move.c - 1) === 3) givesOpponentBox = true;
                            if (move.c < gridSize && countLinesAroundBox(move.r, move.c) === 3) givesOpponentBox = true;
                        }
                        return !givesOpponentBox;
                    });
                    
                    const movePool = safeMoves.length > 0 ? safeMoves : availableMoves;
                    bestMove = movePool[Math.floor(Math.random() * movePool.length)];
                }
            }
            
            if (bestMove) {
                const { r, c, type } = bestMove;
                let newH = horizontalLines;
                let newV = verticalLines;

                if (type === 'horizontal') {
                    newH = horizontalLines.map((row, i) => i === r ? row.map((cell, j) => j === c ? { owner: 'AI' } : cell) : row);
                    setHorizontalLines(newH);
                } else { // Vertical
                    newV = verticalLines.map((row, i) => i === r ? row.map((cell, j) => j === c ? { owner: 'AI' } : cell) : row);
                    setVerticalLines(newV);
                }
                
                const { newBoxes, boxesCompleted } = checkForCompletedBox(r, c, type, 'AI', newH, newV, boxes);
                
                if (boxesCompleted > 0) {
                    const newScores = { ...scores, AI: scores.AI + boxesCompleted };
                    setBoxes(newBoxes);
                    setScores(newScores);
                    setAiJustScored(true);
                    if (checkGameOver(newScores)) {
                        setAiJustScored(false);
                    }
                } else {
                    setCurrentPlayer('User');
                    setAiJustScored(false);
                }
            } else {
                checkGameOver(scores);
            }
            setIsAiThinking(false);
        }, 500);
    }, [gameState, horizontalLines, verticalLines, boxes, gridSize, checkForCompletedBox, checkGameOver, scores, difficulty, totalWins]);
    
    useEffect(() => {
        if (gameState === 'playing' && currentPlayer === 'AI' && !isAiThinking) {
            aiTurn();
        }
    }, [gameState, currentPlayer, isAiThinking, aiTurn]);

    useEffect(() => {
        if (aiJustScored && gameState === 'playing') {
            setAiJustScored(false);
            setCurrentPlayer('AI');
        }
    }, [scores, aiJustScored, gameState]);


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
                        <div key={key} className="relative flex items-center justify-center cursor-pointer group p-1" onClick={() => handleLineClick(row, col, 'horizontal')}>
                            <div className={cn("absolute w-full h-1 transition-colors", line?.owner ? (line.owner === 'User' ? 'bg-blue-500' : 'bg-red-500') : 'bg-border/50 group-hover:bg-primary/50')} />
                        </div>
                    );
                } else if (!isDotRow && isDotCol) {
                     const row = (r - 1) / 2;
                     const col = c / 2;
                     const line = verticalLines[row]?.[col];
                    gridElements.push(
                        <div key={key} className="relative flex items-center justify-center cursor-pointer group p-1" onClick={() => handleLineClick(row, col, 'vertical')}>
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
                            <RadioGroup defaultValue={String(gridSize)} onValueChange={(v) => setGridSize(Number(v) as 3 | 4)} className="flex gap-4">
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
                            <p className="text-xs text-muted-foreground">The AI will get harder automatically the more you win.</p>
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

    