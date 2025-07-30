
"use client";

import React, { createContext, useContext, ReactNode } from 'react';

// This is a stub implementation of the AuthContext.
// All user/admin functionality has been removed.
// It provides default "logged out" values to prevent errors
// in components that still use the useAuth hook.

interface AuthContextType {
  user: null;
  isAdmin: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const value: AuthContextType = {
    user: null,
    isAdmin: false,
    isLoading: false,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
