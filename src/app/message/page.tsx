
"use client";

import Link from 'next/link';
import { Suspense } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import DisplayMessage from "@/components/DisplayMessage";
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessageSquare } from "lucide-react";

// A small wrapper to use Suspense for the DisplayMessage component
function DisplayMessageWrapper() {
  return (
    <Suspense fallback={<div>Loading message...</div>}>
      <DisplayMessage />
    </Suspense>
  );
}

export default function MessagePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><MessageSquare className="w-6 h-6 mr-2" />Display Message</CardTitle>
              <CardDescription>Show a large, high-contrast message to the driver. The list below shows common phrases you can display.</CardDescription>
            </CardHeader>
            <CardContent>
              <DisplayMessageWrapper />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
