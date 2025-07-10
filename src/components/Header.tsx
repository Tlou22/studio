
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Cog, LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '@/context/AuthContext';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Header = () => {
  const { user, isAdmin, logOut, isLoading } = useAuth();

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
            { !isLoading && user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={user.photoURL || undefined} alt={user.displayName || 'User'} />
                      <AvatarFallback>
                        <UserIcon />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.displayName || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                    </div>
                  </DropdownMenuLabel>
                   {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                           <Link href="/admin">
                             <ShieldCheck className="mr-2 h-4 w-4" />
                             <span>Admin Panel</span>
                           </Link>
                        </DropdownMenuItem>
                    </>
                   )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logOut}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
        </div>
      </div>
    </header>
  );
};

export default Header;
