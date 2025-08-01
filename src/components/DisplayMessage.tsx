
"use client";

import React from 'react';
import { useSearchParams } from 'next/navigation';

// A simple component to render a single line with a dot.
const LinedPaperItem = ({ text }: { text: string }) => (
    <div className="flex items-center gap-4 py-3 border-b border-border">
        {/* The dot */}
        <div className="w-3 h-3 rounded-full bg-primary/70 flex-shrink-0" />
        {/* The text */}
        <p className="text-lg md:text-xl text-foreground flex-grow">{text}</p>
    </div>
);

const DisplayMessage = () => {
  const searchParams = useSearchParams();
  const textToDisplay = searchParams.get('text');
  
  const defaultMessages = [
    "Please drop me after the next robot.",
    "Short left, please.",
    "Stopping at the next stop sign, thank you.",
    "Could you please open the window?",
    "Does this taxi go to Sandton?",
    "Thank you, driver!",
    "One moment, please.",
    "Right here is fine, thanks."
  ];

  const messages = textToDisplay ? [textToDisplay] : defaultMessages;

  return (
    <div className="w-full max-w-2xl mx-auto p-4 md:p-6 bg-background rounded-lg">
      <div className="space-y-2">
        {messages.map((message, index) => (
          <LinedPaperItem key={index} text={message} />
        ))}
      </div>
    </div>
  );
};

export default DisplayMessage;
