
'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';

// This page is currently unused and redirects to the new sign-in page.
export default function SubscriptionsPage() {
  useEffect(() => {
    redirect('/signin');
  }, []);

  return null;
}
