'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

// Redirects to home page, login is now handled at /login
export default function SignInRedirectPage() {
  useEffect(() => {
    redirect('/');
  }, []);

  return null;
}
