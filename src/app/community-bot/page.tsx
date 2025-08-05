
'use client';

import Link from 'next/link';
import Header from "@/components/Header";
import CommunityBot from "@/components/CommunityBot";
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

export default function CommunityBotPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8 flex flex-col pb-24">
        <div className="w-full flex-grow flex flex-col items-center">
             <div className="w-full max-w-2xl mb-4">
                <Button asChild variant="ghost" className="-ml-4">
                    <Link href="/">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Home
                    </Link>
                </Button>
            </div>
          <CommunityBot />
        </div>
      </main>
    </div>
  );
}
