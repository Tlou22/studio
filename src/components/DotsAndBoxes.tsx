
"use client";

import React from 'react';
import { cn } from '@/lib/utils';

// A single dot in the timeline
const TimelineDot = () => (
    <div className="flex-shrink-0 w-4 h-4 bg-white rounded-full ring-2 ring-primary ring-offset-2 ring-offset-background" />
);

// A vertical connector line (dashed)
const VerticalConnector = () => (
    <div className="flex-grow w-px border-l-2 border-dashed border-border/50" />
);

// A solid horizontal separator line
const HorizontalSeparator = () => (
    <div className="w-full h-0.5 bg-primary my-4" />
);

// A single item in the timeline, consisting of a dot and its content
const TimelineItem = ({ children, isLast = false }: { children: React.ReactNode, isLast?: boolean }) => (
    <div className="flex gap-6">
        <div className="flex flex-col items-center">
            <TimelineDot />
            {!isLast && <VerticalConnector />}
        </div>
        <div className="flex-grow pb-10">
            {children}
        </div>
    </div>
);


const DotsAndBoxes = () => {
    return (
        <div className="bg-background text-foreground p-8 rounded-lg w-full max-w-2xl mx-auto">
            <div className="flex flex-col">
                <TimelineItem>
                    <div className="h-10" />
                </TimelineItem>

                <TimelineItem>
                     <div className="h-10" />
                </TimelineItem>

                <TimelineItem>
                   <div className="h-10" />
                </TimelineItem>
                
                <HorizontalSeparator />

                <TimelineItem>
                     <div className="h-10" />
                </TimelineItem>

                <HorizontalSeparator />
                
                <TimelineItem isLast>
                    <div className="h-10" />
                </TimelineItem>
            </div>
        </div>
    );
};

export default DotsAndBoxes;
