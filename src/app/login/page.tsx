
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

// This page is currently unused and redirects to the home page.
export default function LoginRedirectPage() {
  useEffect(() => {
    redirect('/');
  }, []);

  return null;
}
