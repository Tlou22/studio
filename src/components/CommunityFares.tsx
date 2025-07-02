"use client";

import { useState, useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ThumbsUp, ArrowRight } from "lucide-react";

interface Fare {
  id: number;
  from: string;
  to: string;
  fare: number;
  upvotes: number;
}

const initialFares: Fare[] = [
  { id: 1, from: 'Downtown', to: 'Airport (JFK)', fare: 52.00, upvotes: 128 },
  { id: 2, from: 'Midtown', to: 'Grand Central', fare: 15.50, upvotes: 94 },
  { id: 3, from: 'Brooklyn Bridge', to: 'Times Square', fare: 35.00, upvotes: 76 },
  { id: 4, from: 'SoHo', to: 'Chelsea Market', fare: 12.00, upvotes: 62 },
  { id: 5, from: 'Airport (LGA)', to: 'Upper East Side', fare: 45.00, upvotes: 55 },
  { id: 6, from: 'Wall Street', to: 'Museum of Modern Art', fare: 28.75, upvotes: 41 },
];

const CommunityFares = () => {
  const [fares, setFares] = useState<Fare[]>(initialFares);
  const [searchTerm, setSearchTerm] = useState('');

  const filteredFares = useMemo(() => {
    return fares.filter(fare =>
      fare.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
      fare.to.toLowerCase().includes(searchTerm.toLowerCase())
    ).sort((a, b) => b.upvotes - a.upvotes);
  }, [searchTerm, fares]);

  const handleUpvote = (id: number) => {
    setFares(fares.map(fare =>
      fare.id === id ? { ...fare, upvotes: fare.upvotes + 1 } : fare
    ));
  };

  return (
    <div className="space-y-4">
      <Input
        type="text"
        placeholder="Filter by location..."
        className="max-w-sm"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40%]">Route</TableHead>
              <TableHead className="text-right">Est. Fare</TableHead>
              <TableHead className="text-center">Upvotes</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredFares.map((fare) => (
              <TableRow key={fare.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <span>{fare.from}</span>
                    <ArrowRight className="h-4 w-4 text-purple-400" />
                    <span>{fare.to}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-mono text-green-400">${fare.fare.toFixed(2)}</TableCell>
                <TableCell className="text-center">{fare.upvotes}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" onClick={() => handleUpvote(fare.id)}>
                    <ThumbsUp className="h-4 w-4 mr-2" />
                    Upvote
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default CommunityFares;
