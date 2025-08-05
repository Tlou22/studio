
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import FareCalculator from "@/components/FareCalculator";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Calculator } from "lucide-react";

export default function FarePage() {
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
              <CardTitle className="text-primary flex items-center"><Calculator className="w-6 h-6 mr-2" />Fare Calculator</CardTitle>
              <CardDescription>Calculate total fare and change owed.</CardDescription>
            </CardHeader>
            <CardContent>
              <FareCalculator />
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
