'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mountain, ShieldCheck, Flame, LogIn, LogOut, User } from 'lucide-react';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';

interface HeaderProps {
  onOpenSettings?: () => void;
}

export default function Header({ onOpenSettings }: HeaderProps) {
  const [user, setUser] = useState<FirebaseUser | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Firebase auth error:", err);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Firebase signout error:", err);
    }
  };

  return (
    <header className="w-full border-b border-light-border dark:border-dark-border bg-light-bg/80 dark:bg-dark-bg/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
      <Link href="/" className="flex items-center space-x-3 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
          <Mountain className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-serif text-xl font-bold tracking-tight text-light-text dark:text-dark-text flex items-center gap-2">
            Alpine <span className="text-xs font-sans font-medium px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">AI Search</span>
          </h1>
        </div>
      </Link>

      <div className="flex items-center space-x-4">
        <div className="hidden md:flex items-center gap-2 text-xs font-medium text-light-muted dark:text-dark-muted">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Firecrawl & Quote-Grounded</span>
        </div>

        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-light-border dark:border-dark-border bg-light-card dark:bg-dark-card hover:bg-light-hover dark:hover:bg-dark-hover text-light-text dark:text-dark-text transition flex items-center gap-1.5 animate-pulse"
          >
            <Flame className="w-3.5 h-3.5 text-orange-500" />
            <span>Settings</span>
          </button>
        )}

        {user ? (
          <div className="flex items-center space-x-3">
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.displayName || "User"} className="w-7 h-7 rounded-full border border-orange-500" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-orange-500/15 flex items-center justify-center border border-orange-500/30 text-orange-600 dark:text-orange-400">
                <User className="w-4 h-4" />
              </div>
            )}
            <button
              onClick={handleSignOut}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-rose-500/20 text-rose-500 hover:bg-rose-500/10 transition flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            onClick={handleSignIn}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-orange-500 text-white hover:bg-orange-600 transition flex items-center gap-1.5 shadow-lg shadow-orange-500/20"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
}
