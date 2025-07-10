
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function LoginPage() {
  useEffect(() => {
    redirect('/signin');
  }, []);

  return null;
}
