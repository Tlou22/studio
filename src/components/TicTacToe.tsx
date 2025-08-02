
"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RotateCw } from 'lucide-react';
import useSound from 'use-sound';

// Player types
type Player = 'X' | 'O';
type SquareValue = Player | null;

// Player icon component
const PlayerIcon = ({ player }: { player: Player }) => {
    if (player === 'X') return <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
    if (player === 'O') return <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><circle cx="12" cy="12" r="10"></circle></svg>;
    return null;
}

const TicTacToe = () => {
    const [board, setBoard] = useState<SquareValue[]>(Array(9).fill(null));
    const [currentPlayer, setCurrentPlayer] = useState<Player>('X');
    const [winner, setWinner] = useState<Player | 'Draw' | null>(null);
    const [isCpuThinking, setIsCpuThinking] = useState(false);
    const [scores, setScores] = useState({ X: 0, O: 0 });

    const [playGameOver] = useSound('/audio/gameover.wav');

    const winningCombos = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
        [0, 4, 8], [2, 4, 6], // diagonals
    ];

    // Load and save scores from/to localStorage
    useEffect(() => {
        try {
            const savedScores = localStorage.getItem('ticTacToeScores');
            if (savedScores) {
                setScores(JSON.parse(savedScores));
            }
        } catch (error) {
            console.error("Could not load scores from localStorage", error);
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('ticTacToeScores', JSON.stringify(scores));
        } catch (error) {
            console.error("Could not save scores to localStorage", error);
        }
    }, [scores]);

    const checkWinner = useCallback((currentBoard: SquareValue[]) => {
        for (let combo of winningCombos) {
            const [a, b, c] = combo;
            if (currentBoard[a] && currentBoard[a] === currentBoard[b] && currentBoard[a] === currentBoard[c]) {
                return currentBoard[a];
            }
        }
        if (currentBoard.every(square => square !== null)) {
            return 'Draw';
        }
        return null;
    }, [winningCombos]);

    useEffect(() => {
        if (winner === 'O') { // 'O' is the CPU, so this is a loss for the user
            playGameOver();
        }
    }, [winner, playGameOver]);

    const handleClick = useCallback((index: number) => {
        if (board[index] || winner) {
            return;
        }
        const newBoard = [...board];
        newBoard[index] = currentPlayer;
        setBoard(newBoard);

        const newWinner = checkWinner(newBoard);
        if (newWinner) {
            setWinner(newWinner);
            if (newWinner !== 'Draw') {
                setScores(prev => ({ ...prev, [newWinner]: prev[newWinner] + 1 }));
            }
        } else {
            setCurrentPlayer(p => p === 'X' ? 'O' : 'X');
        }
    }, [board, winner, currentPlayer, checkWinner]);
    
    // CPU logic with adaptive difficulty
    useEffect(() => {
        if (winner || currentPlayer === 'X') return;

        setIsCpuThinking(true);
        const timer = setTimeout(() => {
            // Determine difficulty based on score difference
            const scoreDifference = scores.X - scores.O;
            let difficulty: 'easy' | 'medium' | 'hard';
            if (scoreDifference <= 1) {
                difficulty = 'easy';
            } else if (scoreDifference <= 3) {
                difficulty = 'medium';
            } else {
                difficulty = 'hard';
            }
            
            const availableSquares = board.map((val, idx) => val === null ? idx : null).filter(val => val !== null) as number[];

            // Decide move strategy based on difficulty
            let moveStrategy: 'smart' | 'random' = 'smart';
            const randomChance = Math.random();

            if (difficulty === 'easy' && randomChance < 0.6) { // 60% chance of random move
                moveStrategy = 'random';
            } else if (difficulty === 'medium' && randomChance < 0.3) { // 30% chance of random move
                moveStrategy = 'random';
            }
            
            // Make a random move if strategy is random
            if (moveStrategy === 'random' && availableSquares.length > 0) {
                const randomMove = availableSquares[Math.floor(Math.random() * availableSquares.length)];
                handleClick(randomMove);
                setIsCpuThinking(false);
                return;
            }

            // --- Smart move logic ---
            const findMove = (player: Player, currentBoard: SquareValue[]): number | null => {
                for (const combo of winningCombos) {
                    const [a, b, c] = combo;
                    const line = [currentBoard[a], currentBoard[b], currentBoard[c]];
                    if (line.filter(p => p === player).length === 2 && line.includes(null)) {
                        return combo.find(i => currentBoard[i] === null)!;
                    }
                }
                return null;
            };

            // 1. Win
            let move = findMove('O', board);
            if (move !== null) { handleClick(move); setIsCpuThinking(false); return; }

            // 2. Block
            move = findMove('X', board);
            if (move !== null) { handleClick(move); setIsCpuThinking(false); return; }
            
            // 3. Heuristic: Center, Corners, Sides
            if (availableSquares.includes(4)) { handleClick(4); setIsCpuThinking(false); return; }
            
            const corners = [0, 2, 6, 8].filter(i => availableSquares.includes(i));
            if (corners.length > 0) { handleClick(corners[Math.floor(Math.random() * corners.length)]); setIsCpuThinking(false); return; }
            
            if (availableSquares.length > 0) {
              handleClick(availableSquares[Math.floor(Math.random() * availableSquares.length)]);
            }
            
            setIsCpuThinking(false);
        }, 700);

        return () => clearTimeout(timer);
    }, [currentPlayer, winner, board, handleClick, winningCombos, scores]);


    const resetGame = (fullReset = false) => {
        setBoard(Array(9).fill(null));
        setCurrentPlayer('X');
        setWinner(null);
        setIsCpuThinking(false);
        if(fullReset) {
            setScores({ X: 0, O: 0 });
        }
    };

    const renderSquare = (index: number) => {
        return (
            <button
                className="w-20 h-20 md:w-24 md:h-24 bg-card border border-border flex items-center justify-center rounded-lg transition-colors hover:bg-accent disabled:cursor-not-allowed"
                onClick={() => handleClick(index)}
                disabled={!!board[index] || !!winner || isCpuThinking || currentPlayer === 'O'}
                aria-label={`Square ${index + 1}, value: ${board[index] || 'empty'}`}
            >
                {board[index] && <PlayerIcon player={board[index] as Player} />}
            </button>
        );
    };

    const getStatusMessage = () => {
        if (winner) {
            if (winner === 'Draw') return "It's a Draw!";
            return winner === 'X' ? "You Win!" : "CPU Wins!";
        }
        if (isCpuThinking) return "CPU is thinking...";
        return "Your Turn";
    };

    const getDifficulty = () => {
        const scoreDifference = scores.X - scores.O;
        if (scoreDifference <= 1) return { level: 'Easy', color: 'text-green-500' };
        if (scoreDifference <= 3) return { level: 'Medium', color: 'text-yellow-500' };
        return { level: 'Hard', color: 'text-red-500' };
    };

    return (
        <div className="flex flex-col items-center gap-8 py-4">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-center text-primary text-2xl">Scoreboard</CardTitle>
                </CardHeader>
                <CardContent>
                     <div className="flex justify-around text-xl font-bold">
                        <div className="text-center">
                            <p className="flex items-center justify-center gap-2 text-blue-500"><PlayerIcon player='X' /> You</p>
                            <p className="text-2xl">{scores.X}</p>
                        </div>
                        <div className="text-center">
                            <p className="flex items-center justify-center gap-2 text-red-500"><PlayerIcon player='O' /> CPU</p>
                            <p className="text-2xl">{scores.O}</p>
                        </div>
                    </div>
                    <div className="text-center mt-4">
                        <p className="text-sm text-muted-foreground">Difficulty: <span className={`font-bold ${getDifficulty().color}`}>{getDifficulty().level}</span></p>
                    </div>
                </CardContent>
            </Card>

            <h2 className="text-2xl font-bold">{getStatusMessage()}</h2>
            
            <div className="grid grid-cols-3 gap-2">
                {board.map((_, i) => renderSquare(i))}
            </div>

            <div className="flex gap-4 mt-4">
                 <Button onClick={() => resetGame(false)} disabled={!winner && isCpuThinking} className="bg-primary/80 hover:bg-primary/90">
                    <RotateCw className="mr-2"/> {winner ? "Play Again" : "New Game"}
                </Button>
                 <Button onClick={() => resetGame(true)} variant="outline">
                    Reset Score
                </Button>
            </div>
        </div>
    );
};

export default TicTacToe;
