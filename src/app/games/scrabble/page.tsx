'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function ScrabbleRedirectPage() {
  useEffect(() => {
    redirect('/games');
  }, []);

  return null;
}
