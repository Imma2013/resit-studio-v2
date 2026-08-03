'use client';

import React, { useState } from 'react';
import { Search, ArrowRight, Sparkles, Quote, BookOpen } from 'lucide-react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  isLoading: boolean;
}

const SAMPLE_QUERIES = [
  "What did Instagram do to differentiate itself from early photo sharing apps?",
  "How did Steve Jobs structure his daily routine and work hours?",
  "What strategies did DoorDash and Uber use to acquire early users?",
  "What is the CJR research finding on AI search engine citation accuracy?",
];

export default function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim() && !isLoading) {
      onSearch(query.trim());
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-12 flex flex-col items-center text-center">
      {/* Title & Tagline */}
      <div className="mb-8">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-600 dark:text-orange-400 text-xs font-semibold uppercase tracking-wider mb-4 shadow-sm">
          <Quote className="w-3.5 h-3.5" />
          <span>Verbatim Direct Quotes Over LLM Hallucinations</span>
        </div>

        <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-light-text dark:text-dark-text mb-3">
          Search with <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 to-amber-500">Quill</span>
        </h1>
        <p className="text-light-muted dark:text-dark-muted text-base max-w-xl mx-auto font-sans">
          The AI search engine that weaves human-verified direct quotations into analytical newsletter breakdowns.
        </p>
      </div>

      {/* Main Search Input */}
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
                onSearch(sample);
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
