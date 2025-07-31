
"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Bus, PersonStanding, Ghost as Monster, Award, ChevronsLeft, ChevronsRight, ChevronsUp, ChevronsDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Maze Layout: 1 = wall, 0 = path, 2 = passenger
const MAZE_LAYOUT = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 2, 2, 2, 1, 2, 2, 2, 2, 2, 1, 2, 2, 2, 1],
  [1, 2, 1, 2, 1, 2, 1, 1, 1, 2, 1, 2, 1, 2, 1],
  [1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1],
  [1, 1, 1, 2, 1, 1, 2, 1, 2, 1, 1, 2, 1, 1, 1],
  [1, 2, 2, 2, 2, 1, 2, 0, 2, 1, 2, 2, 2, 2, 1],
  [1, 2, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 2, 1],
  [1, 2, 2, 2, 2, 2, 2, 0, 2, 2, 2, 2, 2, 2, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const TILE_SIZE = 40; // in pixels
const MAZE_WIDTH = MAZE_LAYOUT[0].length;
const MAZE_HEIGHT = MAZE_LAYOUT.length;

type Position = { x: number; y: number };
type GameState = 'playing' | 'won' | 'lost' | 'start';

const MinibusMaze = () => {
  const [gameState, setGameState] = useState<GameState>('start');
  const [playerPos, setPlayerPos] = useState<Position>({ x: 7, y: 5 });
  const [monstersPos, setMonstersPos] = useState<Position[]>([
    { x: 7, y: 6 },
    { x: 7, y: 7 },
    { x: 8, y: 7 },
  ]);
  const [board, setBoard] = useState(MAZE_LAYOUT);
  const [score, setScore] = useState(0);

  const gameLoopRef = useRef<number>();

  const resetGame = useCallback(() => {
    setPlayerPos({ x: 7, y: 5 });
    setMonstersPos([
        { x: 7, y: 6 }, { x: 7, y: 7 }, { x: 8, y: 7 }
    ]);
    setBoard(MAZE_LAYOUT);
    setScore(0);
    setGameState('playing');
  }, []);

  const movePlayer = useCallback((dx: number, dy: number) => {
    if (gameState !== 'playing') return;

    setPlayerPos(prevPos => {
      const newX = prevPos.x + dx;
      const newY = prevPos.y + dy;

      if (board[newY] && board[newY][newX] !== 1) {
        if (board[newY][newX] === 2) {
          setScore(s => s + 10);
          const newBoard = [...board];
          newBoard[newY][newX] = 0;
          setBoard(newBoard);
        }
        return { x: newX, y: newY };
      }
      return prevPos;
    });
  }, [board, gameState]);

  const moveMonsters = useCallback(() => {
    setMonstersPos(prevMonsters => {
      return prevMonsters.map(monster => {
        const dx = playerPos.x - monster.x;
        const dy = playerPos.y - monster.y;
        
        let moveX = 0;
        let moveY = 0;
        
        if (Math.random() > 0.3) { // 70% chance to move smartly
            if (Math.abs(dx) > Math.abs(dy)) {
                moveX = Math.sign(dx);
            } else {
                moveY = Math.sign(dy);
            }
        } else { // 30% chance to move randomly
            const moves = [[0,1], [0,-1], [1,0], [-1,0]];
            const [rndX, rndY] = moves[Math.floor(Math.random() * moves.length)];
            moveX = rndX;
            moveY = rndY;
        }

        const newX = monster.x + moveX;
        const newY = monster.y + moveY;

        if (board[newY] && board[newY][newX] !== 1) {
          return { x: newX, y: newY };
        }
        
        // Try other direction if blocked
        if(moveX !== 0) {
            const altY = monster.y + Math.sign(dy);
            if(board[altY] && board[altY][monster.x] !== 1) return {x: monster.x, y: altY};
        }
        if(moveY !== 0) {
            const altX = monster.x + Math.sign(dx);
            if(board[monster.y] && board[monster.y][altX] !== 1) return {x: altX, y: monster.y};
        }
        
        return monster;
      });
    });
  }, [playerPos, board]);

  useEffect(() => {
    if (gameState !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      switch (e.key) {
        case 'ArrowUp': movePlayer(0, -1); break;
        case 'ArrowDown': movePlayer(0, 1); break;
        case 'ArrowLeft': movePlayer(-1, 0); break;
        case 'ArrowRight': movePlayer(1, 0); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [movePlayer, gameState]);

  useEffect(() => {
    if (gameState !== 'playing') {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
      return;
    }
    
    let lastMonsterMoveTime = 0;
    const monsterMoveInterval = 400; // ms

    const gameLoop = (timestamp: number) => {
      if (timestamp - lastMonsterMoveTime > monsterMoveInterval) {
        moveMonsters();
        lastMonsterMoveTime = timestamp;
      }

      // Check for win
      if (!board.flat().includes(2)) {
        setGameState('won');
        return;
      }
      
      // Check for collision
      for (const monster of monstersPos) {
        if (monster.x === playerPos.x && monster.y === playerPos.y) {
          setGameState('lost');
          return;
        }
      }

      gameLoopRef.current = requestAnimationFrame(gameLoop);
    };

    gameLoopRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [gameState, moveMonsters, board, monstersPos, playerPos]);

  const renderGameOverlay = () => (
    <AnimatePresence>
      {gameState !== 'playing' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-10 text-white"
        >
          {gameState === 'start' && (
            <>
              <h2 className="text-4xl font-bold">Minibus Maze</h2>
              <p className="mt-2 text-lg">Pick up all the passengers!</p>
              <Button onClick={resetGame} className="mt-6">Start Game</Button>
            </>
          )}
          {gameState === 'won' && (
            <>
              <Award className="w-20 h-20 text-yellow-400" />
              <h2 className="text-4xl font-bold mt-4">You Win!</h2>
              <p className="mt-2 text-lg">Final Score: {score}</p>
              <Button onClick={resetGame} className="mt-6">Play Again</Button>
            </>
          )}
          {gameState === 'lost' && (
            <>
              <Monster className="w-20 h-20 text-red-500" />
              <h2 className="text-4xl font-bold mt-4">Game Over</h2>
              <p className="mt-2 text-lg">Final Score: {score}</p>
              <Button onClick={resetGame} className="mt-6">Try Again</Button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex justify-between items-center w-full px-4 font-mono text-lg" style={{ maxWidth: `${MAZE_WIDTH * TILE_SIZE}px` }}>
        <span>Score: <span className="font-bold">{score}</span></span>
        <span>Passengers: <span className="font-bold">{board.flat().filter(t => t === 2).length}</span></span>
      </div>
      
      <div
        className="relative bg-gray-800 border-4 border-gray-600 rounded-md"
        style={{
          width: MAZE_WIDTH * TILE_SIZE,
          height: MAZE_HEIGHT * TILE_SIZE,
        }}
      >
        {renderGameOverlay()}
        {board.map((row, y) =>
          row.map((tile, x) => (
            <div
              key={`${x}-${y}`}
              className={cn("absolute", tile === 1 ? 'bg-blue-800' : 'bg-gray-900')}
              style={{
                left: x * TILE_SIZE,
                top: y * TILE_SIZE,
                width: TILE_SIZE,
                height: TILE_SIZE,
              }}
            >
              {tile === 2 && (
                <div className="flex items-center justify-center h-full">
                  <PersonStanding className="w-4/6 h-4/6 text-green-400" />
                </div>
              )}
            </div>
          ))
        )}
        
        <AnimatePresence>
            <motion.div
                key="player"
                className="absolute z-[5]"
                initial={{ x: playerPos.x * TILE_SIZE, y: playerPos.y * TILE_SIZE }}
                animate={{ x: playerPos.x * TILE_SIZE, y: playerPos.y * TILE_SIZE }}
                transition={{ type: 'spring', stiffness: 700, damping: 40 }}
            >
                <Bus className="text-yellow-400" style={{ width: TILE_SIZE, height: TILE_SIZE }} />
            </motion.div>
        </AnimatePresence>

        {monstersPos.map((pos, i) => (
            <AnimatePresence key={`monster-${i}`}>
                <motion.div
                    className="absolute z-[5]"
                    initial={{ x: pos.x * TILE_SIZE, y: pos.y * TILE_SIZE }}
                    animate={{ x: pos.x * TILE_SIZE, y: pos.y * TILE_SIZE }}
                    transition={{ duration: 0.3, ease: 'linear' }}
                >
                    <Monster className="text-red-500" style={{ width: TILE_SIZE, height: TILE_SIZE }} />
                </motion.div>
            </AnimatePresence>
        ))}
      </div>
      
       <div className="grid grid-cols-3 gap-2 mt-4 md:hidden">
            <div></div>
            <Button variant="outline" size="lg" onClick={() => movePlayer(0, -1)}><ChevronsUp /></Button>
            <div></div>
            <Button variant="outline" size="lg" onClick={() => movePlayer(-1, 0)}><ChevronsLeft /></Button>
            <Button variant="outline" size="lg" onClick={() => movePlayer(0, 1)}><ChevronsDown /></Button>
            <Button variant="outline" size="lg" onClick={() => movePlayer(1, 0)}><ChevronsRight /></Button>
        </div>
        <p className="text-muted-foreground text-sm mt-2 hidden md:block">Use arrow keys to move.</p>
    </div>
  );
};

export default MinibusMaze;
