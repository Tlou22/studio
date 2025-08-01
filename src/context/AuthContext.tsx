'use client';

import React, { createContext, useContext, ReactNode } from 'react';

// This is a stub implementation of the AuthContext.
// All user/admin functionality has been removed.
// It provides default "logged out" values to prevent errors
// in components that still use the useAuth hook.

interface AuthContextType {
  user: null;
  isAdmin: boolean;
  isLoading: boolean;
  // Stub functions to prevent runtime errors in components that might still call them.
  createUserWithEmail: (...args: any[]) => Promise<any>;
  signInWithEmail: (...args: any[]) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const value: AuthContextType = {
    user: null,
    isAdmin: false,
    isLoading: false,
    createUserWithEmail: async () => {},
    signInWithEmail: async () => {},
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
