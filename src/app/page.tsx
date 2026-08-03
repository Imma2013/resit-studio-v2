'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import SearchBar from '@/components/SearchBar';
import NewsletterView from '@/components/NewsletterView';
import { SourceItem } from '@/components/MessageSources';

export default function Home() {
  const [apiKey, setApiKey] = useState('');
  const [query, setQuery] = useState('');
  const [answerMarkdown, setAnswerMarkdown] = useState('');
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('quill_openrouter_key');
    if (stored) setApiKey(stored);
  }, []);

  const handleSearch = async (searchQuery: string) => {
    setQuery(searchQuery);
    setIsLoading(true);
    setError(null);
    setAnswerMarkdown('');
    setSources([]);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery,
          openRouterKey: apiKey,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to process search');
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('No stream response available');

      const decoder = new TextDecoder('utf-8');
      let isMetaRead = false;
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;

        if (!isMetaRead && buffer.includes('---META---\n')) {
          const parts = buffer.split('---META---\n');
          try {
            const meta = JSON.parse(parts[0]);
            if (meta.sources) setSources(meta.sources);
          } catch {
            // Ignore JSON parse errors
          }
          buffer = parts[1] || '';
          isMetaRead = true;
        }

        if (isMetaRead) {
          setAnswerMarkdown(prev => prev + buffer);
          buffer = '';
        }
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-light-bg dark:bg-dark-bg">
      <Header apiKey={apiKey} setApiKey={setApiKey} />

      <div className="flex-1">
        {!query && !answerMarkdown && !isLoading ? (
          <SearchBar onSearch={handleSearch} isLoading={isLoading} />
        ) : (
          <div className="py-6">
            <div className="max-w-4xl mx-auto px-4 mb-4">
              <button
                onClick={() => {
                  setQuery('');
                  setAnswerMarkdown('');
                  setSources([]);
                }}
                className="text-xs font-semibold text-orange-500 hover:text-orange-600 transition flex items-center space-x-1"
              >
                ← Back to Search
              </button>
            </div>

            {error ? (
              <div className="max-w-2xl mx-auto my-12 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-center">
                <h3 className="font-bold text-lg mb-2">Search Error</h3>
                <p className="text-sm">{error}</p>
              </div>
            ) : (
              <NewsletterView
                query={query}
                answerMarkdown={answerMarkdown}
                sources={sources}
                isStreaming={isLoading}
              />
            )}
          </div>
        )}
      </div>
    </main>
  );
}
