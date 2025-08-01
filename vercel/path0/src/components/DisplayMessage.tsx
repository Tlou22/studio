
"use client";

import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { cn } from '@/lib/utils';

// A simple component to render a single line with a dot, matching the user's image.
const LinedPaperItem = () => (
    <div className="flex items-center gap-4">
        {/* The dot */}
        <div className="w-4 h-4 rounded-full bg-primary flex-shrink-0" />
        {/* The line */}
        <div className="w-full h-px bg-border" />
    </div>
);


const DisplayMessage = () => {
  return (
    <Card className="bg-card shadow-lg">
      <CardContent className="p-8 space-y-6">
        {/* We'll render 10 lines to match the look and feel of the image. */}
        {Array.from({ length: 10 }).map((_, index) => (
          <LinedPaperItem key={index} />
        ))}
      </CardContent>
    </Card>
  );
};

export default DisplayMessage;
