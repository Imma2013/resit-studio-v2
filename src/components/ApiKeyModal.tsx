'use client';

import React, { useState } from 'react';
import { Key, Check, X, ShieldCheck } from 'lucide-react';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  setApiKey: (key: string) => void;
}

export default function ApiKeyModal({ isOpen, onClose, apiKey, setApiKey }: ApiKeyModalProps) {
  const [inputKey, setInputKey] = useState(apiKey);
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    setApiKey(inputKey.trim());
    localStorage.setItem('quill_openrouter_key', inputKey.trim());
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border rounded-2xl p-6 max-w-md w-full shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-light-text dark:text-dark-text">OpenRouter API Key</h3>
            <p className="text-xs text-light-muted dark:text-dark-muted">Power Quill with free or custom LLM models</p>
          </div>
        </div>

        <div className="space-y-4">
          <input
            type="password"
            placeholder="sk-or-v1-..."
            value={inputKey}
            onChange={(e) => setInputKey(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/50"
          />

          <div className="flex items-center space-x-2 text-xs text-light-muted dark:text-dark-muted bg-light-hover dark:bg-dark-hover p-3 rounded-xl">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Your key is stored locally in your browser and never saved on external servers.</span>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-xl border border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 text-xs font-medium rounded-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center space-x-1.5 shadow-lg shadow-orange-500/20 transition"
            >
              {saved ? <Check className="w-4 h-4" /> : null}
              <span>{saved ? 'Saved!' : 'Save Key'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
