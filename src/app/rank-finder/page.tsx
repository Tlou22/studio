import Link from 'next/link';
import Header from "@/components/Header";
import RankFinder from "@/components/RankFinder";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Search } from "lucide-react";

export default function RankFinderPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-8 flex flex-col">
        <div className="max-w-7xl mx-auto w-full flex-grow">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-4">
              <div>
                <h2 className="text-3xl font-bold text-primary flex items-center"><Search className="w-8 h-8 mr-3" />Rank Finder</h2>
                <p className="text-muted-foreground">Find nearby taxi ranks submitted by the community, or add a new one.</p>
              </div>
               <Button asChild variant="ghost">
                  <Link href="/">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Home
                  </Link>
              </Button>
          </div>
          <div className="h-[70vh] w-full rounded-lg overflow-hidden border">
             <RankFinder />
          </div>
        </div>
      </main>
    </div>
  );
}
