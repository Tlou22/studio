import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import DropOffReminder from "@/components/DropOffReminder";
import { Button } from '@/components/ui/button';
import { ArrowLeft, MapPin } from "lucide-react";

export default function ReminderPage() {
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
              <CardTitle className="text-primary flex items-center"><MapPin className="w-6 h-6 mr-2" />Drop-Off Reminder</CardTitle>
              <CardDescription>Set a destination and get an alert when you're close.</CardDescription>
            </CardHeader>
            <CardContent>
              <DropOffReminder />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
