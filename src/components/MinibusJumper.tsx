
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from './ui/button';
import { Bus, Play, RotateCw } from 'lucide-react';

const GAME_WIDTH = 500;
const GAME_HEIGHT = 600;
const BIRD_SIZE = 36;
const GRAVITY = 0.5;
const JUMP_STRENGTH = -9; // Made the jump slightly stronger
const PIPE_WIDTH = 60;
const PIPE_GAP = 180;
const PIPE_SPEED = -4;

const MinibusJumper = () => {
    const [gameState, setGameState] = useState<'start' | 'playing' | 'over'>('start');
    const [birdPosition, setBirdPosition] = useState(GAME_HEIGHT / 2);
    const [birdVelocity, setBirdVelocity] = useState(0);
    const [pipes, setPipes] = useState<any[]>([]);
    const [score, setScore] = useState(0);
    const gameLoopRef = useRef<number>();
    const gameAreaRef = useRef<HTMLDivElement>(null);

    const resetGame = () => {
        setBirdPosition(GAME_HEIGHT / 2);
        setBirdVelocity(0);
        setPipes([]);
        setScore(0);
        setGameState('start');
    };

    useEffect(() => {
        if (gameState !== 'playing') {
            return;
        }

        const gameLoop = () => {
            // Bird physics
            const newVelocity = birdVelocity + GRAVITY;
            const newPosition = birdPosition + newVelocity;
            setBirdVelocity(newVelocity);
            setBirdPosition(newPosition);

            // Pipe logic
            setPipes(prevPipes => {
                const updatedPipes = prevPipes
                    .map(pipe => ({ ...pipe, x: pipe.x + PIPE_SPEED }))
                    .filter(pipe => pipe.x > -PIPE_WIDTH);

                const lastPipe = updatedPipes[updatedPipes.length - 1];
                if (!lastPipe || lastPipe.x < GAME_WIDTH - 250) {
                    const topPipeHeight = Math.random() * (GAME_HEIGHT / 2 - 50) + 50;
                    updatedPipes.push({
                        x: GAME_WIDTH,
                        topPipeHeight: topPipeHeight,
                        bottomPipeHeight: GAME_HEIGHT - topPipeHeight - PIPE_GAP,
                        passed: false,
                    });
                }
                
                // Scoring
                const birdX = GAME_WIDTH / 2 - BIRD_SIZE / 2;
                updatedPipes.forEach(pipe => {
                    if (!pipe.passed && pipe.x + PIPE_WIDTH < birdX) {
                        pipe.passed = true;
                        setScore(s => s + 1);
                    }
                });

                return updatedPipes;
            });
            
            // Collision detection
            const birdLeft = GAME_WIDTH / 2 - BIRD_SIZE / 2;
            const birdRight = birdLeft + BIRD_SIZE;
            const birdTop = newPosition;
            const birdBottom = birdTop + BIRD_SIZE;

            // Ground collision
            if (birdBottom > GAME_HEIGHT) {
                setGameState('over');
                return;
            }

            // Pipe collision
            for (const pipe of pipes) {
                const pipeLeft = pipe.x;
                const pipeRight = pipe.x + PIPE_WIDTH;

                const topPipeBottom = pipe.topPipeHeight;
                const bottomPipeTop = GAME_HEIGHT - pipe.bottomPipeHeight;

                if (birdRight > pipeLeft && birdLeft < pipeRight) {
                    if (birdTop < topPipeBottom || birdBottom > bottomPipeTop) {
                        setGameState('over');
                        return;
                    }
                }
            }

            gameLoopRef.current = requestAnimationFrame(gameLoop);
        };
        gameLoopRef.current = requestAnimationFrame(gameLoop);

        return () => {
            if(gameLoopRef.current) {
                cancelAnimationFrame(gameLoopRef.current);
            }
        };
    }, [gameState, birdPosition, birdVelocity, pipes]);
    
    const handleJump = useCallback(() => {
        if (gameState === 'start') {
            setGameState('playing');
        }
        if (gameState !== 'over') {
            setBirdVelocity(JUMP_STRENGTH);
        }
    }, [gameState]);
    
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                e.preventDefault();
                handleJump();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleJump]);


    const Minibus = () => (
        <div style={{
            position: 'absolute',
            top: birdPosition,
            left: '50%',
            transform: `translateX(-50%) rotate(${Math.min(90, Math.max(-30, birdVelocity * 5))}deg)`, // Adjusted rotation for more dynamic feel
            width: BIRD_SIZE,
            height: BIRD_SIZE,
            transition: 'transform 0.2s ease-out'
        }}>
            <Bus className="w-full h-full text-primary" />
        </div>
    );
    
    const Pipe = ({ topPipeHeight, bottomPipeHeight, x }: {topPipeHeight: number, bottomPipeHeight: number, x: number}) => (
        <>
            <div style={{
                position: 'absolute',
                top: 0,
                left: x,
                width: PIPE_WIDTH,
                height: topPipeHeight,
                backgroundColor: '#22c55e', // green-500
                border: '4px solid #166534' // green-800
            }} />
            <div style={{
                position: 'absolute',
                bottom: 0,
                left: x,
                width: PIPE_WIDTH,
                height: bottomPipeHeight,
                backgroundColor: '#22c55e',
                border: '4px solid #166534'
            }} />
        </>
    );

    return (
        <div
            ref={gameAreaRef}
            onClick={handleJump}
            className="relative bg-sky-300 dark:bg-sky-800 w-full overflow-hidden cursor-pointer"
            style={{ 
                maxWidth: GAME_WIDTH,
                height: GAME_HEIGHT,
                border: '2px solid hsl(var(--border))',
                borderRadius: '0.5rem'
            }}
        >
            <Minibus />
            {pipes.map((pipe, index) => (
                <Pipe key={index} {...pipe} />
            ))}
            <div 
                className="absolute top-4 left-1/2 -translate-x-1/2 text-5xl font-bold text-white" 
                style={{ WebkitTextStroke: '2px black' }}
            >
                {score}
            </div>

            {gameState === 'start' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
                    <div className="text-center p-4 rounded-lg bg-background/80">
                        <h2 className="text-3xl font-bold">Minibus Jumper</h2>
                        <p className="text-muted-foreground">Tap screen or press Space to jump</p>
                        <Button onClick={handleJump} className="mt-4"><Play className="mr-2" /> Start Game</Button>
                    </div>
                </div>
            )}
            {gameState === 'over' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/30">
                    <div className="text-center p-6 rounded-lg bg-background/80 shadow-lg">
                        <h2 className="text-3xl font-bold text-destructive">Game Over</h2>
                        <p className="text-xl font-medium mt-2">Your Score: {score}</p>
                        <Button onClick={resetGame} className="mt-4"><RotateCw className="mr-2"/> Play Again</Button>
                    </div>
                </div>
            )}
             <div 
                className="absolute bottom-0 left-0 w-full h-4 bg-repeat-x opacity-70"
                style={{ backgroundImage: 'url(/assets/grass.png)', backgroundSize: 'auto 100%' }}
            />
        </div>
    );
};

export default MinibusJumper;
