import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import SubscriptionsManager from "@/components/SubscriptionsManager";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Bell } from "lucide-react";

export default function SubscriptionsPage() {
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
              <CardTitle className="text-primary flex items-center"><Bell className="w-6 h-6 mr-2" />My Subscriptions</CardTitle>
              <CardDescription>Manage the routes you are subscribed to. You'll be notified of new fares submitted for these routes.</CardDescription>
            </CardHeader>
            <CardContent>
              <SubscriptionsManager />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
