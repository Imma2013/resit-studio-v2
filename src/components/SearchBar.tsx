'use client';

import React, { useState } from 'react';
import { Search, ArrowRight, Sparkles, Quote, BookOpen, Settings, Key, Cpu } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string, model: string, openRouterKey?: string, firecrawlKey?: string) => void;
  isLoading: boolean;
}

const SAMPLE_QUERIES = [
  "What did Instagram do to differentiate itself from early photo sharing apps?",
  "How did Steve Jobs structure his daily routine and work hours?",
  "What strategies did DoorDash and Uber use to acquire early users?",
  "How do top journalists find and select impact quotations for stories?",
];

const AVAILABLE_MODELS = [
  { id: 'openai/gpt-oss-20b:free', label: 'GPT-OSS 20B (OpenRouter)' },
  { id: 'google/gemma-4-26b-a4b-it:free', label: 'Gemma 4 26B (OpenRouter)' },
];

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [selectedModel, setSelectedModel] = useState('openai/gpt-oss-20b:free');
  const [showSettings, setShowSettings] = useState(false);
  const [openRouterKey, setOpenRouterKey] = useState('');
  const [firecrawlKey, setFirecrawlKey] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSearch(query.trim(), selectedModel, openRouterKey || undefined, firecrawlKey || undefined);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-12 flex flex-col items-center text-center">
      {/* Title & Tagline */}
      <div className="mb-8">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
          <Quote className="w-3.5 h-3.5" />
          <span>Alpine Quote-First Search Engine</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-light-text dark:text-dark-text mb-3">
          Search with <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">Alpine</span>
        </h1>
        <p className="text-light-muted dark:text-dark-muted text-base max-w-xl mx-auto font-sans">
          Combining Perplexity analytical structure with Owaves editorial verbatim quotes.
        </p>
      </div>

      {/* Settings Drawer Button */}
      <div className="w-full mb-4 flex justify-end">
        <button
          type="button"
          onClick={() => setShowSettings(!showSettings)}
          className="text-xs font-medium text-light-muted dark:text-dark-muted hover:text-orange-500 flex items-center space-x-1 transition"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>API Keys & Model ({selectedModel.split('/')[1] || selectedModel})</span>
        </button>
      </div>

      {/* Settings Modal Drawer */}
      {showSettings && (
        <div className="w-full mb-6 p-4 rounded-2xl bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border text-left shadow-lg text-xs space-y-3">
          <div className="flex items-center justify-between border-b border-light-border dark:border-dark-border pb-2">
            <span className="font-semibold text-light-text dark:text-dark-text flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-orange-500" /> Model & Key Configurations
            </span>
            <button
              onClick={() => setShowSettings(false)}
              className="text-light-muted hover:text-light-text dark:hover:text-white"
            >
              ✕
            </button>
          </div>

          <div>
            <label className="block text-light-muted dark:text-dark-muted mb-1 font-medium">Select Model</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full p-2 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-light-text dark:text-dark-text focus:outline-none"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-light-muted dark:text-dark-muted mb-1 font-medium flex items-center gap-1">
              <Key className="w-3 h-3 text-orange-500" /> OpenRouter API Key (Optional Override)
            </label>
            <input
              type="password"
              placeholder="sk-or-v1-..."
              value={openRouterKey}
              onChange={(e) => setOpenRouterKey(e.target.value)}
              className="w-full p-2 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-light-text dark:text-dark-text focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-light-muted dark:text-dark-muted mb-1 font-medium flex items-center gap-1">
              <Key className="w-3 h-3 text-orange-500" /> Firecrawl API Key (Optional Override)
            </label>
            <input
              type="password"
              placeholder="fc-..."
              value={firecrawlKey}
              onChange={(e) => setFirecrawlKey(e.target.value)}
              className="w-full p-2 rounded-xl bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border text-light-text dark:text-dark-text focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Main ChatGPT-style Search Input */}
      <form onSubmit={handleSubmit} className="w-full relative group">
        <div className="relative flex items-center bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border group-focus-within:border-orange-500/70 rounded-2xl shadow-xl transition-all p-2">
          <Search className="w-5 h-5 text-light-muted dark:text-dark-muted ml-3 shrink-0" />

          <input
            type="text"
            placeholder="Ask anything... (e.g. What did Instagram do to differentiate?)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isLoading}
            className="w-full bg-transparent px-4 py-3 text-base text-light-text dark:text-dark-text placeholder-light-muted dark:placeholder-dark-muted focus:outline-none font-sans"
          />

          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className={`p-3 rounded-xl transition-all flex items-center justify-center shrink-0 ${
              query.trim() && !isLoading
                ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25'
                : 'bg-light-hover dark:bg-dark-hover text-light-muted dark:text-dark-muted cursor-not-allowed'
            }`}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <ArrowRight className="w-5 h-5" />
            )}
          </button>
        </div>
      </form>

      {/* Sample Trending Queries */}
      <div className="mt-8 w-full">
        <p className="text-xs font-semibold uppercase tracking-wider text-light-muted dark:text-dark-muted mb-3 text-left flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-orange-500" />
          <span>Try These Quote-Driven Searches</span>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
          {SAMPLE_QUERIES.map((sample, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuery(sample);
                onSearch(sample, selectedModel, openRouterKey || undefined, firecrawlKey || undefined);
              }}
              className="p-3 rounded-xl border border-light-border dark:border-dark-border hover:border-orange-500/50 bg-light-card/60 dark:bg-dark-card/60 hover:bg-light-hover dark:hover:bg-dark-hover transition text-xs font-medium text-light-text dark:text-dark-text flex items-center justify-between group shadow-sm"
            >
              <span className="line-clamp-1 pr-2">{sample}</span>
              <Sparkles className="w-3.5 h-3.5 text-orange-500 opacity-0 group-hover:opacity-100 transition shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
