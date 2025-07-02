"use client";

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Maximize } from "lucide-react";

const DisplayMessage = () => {
  const phrases = [
    "Hello! Where would you like to go?",
    "Please fasten your seatbelt.",
    "The total fare is...",
    "Thank you, and have a wonderful day!",
    "I only accept cash payments.",
    "I can take you to the airport.",
    "The journey will take about 20 minutes.",
  ];
  const [selectedMessage, setSelectedMessage] = useState(phrases[0]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4">
        <Select onValueChange={setSelectedMessage} defaultValue={selectedMessage}>
          <SelectTrigger className="w-full sm:w-[300px] bg-indigo-600 text-white border-indigo-500">
            <SelectValue placeholder="Select a phrase" />
          </SelectTrigger>
          <SelectContent>
            {phrases.map((phrase, index) => (
              <SelectItem key={index} value={phrase}>{phrase}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="relative rounded-lg p-8 bg-gray-950 border border-purple-500/30 min-h-[200px] flex items-center justify-center text-center transition-all duration-300">
        <p className="text-4xl md:text-5xl font-bold tracking-tight text-purple-400">
          {selectedMessage}
        </p>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="absolute top-2 right-2 text-gray-400 hover:text-white">
              <Maximize className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-3xl h-[80vh] bg-black text-white flex items-center justify-center p-4 border-purple-500">
            <p className="text-6xl md:text-8xl font-bold text-center leading-tight">
              {selectedMessage}
            </p>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default DisplayMessage;
