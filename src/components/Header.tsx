import { Car } from 'lucide-react';

const Header = () => {
  return (
    <header className="bg-purple-800 shadow-lg">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8 flex items-center">
        <Car className="h-8 w-8 text-purple-400" />
        <h1 className="ml-3 text-3xl font-bold text-purple-400 tracking-tight">
          TaxiWav
        </h1>
      </div>
    </header>
  );
};

export default Header;
