"use client";

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RotateCw } from 'lucide-react';

const PlayerIcon = ({ player }: { player: 'X' | 'O' }) => {
    if (player === 'X') return <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
    if (player === 'O') return <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500"><circle cx="12" cy="12" r="10"></circle></svg>;
    return null;
}

type Player = 'X' | 'O';
type SquareValue = Player | null;

const TicTacToe = () => {
    const [board, setBoard] = useState<SquareValue[]>(Array(9).fill(null));
    const [currentPlayer, setCurrentPlayer] = useState<Player>('X');
    const [winner, setWinner] = useState<Player | 'Draw' | null>(null);
    const [scores, setScores] = useState({ X: 0, O: 0 });

    const winningCombos = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
        [0, 4, 8], [2, 4, 6], // diagonals
    ];

    useEffect(() => {
        const checkWinner = () => {
            for (let combo of winningCombos) {
                const [a, b, c] = combo;
                if (board[a] && board[a] === board[b] && board[a] === board[c]) {
                    return board[a];
                }
            }
            return null;
        };

        const calculatedWinner = checkWinner();
        if (calculatedWinner) {
            setWinner(calculatedWinner);
            setScores(prev => ({ ...prev, [calculatedWinner]: prev[calculatedWinner] + 1 }));
        } else if (board.every(square => square !== null)) {
            setWinner('Draw');
        }
    }, [board]);

    const handleClick = (index: number) => {
        if (board[index] || winner) {
            return;
        }
        const newBoard = [...board];
        newBoard[index] = currentPlayer;
        setBoard(newBoard);
        setCurrentPlayer(currentPlayer === 'X' ? 'O' : 'X');
    };

    const resetGame = (fullReset = false) => {
        setBoard(Array(9).fill(null));
        setCurrentPlayer('X');
        setWinner(null);
        if(fullReset) {
            setScores({ X: 0, O: 0 });
        }
    };

    const renderSquare = (index: number) => {
        return (
            <button
                className="w-20 h-20 md:w-24 md:h-24 bg-card border border-border flex items-center justify-center rounded-lg transition-colors hover:bg-accent disabled:cursor-not-allowed"
                onClick={() => handleClick(index)}
                disabled={!!board[index] || !!winner}
                aria-label={`Square ${index + 1}, value: ${board[index] || 'empty'}`}
            >
                {board[index] && <PlayerIcon player={board[index] as Player} />}
            </button>
        );
    };

    const getStatusMessage = () => {
        if (winner) {
            return winner === 'Draw' ? "It's a Draw!" : `Player ${winner} Wins!`;
        }
        return `Player ${currentPlayer}'s Turn`;
    };

    return (
        <div className="flex flex-col items-center gap-8 py-4">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-center text-primary text-2xl">Scoreboard</CardTitle>
                </CardHeader>
                <CardContent className="flex justify-around text-xl font-bold">
                    <div className="text-center">
                        <p className="flex items-center justify-center gap-2 text-blue-500"><PlayerIcon player='X' /> Player X</p>
                        <p className="text-2xl">{scores.X}</p>
                    </div>
                    <div className="text-center">
                        <p className="flex items-center justify-center gap-2 text-red-500"><PlayerIcon player='O' /> Player O</p>
                        <p className="text-2xl">{scores.O}</p>
                    </div>
                </CardContent>
            </Card>

            <h2 className="text-2xl font-bold">{getStatusMessage()}</h2>
            
            <div className="grid grid-cols-3 gap-2">
                {board.map((_, i) => renderSquare(i))}
            </div>

            <div className="flex gap-4 mt-4">
                 <Button onClick={() => resetGame(false)} disabled={!winner}>
                    <RotateCw className="mr-2"/> Play Again
                </Button>
                 <Button onClick={() => resetGame(true)} variant="outline">
                    Reset Score
                </Button>
            </div>
        </div>
    );
};

export default TicTacToe;
