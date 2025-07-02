import Link from 'next/link';
import { Car, Cog } from 'lucide-react';
import { Button } from './ui/button';

const Header = () => {
  return (
    <header className="bg-purple-800 shadow-lg">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link href="/" className="flex items-center">
            <Car className="h-8 w-8 text-purple-400" />
            <h1 className="ml-3 text-3xl font-bold text-purple-400 tracking-tight">
            TaxiWav
            </h1>
        </Link>
        <Button asChild variant="ghost" size="icon">
          <Link href="/settings">
            <Cog className="h-6 w-6 text-purple-300 hover:text-white" />
            <span className="sr-only">Settings</span>
          </Link>
        </Button>
      </div>
    </header>
  );
};

export default Header;
