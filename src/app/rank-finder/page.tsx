import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import RankFinder from "@/components/RankFinder";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Search } from "lucide-react";

export default function RankFinderPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Button asChild variant="ghost" className="mb-4 -ml-4">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Link>
          </Button>
          <Card className="bg-card">
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><Search className="w-6 h-6 mr-2" />Rank Finder</CardTitle>
              <CardDescription>Find nearby taxi ranks submitted by the community, or add a new one.</CardDescription>
            </CardHeader>
            <CardContent>
              <RankFinder />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
