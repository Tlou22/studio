
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function LoginRedirectPage() {
  useEffect(() => {
    redirect('/');
  }, []);

  return null;
}
