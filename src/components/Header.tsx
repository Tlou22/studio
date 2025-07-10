
'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Cog, LogIn, LogOut, User, Shield } from 'lucide-react';
import { Button } from './ui/button';
import { useAuth } from '@/context/AuthContext';
import { Skeleton } from './ui/skeleton';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';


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
            {isLoading ? (
                 <Skeleton className="h-10 w-24" />
            ) : user ? (
                 <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                            <Avatar className="h-10 w-10">
                                <AvatarImage src={user.photoURL ?? ''} alt={user.displayName ?? 'User'} />
                                <AvatarFallback>
                                    <User />
                                </AvatarFallback>
                            </Avatar>
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end" forceMount>
                        <DropdownMenuLabel className="font-normal">
                        <div className="flex flex-col space-y-1">
                            <p className="text-sm font-medium leading-none">
                               {user.phoneNumber}
                            </p>
                            <p className="text-xs leading-none text-muted-foreground">
                                {isAdmin ? "Administrator" : "User"}
                            </p>
                        </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        {isAdmin && (
                             <DropdownMenuItem asChild>
                                <Link href="/admin">
                                    <Shield className="mr-2 h-4 w-4" />
                                    <span>Admin Panel</span>
                                </Link>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={logOut}>
                            <LogOut className="mr-2 h-4 w-4" />
                            <span>Log out</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : (
                <Button asChild>
                    <Link href="/signin">
                        <LogIn className="mr-2 h-4 w-4" /> Sign In
                    </Link>
                </Button>
            )}
        </div>
      </div>
    </header>
  );
};

export default Header;
