
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function MemoryMatchRedirectPage() {
  useEffect(() => {
    redirect('/games');
  }, []);

  return null;
}
