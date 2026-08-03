'use client';

import React, { useState } from 'react';
import { Feather, Key, User, LogOut } from 'lucide-react';
import ApiKeyModal from './ApiKeyModal';

interface HeaderProps {
  apiKey: string;
  setApiKey: (key: string) => void;
}

export default function Header({ apiKey, setApiKey }: HeaderProps) {
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  return (
    <header className="w-full border-b border-light-border dark:border-dark-border bg-light-bg/80 dark:bg-dark-bg/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
      <div className="flex items-center space-x-3 cursor-pointer" onClick={() => window.location.href = '/'}>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-400 flex items-center justify-center shadow-lg shadow-orange-500/20">
          <Feather className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="font-serif text-xl font-bold tracking-tight text-light-text dark:text-dark-text flex items-center gap-2">
            Quill <span className="text-xs font-sans font-medium px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">Quote-First AI</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        <button
          onClick={() => setIsKeyModalOpen(true)}
          className={`flex items-center space-x-2 text-xs font-medium px-3 py-2 rounded-xl transition border ${
            apiKey
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30 hover:bg-orange-500/20'
          }`}
        >
          <Key className="w-3.5 h-3.5" />
          <span>{apiKey ? 'API Key Active' : 'Set OpenRouter Key'}</span>
        </button>

        <ApiKeyModal
          isOpen={isKeyModalOpen}
          onClose={() => setIsKeyModalOpen(false)}
          apiKey={apiKey}
          setApiKey={setApiKey}
        />
      </div>
    </header>
  );
}
