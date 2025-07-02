"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Play, Mic, Trash2, Volume2 } from "lucide-react";

const CustomVoiceManager = () => {
  const [volume, setVolume] = useState(50);
  const customPhrases = [
    { id: 1, text: "My custom greeting" },
    { id: 2, text: "Please wait a moment" },
    { id: 3, text: "Destination confirmed" },
  ];

  return (
    <div>
      <h3 className="text-lg font-semibold mb-4 text-purple-400">Custom Recordings</h3>
      <div className="mb-6 space-y-2">
        <label htmlFor="volume" className="flex items-center text-sm font-medium">
          <Volume2 className="mr-2 h-4 w-4" /> Playback Volume
        </label>
        <Slider
          id="volume"
          defaultValue={[volume]}
          max={100}
          step={1}
          onValueChange={(value) => setVolume(value[0])}
        />
      </div>
      <div className="space-y-4">
        {customPhrases.map((phrase) => (
          <Card key={phrase.id} className="bg-teal-700/30 border-teal-700">
            <CardContent className="p-4 flex items-center justify-between">
              <p className="font-medium text-gray-200">{phrase.text}</p>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-green-400 hover:bg-green-600/20 hover:text-green-300">
                  <Play className="h-5 w-5" />
                  <span className="sr-only">Play</span>
                </Button>
                <Button variant="ghost" size="icon" className="text-purple-400 hover:bg-purple-600/20 hover:text-purple-300">
                  <Mic className="h-5 w-5" />
                  <span className="sr-only">Record</span>
                </Button>
                <Button variant="ghost" size="icon" className="text-red-400 hover:bg-red-700/20 hover:text-red-300">
                  <Trash2 className="h-5 w-5" />
                  <span className="sr-only">Delete</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CustomVoiceManager;
