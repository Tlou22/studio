
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import MultiHopRoutePlanner from "@/components/MultiHopRoutePlanner";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Route } from "lucide-react";

export default function RoutePlannerPage() {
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
              <CardTitle className="text-primary flex items-center"><Route className="w-6 h-6 mr-2" />AI Route Planner</CardTitle>
              <CardDescription>Enter your start and end points, and the AI will generate a step-by-step taxi route for you.</CardDescription>
            </CardHeader>
            <CardContent>
              <MultiHopRoutePlanner />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
