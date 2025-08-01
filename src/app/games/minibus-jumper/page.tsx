
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function MinibusJumperRedirectPage() {
  useEffect(() => {
    redirect('/games');
  }, []);

  return null;
}
