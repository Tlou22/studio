"use client";

import { Button } from "@/components/ui/button";
import { Volume2 } from "lucide-react";
import CustomVoiceManager from "./CustomVoiceManager";
import { Separator } from "./ui/separator";

const VoiceSigns = () => {
  const phrases = [
    "Hello",
    "Where are you heading?",
    "Please fasten your seatbelt",
    "Thank you",
    "Have a nice day!",
    "The fare is...",
    "Cash only, please",
    "I'm on my way",
  ];

  const speak = (text: string) => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold mb-4 text-purple-400">Common Phrases</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {phrases.map((phrase) => (
            <Button
              key={phrase}
              onClick={() => speak(phrase)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white h-20 text-base transition-transform transform hover:scale-105"
            >
              <Volume2 className="mr-2 h-5 w-5" />
              <span>{phrase}</span>
            </Button>
          ))}
        </div>
      </div>
      <Separator />
      <CustomVoiceManager />
    </div>
  );
};

export default VoiceSigns;
