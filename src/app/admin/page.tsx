
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import Header from '@/components/Header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Shield } from 'lucide-react';

export default function AdminPage() {
  const { user, isAdmin, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If not loading and the user is not an admin, redirect them.
    if (!isLoading && !isAdmin) {
      router.push('/');
    }
  }, [user, isAdmin, isLoading, router]);

  if (isLoading || !isAdmin) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-grow flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </main>
      </div>
    );
  }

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
          <Card>
            <CardHeader>
              <CardTitle className="text-primary flex items-center"><Shield className="w-6 h-6 mr-2" />Admin Panel</CardTitle>
              <CardDescription>This is a protected area for administrators.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <section className="space-y-2">
                <h3 className="text-lg font-semibold">Welcome, Admin!</h3>
                <p className="text-muted-foreground">
                  You have access to special privileges, such as deleting community submissions.
                </p>
              </section>
              <section className="space-y-4 p-4 border rounded-lg">
                <h3 className="text-lg font-semibold">Managing Admin Users</h3>
                <p className="text-muted-foreground">
                  To grant admin privileges to another user, you must run a command-line script from a secure development environment. The user must have already signed into the application at least once with their Google account.
                </p>
                <div className="bg-muted/50 p-4 rounded-md">
                    <code className="text-sm font-mono break-words">
                        node scripts/set-admin.js another-user@example.com
                    </code>
                </div>
                 <p className="text-sm text-muted-foreground">
                  This requires setting up the project locally and having access to the Firebase Admin SDK service account credentials. Refer to the project's README and the `scripts/set-admin.js` file for detailed instructions.
                </p>
              </section>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
