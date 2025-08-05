
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import DotsAndBoxes from "@/components/DotsAndBoxes";
import { Button } from '@/components/ui/button';
import { ArrowLeft } from "lucide-react";

// Custom Icon for the Dots and Boxes game title
const DotsAndBoxesTitleIcon = () => (
    <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary mr-2">
        <circle cx="25" cy="25" r="10" fill="currentColor"/>
        <circle cx="75" cy="25" r="10" fill="currentColor"/>
        <circle cx="25" cy="75" r="10" fill="currentColor"/>
        <circle cx="75" cy="75" r="10" fill="currentColor"/>
        <rect x="25" y="18" width="50" height="14" rx="7" fill="currentColor" fillOpacity="0.5"/>
        <rect x="18" y="25" width="14" height="50" rx="7" fill="currentColor" fillOpacity="0.5"/>
    </svg>
);

export default function DotsAndBoxesPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-5xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/games">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Games
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center">
                  <DotsAndBoxesTitleIcon />
                  Dots and Boxes
              </CardTitle>
              <CardDescription>Connect the dots to form boxes. Beat the AI to win!</CardDescription>
            </CardHeader>
            <CardContent>
              <DotsAndBoxes />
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
