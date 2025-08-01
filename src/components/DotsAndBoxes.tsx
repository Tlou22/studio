
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import { Award, Cpu, RefreshCw, User, Play, ArrowLeft, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from './ui/card';
import { Label } from './ui/label';

type Player = 'player' | 'ai';
type GameState = 'setup' | 'playing' | 'gameOver';
type Difficulty = 'easy' | 'medium' | 'hard';

const DotsAndBoxes = () => {
  const [gridSize, setGridSize] = useState(3);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [gameState, setGameState] = useState<GameState>('setup');

  const [horizontalLines, setHorizontalLines] = useState<boolean[][]>([]);
  const [verticalLines, setVerticalLines] = useState<boolean[][]>([]);
  const [boxes, setBoxes] = useState<(Player | null)[][]>([]);
  
  const [scores, setScores] = useState({ player: 0, ai: 0 });
  const [currentPlayer, setCurrentPlayer] = useState<Player>('player');
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [winner, setWinner] = useState<Player | 'draw' | null>(null);
  
  const { toast } = useToast();
  
  const startGame = () => {
    const size = gridSize;
    setHorizontalLines(Array(size).fill(0).map(() => Array(size - 1).fill(false)));
    setVerticalLines(Array(size - 1).fill(0).map(() => Array(size).fill(false)));
    setBoxes(Array(size - 1).fill(0).map(() => Array(size - 1).fill(null)));
    setScores({ player: 0, ai: 0 });
    setCurrentPlayer('player');
    setWinner(null);
    setIsAiThinking(false);
    setGameState('playing');
  };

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

  const handleLineClickRef = useRef((type: 'h' | 'v', row: number, col: number) => {});

  const aiTurn = useCallback(() => {
    setIsAiThinking(true);
    
    setTimeout(() => {
      let currentBoard = { h: horizontalLines, v: verticalLines, b: boxes };
      
      const availableMoves: {type: 'h' | 'v', row: number, col: number}[] = [];
      currentBoard.h.forEach((row, r) => row.forEach((val, c) => !val && availableMoves.push({type: 'h', row: r, col: c})));
      currentBoard.v.forEach((row, r) => row.forEach((val, c) => !val && availableMoves.push({type: 'v', row: r, col: c})));
      
      if (availableMoves.length === 0) {
        setIsAiThinking(false);
        return;
      }
      
      // AI Priority 1: Find a move that completes a box.
      for (const move of availableMoves) {
        const tempH = currentBoard.h.map(r => [...r]);
        const tempV = currentBoard.v.map(r => [...r]);
        if(move.type === 'h') tempH[move.row][move.col] = true;
        else tempV[move.row][move.col] = true;
        
        // If this move completes a box, take it immediately.
        if(checkForCompletedBox(move.type, move.row, move.col, tempH, tempV, currentBoard.b, 'ai').newBoxesCompleted > 0) {
          handleLineClickRef.current(move.type, move.row, move.col);
          return;
        }
      }
      
      // AI Priority 2: Avoid moves that give the opponent a box.
      const shouldMakeRandomMove = 
        (difficulty === 'easy' && Math.random() < 0.7) ||
        (difficulty === 'medium' && Math.random() < 0.3);

      if (shouldMakeRandomMove) {
        const randomMove = availableMoves[Math.floor(Math.random() * availableMoves.length)];
        handleLineClickRef.current(randomMove.type, randomMove.row, randomMove.col);
        return;
      }
      
      // Find "safe" moves that don't create a 3-sided box.
      const safeMoves = availableMoves.filter(move => {
          const tempH = currentBoard.h.map(r => [...r]);
          const tempV = currentBoard.v.map(r => [...r]);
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

      // Prefer safe moves, otherwise make a random move from the available ones.
      const move = safeMoves.length > 0 ? safeMoves[Math.floor(Math.random() * safeMoves.length)] : availableMoves[Math.floor(Math.random() * availableMoves.length)];
      handleLineClickRef.current(move.type, move.row, move.col);
    }, 800);
  }, [horizontalLines, verticalLines, boxes, difficulty, gridSize, checkForCompletedBox]);
  
  useEffect(() => {
    handleLineClickRef.current = (type: 'h' | 'v', row: number, col: number) => {
        if (gameState !== 'playing' || (type === 'h' && horizontalLines[row]?.[col]) || (type === 'v' && verticalLines[row]?.[col])) {
          return;
        }

        const isPlayerTurn = currentPlayer === 'player';
        if (isPlayerTurn && isAiThinking) return;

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
          // If the current player is AI and scores, it gets another turn
          if (currentPlayer === 'ai') {
              aiTurn();
          }
        } else {
          const newCurrentPlayer = currentPlayer === 'player' ? 'ai' : 'player';
          setCurrentPlayer(newCurrentPlayer);
          if (newCurrentPlayer === 'ai') {
              aiTurn();
          }
        }

        setIsAiThinking(false); // Ensure thinking is false after a move is made
    }
  }, [gameState, isAiThinking, horizontalLines, verticalLines, boxes, currentPlayer, checkForCompletedBox, aiTurn]);
  
  useEffect(() => {
    if (gameState !== 'playing') return;

    const totalBoxes = (gridSize - 1) * (gridSize - 1);
    if (scores.player + scores.ai === totalBoxes && totalBoxes > 0) {
      setGameState('gameOver');
      let newWinner: Player | 'draw' | null = null;
      if (scores.player > scores.ai) newWinner = 'player';
      else if (scores.ai > scores.player) newWinner = 'ai';
      else newWinner = 'draw';
      setWinner(newWinner);
    }
  }, [scores, gameState, gridSize]);
  
  const renderGrid = () => {
    const items = [];
    const size = gridSize;
    for (let r = 0; r < size * 2 - 1; r++) {
      for (let c = 0; c < size * 2 - 1; c++) {
        const key = `${r}-${c}`;
        if (r % 2 === 0 && c % 2 === 0) {
          // Dot
          items.push(<div key={key} className="w-4 h-4 bg-white border-2 border-primary rounded-full z-10" />);
        } else if (r % 2 === 0 && c % 2 !== 0) {
          // Horizontal line
          const row = r / 2;
          const col = (c - 1) / 2;
          const isClicked = horizontalLines[row]?.[col];
          items.push(
            <div
              key={key}
              className={cn(
                "flex items-center justify-center h-4 flex-1 transition-all",
                (currentPlayer === 'player' && !isClicked && !isAiThinking) && 'cursor-pointer group'
              )}
              onClick={() => currentPlayer === 'player' && handleLineClickRef.current('h', row, col)}
            >
              <div className={cn("h-[2px] w-full", isClicked ? 'bg-primary' : 'bg-muted/30 group-hover:bg-muted')}/>
            </div>
          );
        } else if (r % 2 !== 0 && c % 2 === 0) {
          // Vertical line
          const row = (r - 1) / 2;
          const col = c / 2;
          const isClicked = verticalLines[row]?.[col];
          items.push(
            <div
              key={key}
              className={cn(
                "flex items-center justify-center w-4 h-full transition-all",
                (currentPlayer === 'player' && !isClicked && !isAiThinking) && 'cursor-pointer group'
              )}
              onClick={() => currentPlayer === 'player' && handleLineClickRef.current('v', row, col)}
            >
                <div className={cn("w-[2px] h-full", isClicked ? 'bg-primary' : 'bg-muted/30 group-hover:bg-muted')}/>
            </div>
          );
        } else {
          // Box
          const row = (r-1)/2;
          const col = (c-1)/2;
          const owner = boxes[row]?.[col];
          items.push(
            <div key={key} className={cn(
                "flex-1 h-full w-full flex items-center justify-center transition-colors",
                owner === 'player' && 'bg-blue-500/20',
                owner === 'ai' && 'bg-red-500/20'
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
  
  const renderSetup = () => {
    const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];
    const boardSizes = [3, 4, 5, 6];

    const changeOption = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, options: T[], current: T, direction: 1 | -1) => {
        const currentIndex = options.indexOf(current);
        const nextIndex = (currentIndex + direction + options.length) % options.length;
        setter(options[nextIndex]);
    }
    
    return (
      <Card className="w-full max-w-sm">
        <CardContent className="p-6 space-y-6">
            <h2 className="text-2xl font-bold text-center">Game Options</h2>
            <div className='space-y-4'>
                <Label className="text-center block">Computer Difficulty</Label>
                <div className="flex items-center justify-between bg-muted p-2 rounded-md">
                    <Button variant="ghost" size="icon" onClick={() => changeOption(setDifficulty, difficulties, difficulty, -1)}><ArrowLeft/></Button>
                    <span className="font-semibold text-lg capitalize">{difficulty}</span>
                    <Button variant="ghost" size="icon" onClick={() => changeOption(setDifficulty, difficulties, difficulty, 1)}><ArrowRight/></Button>
                </div>
            </div>
            <div className='space-y-4'>
                <Label className="text-center block">Board Size</Label>
                 <div className="flex items-center justify-between bg-muted p-2 rounded-md">
                    <Button variant="ghost" size="icon" onClick={() => changeOption(setGridSize, boardSizes, gridSize, -1)} disabled={gridSize === 3}><ArrowLeft/></Button>
                    <span className="font-semibold text-lg">{gridSize} x {gridSize}</span>
                    <Button variant="ghost" size="icon" onClick={() => changeOption(setGridSize, boardSizes, gridSize, 1)} disabled={gridSize === 6}><ArrowRight/></Button>
                </div>
            </div>
            <Button className="w-full" size="lg" onClick={startGame}><Play className="mr-2 h-5 w-5"/> Start Game</Button>
        </CardContent>
      </Card>
    )
  }

  if (gameState === 'setup') {
    return <div className="flex flex-col items-center gap-4">{renderSetup()}</div>
  }

  return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-full max-w-md flex justify-around items-center p-4 rounded-lg bg-muted text-lg">
           <div className={cn("flex items-center gap-2 font-bold p-2 rounded-md transition-all", currentPlayer === 'player' && 'bg-blue-500/20')}>
               <User className="text-blue-500"/> <span className="text-foreground">You: {scores.player}</span>
           </div>
           <div className={cn("flex items-center gap-2 font-bold p-2 rounded-md transition-all", currentPlayer === 'ai' && 'bg-red-500/20')}>
               <Cpu className="text-red-500"/> <span className="text-foreground">AI: {scores.ai}</span>
           </div>
        </div>

        <div className="relative">
            <div
              className="grid p-4 bg-card border rounded-lg shadow-md"
              style={{
                gridTemplateColumns: `repeat(${gridSize * 2 - 1}, auto)`,
                gridTemplateRows: `repeat(${gridSize * 2 - 1}, auto)`,
                width: 'clamp(300px, 90vw, 500px)',
                aspectRatio: '1/1'
              }}
            >
              {renderGrid()}
            </div>
            <AnimatePresence>
            {gameState === 'gameOver' && (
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
                    <div className='flex gap-2'>
                        <Button onClick={startGame} className="mt-4"><RefreshCw className="mr-2 h-4 w-4"/>Play Again</Button>
                        <Button onClick={() => setGameState('setup')} variant="secondary" className="mt-4">Change Settings</Button>
                    </div>
                </motion.div>
            )}
            </AnimatePresence>
        </div>
        <div className="text-center text-muted-foreground h-6">
            {isAiThinking && currentPlayer === 'ai' && <p className="animate-pulse">AI is thinking...</p>}
        </div>
      </div>
  );
};

export default DotsAndBoxes;

    