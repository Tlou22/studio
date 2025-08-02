
"use client";

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, CheckCircle, BrainCircuit } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';

interface Card {
  id: number;
  pairId: number;
  imageSrc: string;
  isFlipped: boolean;
  isMatched: boolean;
  'data-ai-hint': string;
}

const predefinedPairs = [
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'taxi car' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'city scape' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'road sign' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'traffic light' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'map destination' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'steering wheel' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'bus stop' },
    { imageSrc: 'https://placehold.co/100x100.png', hint: 'person waving' },
];

const MemoryMatch = () => {
    const [cards, setCards] = useState<Card[]>([]);
    const [flippedCards, setFlippedCards] = useState<number[]>([]);
    const [moves, setMoves] = useState(0);
    const [isChecking, setIsChecking] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);

    const createGameBoard = useCallback(() => {
        setIsGameOver(false);
        const gameCards = predefinedPairs.flatMap((pair, index) => {
            const cardPair: Card[] = [
                { id: index * 2, pairId: index, imageSrc: pair.imageSrc, isFlipped: false, isMatched: false, 'data-ai-hint': pair.hint },
                { id: index * 2 + 1, pairId: index, imageSrc: pair.imageSrc, isFlipped: false, isMatched: false, 'data-ai-hint': pair.hint },
            ];
            return cardPair;
        });

        // Fisher-Yates shuffle
        for (let i = gameCards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [gameCards[i], gameCards[j]] = [gameCards[j], gameCards[i]];
        }
        
        setCards(gameCards);
        setMoves(0);
        setFlippedCards([]);
    }, []);

    useEffect(() => {
        createGameBoard();
    }, [createGameBoard]);
    
    useEffect(() => {
        if (flippedCards.length === 2) {
            setIsChecking(true);
            const [firstIndex, secondIndex] = flippedCards;
            const firstCard = cards[firstIndex];
            const secondCard = cards[secondIndex];

            setTimeout(() => {
                if (firstCard.pairId === secondCard.pairId) {
                    // It's a match
                    setCards(prev => prev.map(card => 
                        card.pairId === firstCard.pairId ? { ...card, isMatched: true, isFlipped: true } : card
                    ));
                } else {
                    // Not a match
                    setCards(prev => prev.map((card, index) =>
                        index === firstIndex || index === secondIndex ? { ...card, isFlipped: false } : card
                    ));
                }
                setFlippedCards([]);
                setIsChecking(false);
            }, 1000);
        }
    }, [flippedCards, cards]);

    useEffect(() => {
        if (cards.length > 0 && cards.every(card => card.isMatched)) {
            setIsGameOver(true);
        }
    }, [cards]);

    const handleCardClick = (index: number) => {
        if (isChecking || cards[index].isFlipped || flippedCards.length === 2) {
            return;
        }

        setCards(prev => prev.map((card, i) => i === index ? { ...card, isFlipped: true } : card));
        setFlippedCards(prev => [...prev, index]);
        if (flippedCards.length === 0) {
            setMoves(prev => prev + 1);
        }
    };
    
    return (
        <div className="flex flex-col items-center gap-4 w-full">
             <div className="flex justify-between items-center w-full max-w-2xl px-2">
                <div className="font-mono text-lg">Moves: <span className="font-bold">{moves}</span></div>
                <div className="flex gap-2">
                    <Button onClick={createGameBoard}><RefreshCw className="mr-2 h-4 w-4" />New Game</Button>
                </div>
            </div>
            <div 
                className="relative grid grid-cols-4 gap-2 md:gap-4 p-2 md:p-4 bg-muted/50 rounded-lg"
                style={{
                    width: 'clamp(320px, 90vw, 500px)',
                }}
            >
                <AnimatePresence>
                {isGameOver && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 rounded-lg gap-4"
                    >
                        <CheckCircle className="w-16 h-16 text-green-400" />
                        <h2 className="text-3xl md:text-4xl font-bold text-white">You Won!</h2>
                        <p className="text-white/80 text-lg">Completed in {moves} moves.</p>
                        <Button onClick={createGameBoard}>Play Again</Button>
                    </motion.div>
                )}
                </AnimatePresence>

                {cards.map((card, index) => (
                    <div key={card.id} className="relative aspect-square" style={{ perspective: '1000px' }} onClick={() => handleCardClick(index)}>
                        <motion.div
                            className="relative w-full h-full"
                            style={{ transformStyle: 'preserve-3d' }}
                            animate={{ rotateY: card.isFlipped ? 180 : 0 }}
                            transition={{ duration: 0.5 }}
                        >
                            {/* Card Back */}
                            <div className="absolute w-full h-full bg-primary rounded-md flex items-center justify-center cursor-pointer shadow-md" style={{ backfaceVisibility: 'hidden' }}>
                                <BrainCircuit className="w-1/2 h-1/2 text-primary-foreground/50"/>
                            </div>
                            {/* Card Front */}
                            <div className={cn(
                                "absolute w-full h-full bg-card rounded-md flex items-center justify-center shadow-md p-2",
                                card.isMatched && "ring-2 ring-green-500"
                            )} style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
                                <Image data-ai-hint={card['data-ai-hint']} src={card.imageSrc} alt={`Card ${card.pairId}`} layout="fill" objectFit="contain" className="p-1"/>
                            </div>
                        </motion.div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default MemoryMatch;
