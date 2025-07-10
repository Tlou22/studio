import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Header from "@/components/Header";
import CommunityFares from "@/components/CommunityFares";
import { Button } from '@/components/ui/button';
import { ArrowLeft, Users } from "lucide-react";

export default function CommunityPage() {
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
              <CardTitle className="text-primary flex items-center"><Users className="w-6 h-6 mr-2" />Community Fares</CardTitle>
              <CardDescription>Browse and submit taxi fares sourced from the community. Admins can delete submissions.</CardDescription>
            </CardHeader>
            <CardContent>
              <CommunityFares />
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
