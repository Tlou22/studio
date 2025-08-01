
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { Award, Cpu, RefreshCw, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Player = 'player' | 'ai';

const DotsAndBoxes = () => {
  const [gridSize, setGridSize] = useState(3);
  const [playerWins, setPlayerWins] = useState(0);

  const [horizontalLines, setHorizontalLines] = useState<boolean[][]>([]);
  const [verticalLines, setVerticalLines] = useState<boolean[][]>([]);
  const [boxes, setBoxes] = useState<(Player | null)[][]>([]);
  
  const [scores, setScores] = useState({ player: 0, ai: 0 });
  const [currentPlayer, setCurrentPlayer] = useState<Player>('player');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<Player | 'draw' | null>(null);
  
  const { toast } = useToast();
  const handleLineClickRef = useRef<(type: 'h' | 'v', row: number, col: number) => void>();

  useEffect(() => {
    try {
      const wins = localStorage.getItem('dotsAndBoxesWins');
      const winsCount = wins ? parseInt(wins, 10) : 0;
      setPlayerWins(winsCount);
      
      if (winsCount >= 6) setGridSize(6);
      else if (winsCount >= 4) setGridSize(5);
      else if (winsCount >= 2) setGridSize(4);
      else setGridSize(3);

    } catch (e) {
      console.error("Could not load wins from localStorage.");
    }
  }, []);

  const resetGame = useCallback(() => {
    const size = gridSize;
    setHorizontalLines(Array(size).fill(0).map(() => Array(size - 1).fill(false)));
    setVerticalLines(Array(size - 1).fill(0).map(() => Array(size).fill(false)));
    setBoxes(Array(size - 1).fill(0).map(() => Array(size - 1).fill(null)));
    setScores({ player: 0, ai: 0 });
    setCurrentPlayer('player');
    setGameOver(false);
    setWinner(null);
    setIsAiThinking(false);
  }, [gridSize]);

  useEffect(() => {
    resetGame();
  }, [resetGame]);
  
  const checkForCompletedBox = useCallback((type: 'h' | 'v', r: number, c: number, hLines: boolean[][], vLines: boolean[][], currentBoxes: (Player|null)[][], player: Player) => {
    let newBoxesCompleted = 0;
    const newBoxOwners = currentBoxes.map(row => [...row]);

    const checkSquare = (row: number, col: number) => {
      if (
        row >= 0 && col >= 0 &&
        row < gridSize - 1 && col < gridSize - 1 &&
        hLines[row][col] && hLines[row + 1][col] &&
        vLines[row][col] && vLines[row][col + 1] &&
        !newBoxOwners[row][col]
      ) {
        newBoxOwners[row][col] = player;
        newBoxesCompleted++;
      }
    };
    
    if (type === 'h') {
        if (r > 0) checkSquare(r - 1, c);
        if (r < gridSize - 1) checkSquare(r, c);
    } else { // 'v'
        if (c > 0) checkSquare(r, c - 1);
        if (c < gridSize - 1) checkSquare(r, c);
    }
    
    return { newBoxesCompleted, newBoxOwners };
  }, [gridSize]);
  
  const aiTurn = useCallback((hLines: boolean[][], vLines: boolean[][], currentBoxes: (Player|null)[][]) => {
      const availableMoves: {type: 'h' | 'v', row: number, col: number}[] = [];
      
      hLines.forEach((row, r) => row.forEach((val, c) => !val && availableMoves.push({type: 'h', row: r, col: c})));
      vLines.forEach((row, r) => row.forEach((val, c) => !val && availableMoves.push({type: 'v', row: r, col: c})));

      if (availableMoves.length === 0) {
        setIsAiThinking(false);
        return;
      }
      
      // AI Strategy
      // 1. Find a move that completes a box
      for (const move of availableMoves) {
          const tempH = hLines.map(r => [...r]);
          const tempV = vLines.map(r => [...r]);
          if(move.type === 'h') tempH[move.row][move.col] = true;
          else tempV[move.row][move.col] = true;
          
          if(checkForCompletedBox(move.type, move.row, move.col, tempH, tempV, currentBoxes, 'ai').newBoxesCompleted > 0) {
              setIsAiThinking(false);
              handleLineClickRef.current?.(move.type, move.row, move.col);
              return;
          }
      }

      // AI scales difficulty based on player wins
      const difficulty = playerWins < 2 ? 'easy' : playerWins < 4 ? 'medium' : 'hard';
      const shouldMakeRandomMove = 
        (difficulty === 'easy' && Math.random() < 0.5) ||
        (difficulty === 'medium' && Math.random() < 0.2);

      if (shouldMakeRandomMove) {
          const randomMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
          setIsAiThinking(false);
          handleLineClickRef.current?.(randomMove.type, randomMove.row, randomMove.col);
          return;
      }
      
      // 2. Avoid moves that would give the player a box
      const safeMoves = availableMoves.filter(move => {
          const tempH = hLines.map(r => [...r]);
          const tempV = vLines.map(r => [...r]);
          if(move.type === 'h') tempH[move.row][move.col] = true;
          else tempV[move.row][move.col] = true;

          let opponentCanScore = false;
          for(let r = 0; r < gridSize - 1; r++){
              for(let c = 0; c < gridSize - 1; c++){
                  const lines = [tempH[r][c], tempH[r+1][c], tempV[r][c], tempV[r][c+1]];
                  if(lines.filter(Boolean).length === 3) {
                      opponentCanScore = true;
                      break;
                  }
              }
              if(opponentCanScore) break;
          }
          return !opponentCanScore;
      });

      // 3. Pick a random safe move, or a random move if no safe moves exist
      const move = safeMoves.length > 0 ? safeMoves[Math.floor(Math.random() * safeMoves.length)] : availableMoves[Math.floor(Math.random() * availableMoves.length)];
      setIsAiThinking(false);
      handleLineClickRef.current?.(move.type, move.row, move.col);
  }, [checkForCompletedBox, gridSize, playerWins]);
  
  useEffect(() => {
    handleLineClickRef.current = (type: 'h' | 'v', row: number, col: number) => {
        if (gameOver || isAiThinking || (type === 'h' && horizontalLines[row]?.[col]) || (type === 'v' && verticalLines[row]?.[col])) {
          return;
        }

        let newH = horizontalLines.map(r => [...r]);
        let newV = verticalLines.map(r => [...r]);

        if (type === 'h') newH[row][col] = true;
        else newV[row][col] = true;
        
        const { newBoxesCompleted, newBoxOwners } = checkForCompletedBox(type, row, col, newH, newV, boxes, currentPlayer);

        setHorizontalLines(newH);
        setVerticalLines(newV);
        setBoxes(newBoxOwners);

        if (newBoxesCompleted > 0) {
          setScores(s => ({ ...s, [currentPlayer]: s[currentPlayer] + newBoxesCompleted }));
           if (currentPlayer === 'ai') {
              setIsAiThinking(true);
              setTimeout(() => aiTurn(newH, newV, newBoxOwners), 500);
          }
        } else {
          const nextPlayer = currentPlayer === 'player' ? 'ai' : 'player';
          setCurrentPlayer(nextPlayer);
          if (nextPlayer === 'ai') {
              setIsAiThinking(true);
              setTimeout(() => aiTurn(newH, newV, newBoxOwners), 500);
          }
        }
    };
  }, [gameOver, isAiThinking, horizontalLines, verticalLines, boxes, currentPlayer, checkForCompletedBox, aiTurn]);
  
  useEffect(() => {
    const totalBoxes = (gridSize - 1) * (gridSize - 1);
    if (scores.player + scores.ai === totalBoxes && totalBoxes > 0) {
      setGameOver(true);
      let newWinner: Player | 'draw' | null = null;
      if (scores.player > scores.ai) newWinner = 'player';
      else if (scores.ai > scores.player) newWinner = 'ai';
      else newWinner = 'draw';
      setWinner(newWinner);
      
      if (newWinner === 'player') {
        const newWins = playerWins + 1;
        setPlayerWins(newWins);
        try {
          localStorage.setItem('dotsAndBoxesWins', String(newWins));
          if (newWins === 2 || newWins === 4 || newWins === 6) {
              toast({
                  title: "Level Up!",
                  description: "The grid is getting bigger. Good luck!",
                  variant: "success",
              });
          }
        } catch(e) { console.error("Could not save wins to localStorage."); }
      }
    }
  }, [scores, gridSize, playerWins, toast]);

  const renderGrid = () => {
    const items = [];
    const size = gridSize;
    for (let r = 0; r < size * 2 - 1; r++) {
      for (let c = 0; c < size * 2 - 1; c++) {
        const key = `${r}-${c}`;
        if (r % 2 === 0 && c % 2 === 0) { // Dot
          items.push(<div key={key} className="w-3 h-3 bg-muted-foreground rounded-full z-10" />);
        } else if (r % 2 === 0 && c % 2 !== 0) { // Horizontal Line
          const row = r / 2;
          const col = (c - 1) / 2;
          const isClicked = horizontalLines[row]?.[col];
          items.push(
            <div
              key={key}
              className={cn(
                "h-3 flex-1 bg-muted/30 rounded-full transition-all",
                (currentPlayer === 'player' && !isClicked) && 'cursor-pointer hover:bg-muted',
                isClicked && 'bg-primary'
              )}
              onClick={() => currentPlayer === 'player' && handleLineClickRef.current?.('h', row, col)}
            />
          );
        } else if (r % 2 !== 0 && c % 2 === 0) { // Vertical Line
          const row = (r - 1) / 2;
          const col = c / 2;
          const isClicked = verticalLines[row]?.[col];
          items.push(
            <div
              key={key}
              className={cn(
                "w-3 h-full bg-muted/30 rounded-full transition-all",
                (currentPlayer === 'player' && !isClicked) && 'cursor-pointer hover:bg-muted',
                isClicked && 'bg-primary'
              )}
              onClick={() => currentPlayer === 'player' && handleLineClickRef.current?.('v', row, col)}
            />
          );
        } else { // Box
          const row = (r-1)/2;
          const col = (c-1)/2;
          const owner = boxes[row]?.[col];
          items.push(
            <div key={key} className={cn(
                "flex-1 h-full w-full flex items-center justify-center transition-colors",
                owner === 'player' && 'bg-blue-500/30',
                owner === 'ai' && 'bg-red-500/30'
            )}>
              {owner === 'player' && <User className="text-blue-500"/>}
              {owner === 'ai' && <Cpu className="text-red-500"/>}
            </div>
          );
        }
      }
    }
    return items;
  };
  
  return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-full max-w-md flex justify-around items-center p-4 rounded-lg bg-muted text-lg">
           <div className={cn("flex items-center gap-2 font-bold p-2 rounded-md transition-all", currentPlayer === 'player' && 'bg-blue-500/20')}>
               <User className="text-blue-500"/> <span className="text-foreground">You: {scores.player}</span>
           </div>
           <div className="flex items-center gap-2 font-bold p-2 rounded-md transition-all", currentPlayer === 'ai' && 'bg-red-500/20')}>
               <Cpu className="text-red-500"/> <span className="text-foreground">AI: {scores.ai}</span>
           </div>
        </div>

        <div className="relative">
            <div
              className="grid p-4 bg-card border rounded-lg shadow-md"
              style={{
                gridTemplateColumns: `repeat(${gridSize * 2 - 1}, auto)`,
                gridTemplateRows: `repeat(${gridSize * 2 - 1}, auto)`,
                gap: '4px',
                width: 'clamp(300px, 90vw, 500px)',
              }}
            >
              {renderGrid()}
            </div>
            <AnimatePresence>
            {gameOver && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 rounded-lg"
                >
                    <Award className="w-16 h-16 text-yellow-400"/>
                    <h2 className="text-3xl font-bold text-white mt-2">
                        {winner === 'player' ? 'You Win!' : winner === 'ai' ? 'AI Wins!' : "It's a Draw!"}
                    </h2>
                    <p className="text-white/80">Final Score: You {scores.player} - {scores.ai} AI</p>
                    <Button onClick={resetGame} className="mt-4"><RefreshCw className="mr-2 h-4 w-4"/>Play Again</Button>
                </motion.div>
            )}
            </AnimatePresence>
        </div>
        <div className="text-center text-muted-foreground h-6">
            {isAiThinking ? <p className="animate-pulse">AI is thinking...</p> : <p>{gameOver ? 'Game Over!' : 'Your Turn'}</p>}
        </div>
      </div>
  );
};

export default DotsAndBoxes;

    