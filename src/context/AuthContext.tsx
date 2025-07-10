
"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';

// A simplified AuthContext that removes all Firebase logic.
// The app no longer has a concept of signed-in users.

interface AuthContextType {
  user: null;
  isAdmin: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const value = {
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
