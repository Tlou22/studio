
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Play } from 'lucide-react';

const GAME_WIDTH = 500;
const GAME_HEIGHT = 700;
const PLAYER_SIZE = 40;
const PLAYER_SPEED = 200; // pixels per second

const MonkeyWarrior = () => {
    const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameOver'>('menu');
    const [playerPos, setPlayerPos] = useState({ x: GAME_WIDTH / 2 - PLAYER_SIZE / 2, y: GAME_HEIGHT - PLAYER_SIZE - 20 });
    const targetPosRef = useRef({ x: playerPos.x, y: playerPos.y });
    const gameLoopRef = useRef<number>();
    const lastTimeRef = useRef<number>();

    const gameAreaRef = useRef<HTMLDivElement>(null);

    const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (gameState !== 'playing' || !gameAreaRef.current) return;

        const rect = gameAreaRef.current.getBoundingClientRect();
        const scaleX = GAME_WIDTH / rect.width;
        const scaleY = GAME_HEIGHT / rect.height;

        const x = (e.clientX - rect.left) * scaleX - PLAYER_SIZE / 2;
        const y = (e.clientY - rect.top) * scaleY - PLAYER_SIZE / 2;

        targetPosRef.current = { x, y };
    };

    const gameLoop = useCallback((time: number) => {
        if (lastTimeRef.current === undefined) {
            lastTimeRef.current = time;
            gameLoopRef.current = requestAnimationFrame(gameLoop);
            return;
        }

        const deltaTime = (time - lastTimeRef.current) / 1000; // time in seconds

        setPlayerPos(currentPos => {
            const dx = targetPosRef.current.x - currentPos.x;
            const dy = targetPosRef.current.y - currentPos.y;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 1) {
                return currentPos;
            }

            const moveDistance = PLAYER_SPEED * deltaTime;
            const newX = currentPos.x + (dx / distance) * moveDistance;
            const newY = currentPos.y + (dy / distance) * moveDistance;

            return { x: newX, y: newY };
        });

        lastTimeRef.current = time;
        gameLoopRef.current = requestAnimationFrame(gameLoop);
    }, []);

    useEffect(() => {
        if (gameState === 'playing') {
            lastTimeRef.current = undefined;
            gameLoopRef.current = requestAnimationFrame(gameLoop);
        } else {
            if (gameLoopRef.current) {
                cancelAnimationFrame(gameLoopRef.current);
            }
        }

        return () => {
            if (gameLoopRef.current) {
                cancelAnimationFrame(gameLoopRef.current);
            }
        };
    }, [gameState, gameLoop]);
    
    const startGame = () => {
        setPlayerPos({ x: GAME_WIDTH / 2 - PLAYER_SIZE / 2, y: GAME_HEIGHT - PLAYER_SIZE - 20 });
        targetPosRef.current = { x: GAME_WIDTH / 2 - PLAYER_SIZE / 2, y: GAME_HEIGHT - PLAYER_SIZE - 20 };
        setGameState('playing');
    };

    const renderMenu = () => (
        <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center z-10">
            <h2 className="text-5xl font-bold text-white mb-8">Monkey Warrior</h2>
            <Button onClick={startGame} size="lg">
                <Play className="mr-2" />
                Start Game
            </Button>
        </div>
    );

    const Player = () => (
        <motion.div
            style={{
                position: 'absolute',
                width: PLAYER_SIZE,
                height: PLAYER_SIZE,
                backgroundColor: '#f97316' /* orange-500 */,
                borderRadius: '50%',
                border: '3px solid #9a3412' /* orange-800 */,
            }}
            animate={{
                x: playerPos.x,
                y: playerPos.y,
            }}
            transition={{ duration: 0, ease: 'linear' }}
        >
            <div className="relative w-full h-full">
                <div className="absolute top-1/4 left-1/4 w-1/4 h-1/4 bg-black rounded-full" />
                <div className="absolute top-1/4 right-1/4 w-1/4 h-1/4 bg-black rounded-full" />
            </div>
        </motion.div>
    );

    return (
        <div 
            ref={gameAreaRef}
            className="relative bg-blue-200 dark:bg-gray-800 w-full cursor-pointer overflow-hidden" 
            style={{ aspectRatio: `${GAME_WIDTH}/${GAME_HEIGHT}` }}
            onClick={handleCanvasClick}
        >
            {gameState === 'menu' && renderMenu()}

            {gameState !== 'menu' && <Player />}
        </div>
    );
};

export default MonkeyWarrior;
