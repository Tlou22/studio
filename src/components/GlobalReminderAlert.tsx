"use client";

import { useSettings } from "@/context/SettingsContext";
import { motion, AnimatePresence } from "framer-motion";
import { Bell } from "lucide-react";
import { Button } from "./ui/button";

const GlobalReminderAlert = () => {
    const { isAlerting, setReminderDestination, reminderDestination } = useSettings();

    const handleDismiss = () => {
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
