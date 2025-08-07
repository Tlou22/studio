
'use client';

import Link from 'next/link';
import Header from "@/components/Header";
import CommunityAiBot from "@/components/CommunityAiBot";
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

export default function CommunityAiBotPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow flex flex-col w-full max-w-2xl mx-auto px-4 pb-4">
        <div className="flex-shrink-0 pt-4 mb-4">
            <Button asChild variant="ghost" className="-ml-4">
                <Link href="/">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
                </Link>
            </Button>
        </div>
        <CommunityAiBot />
      </main>
      {/* Ad Banner Placeholder */}
      <div className="flex-shrink-0 w-full h-[50px] bg-muted flex items-center justify-center text-muted-foreground text-sm sticky bottom-0 z-10 border-t">
          Ad Banner
      </div>
    </div>
  );
}
