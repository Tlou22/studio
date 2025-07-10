// This page has been removed as user authentication is no longer part of the application.
'use client';
import { useEffect } from 'react';
import { redirect } from 'next/navigation';

export default function SubscriptionsPage() {
  useEffect(() => {
    redirect('/');
  }, []);

  return null;
}
