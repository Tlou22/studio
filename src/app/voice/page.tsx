
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import VoiceSigns from "@/components/VoiceSigns";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Mic } from "lucide-react";

export default function VoicePage() {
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
              <CardTitle className="text-primary flex items-center"><Mic className="w-6 h-6 mr-2" />Voice Signs & Recordings</CardTitle>
              <CardDescription>Play pre-recorded phrases or manage your own voice recordings.</CardDescription>
            </CardHeader>
            <CardContent>
              <VoiceSigns />
            </CardContent>
          </Card>
        </div>
      </main>
      <div className="flex-shrink-0 w-full h-[50px] bg-muted flex items-center justify-center text-muted-foreground text-sm border-t">
          Ad Banner
      </div>
    </div>
  );
}
