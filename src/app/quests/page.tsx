import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import Quests from "@/components/Quests";
import { Button } from '@/components/ui/button';
import { ArrowLeft, ScrollText } from "lucide-react";

export default function QuestsPage() {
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
              <CardTitle className="text-primary flex items-center"><ScrollText className="w-6 h-6 mr-2" />Route Quests</CardTitle>
              <CardDescription>Complete travel objectives to earn rewards and explore the city.</CardDescription>
            </CardHeader>
            <CardContent>
              <Quests />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
