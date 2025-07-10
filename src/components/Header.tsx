
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Cog, LogIn, LogOut } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '@/context/AuthContext';


const Header = () => {
  const { user, logOut } = useAuth();

  const handleLogout = () => {
    if (logOut) {
      logOut();
    }
  }

  return (
    <header className="bg-background border-b shadow-sm">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link href="/" className="flex items-center">
            <Image data-ai-hint="logo" src="/assets/logo.png" alt="TaxiWav Logo" width={32} height={32} />
            <h1 className="ml-3 text-3xl font-bold text-primary tracking-tight">
            TaxiWav
            </h1>
        </Link>
        <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="icon">
              <Link href="/settings">
                <Cog className="h-6 w-6 text-muted-foreground hover:text-foreground" />
                <span className="sr-only">Settings</span>
              </Link>
            </Button>
            {user ? (
                <Button onClick={handleLogout} variant="ghost" disabled={!logOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                </Button>
            ) : (
                <Button asChild variant="ghost">
                    <Link href="/login">
                        <LogIn className="mr-2 h-4 w-4" />
                        Sign In
                    </Link>
                </Button>
            )}
        </div>
      </div>
    </header>
  );
};

export default Header;
