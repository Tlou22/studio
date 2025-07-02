import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import DisplayMessage from "@/components/DisplayMessage";
import { Button } from '@/components/ui/button';
import { ArrowLeft, MessageSquare } from "lucide-react";

export default function MessagePage() {
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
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
              <CardTitle className="text-purple-400 flex items-center"><MessageSquare className="w-6 h-6 mr-2" />Display Message</CardTitle>
              <CardDescription>Show a large, high-contrast message to your passenger.</CardDescription>
            </CardHeader>
            <CardContent>
              <DisplayMessage />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
