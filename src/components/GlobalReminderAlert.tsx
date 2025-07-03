
"use client";

import { useSettings } from "@/context/SettingsContext";
import { motion, AnimatePresence } from "framer-motion";
import { Bell } from "lucide-react";
import { Button } from "./ui/button";
import { useEffect, useRef } from "react";

const GlobalReminderAlert = () => {
    const { isAlerting, setReminderDestination, reminderDestination } = useSettings();
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const vibrationIntervalRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        // Create audio element on mount
        if (typeof window !== "undefined") {
            audioRef.current = new Audio('/audio/dankie_driver.mp3');
            audioRef.current.loop = true;
        }

        // Cleanup on unmount
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            if (vibrationIntervalRef.current) {
                clearInterval(vibrationIntervalRef.current);
            }
            if (navigator.vibrate) {
                navigator.vibrate(0); // Stop vibration
            }
        };
    }, []);

    useEffect(() => {
        if (isAlerting) {
            // Start looping sound
            audioRef.current?.play().catch(e => console.error("Error playing alert sound:", e));

            // Start looping vibration if supported
            if (navigator.vibrate) {
                // a simple continuous pattern: vibrate for 1s, pause for 0.5s
                vibrationIntervalRef.current = setInterval(() => {
                    navigator.vibrate([1000]); 
                }, 1500);
            }
        }
        
        // This cleanup function runs when isAlerting becomes false or the component unmounts
        return () => {
            audioRef.current?.pause();
            if (vibrationIntervalRef.current) {
                clearInterval(vibrationIntervalRef.current);
            }
            if (navigator.vibrate) {
                navigator.vibrate(0); // Stop vibration
            }
        }
    }, [isAlerting]);

    const handleDismiss = () => {
        // Stop everything explicitly
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
        if (vibrationIntervalRef.current) {
            clearInterval(vibrationIntervalRef.current);
            vibrationIntervalRef.current = null;
        }
        if (navigator.vibrate) {
            navigator.vibrate(0); // Stop any ongoing vibration immediately
        }
        
        // Clear the reminder, which also sets isAlerting to false
        setReminderDestination(null);
    }

    return (
        <AnimatePresence>
            {isAlerting && (
                 <div className="fixed inset-0 bg-black/95 text-white flex flex-col items-center justify-center z-50 p-8 text-center">
                    <motion.div
                        initial={{ scale: 0.5, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="space-y-6"
                    >
                        <Bell className="mx-auto h-24 w-24 text-green-400 animate-pulse" />
                        <h2 className="text-4xl md:text-6xl font-bold">Approaching Drop-Off!</h2>
                        <p className="text-xl md:text-2xl text-gray-300">You're almost at <br/> <span className="font-bold">{reminderDestination?.name}</span>.</p>
                        <Button size="lg" onClick={handleDismiss} variant="outline" className="bg-transparent text-white border-white/80 hover:bg-white hover:text-black mt-8">
                            Dismiss
                        </Button>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    )
}

export default GlobalReminderAlert;
