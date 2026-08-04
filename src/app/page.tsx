'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import SearchBar from '@/components/SearchBar';
import NewsletterView, { EvidenceQuote } from '@/components/NewsletterView';
import { SourceItem } from '@/components/MessageSources';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { BookOpen, Sparkles, Clock, History } from 'lucide-react';

export default function Home() {
  const [query, setQuery] = useState('');
  const [answerMarkdown, setAnswerMarkdown] = useState('');
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [quotes, setQuotes] = useState<EvidenceQuote[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  // Convex mutations & queries
  const saveSearchMutation = useMutation(api.searches.saveSearch);
  const recentSearches = useQuery(api.searches.getRecentSearches, { limit: 10 });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleSearch = async (
    searchQuery: string,
    modelName: string = 'openai/gpt-oss-20b:free',
    openRouterKey?: string,
    firecrawlKey?: string
  ) => {
    setQuery(searchQuery);
    setIsLoading(true);
    setError(null);
    setAnswerMarkdown('');
    setSources([]);
    setQuotes([]);

    let fetchedSources: SourceItem[] = [];
    let fetchedQuotes: EvidenceQuote[] = [];
    let accumulatedMarkdown = '';

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: searchQuery,
          model: modelName,
          openRouterKey,
          firecrawlKey,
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
            if (meta.sources) {
              setSources(meta.sources);
              fetchedSources = meta.sources;
            }
            if (meta.quotes) {
              setQuotes(meta.quotes);
              fetchedQuotes = meta.quotes;
            }
          } catch {
            // Ignore JSON parse error
          }
          buffer = parts[1] || '';
          isMetaRead = true;
        }

        if (isMetaRead) {
          accumulatedMarkdown += buffer;
          setAnswerMarkdown(prev => prev + buffer);
          buffer = '';
        }
      }

      // Save complete search to Convex DB
      try {
        await saveSearchMutation({
          userId: user?.uid || undefined,
          query: searchQuery,
          answerMarkdown: accumulatedMarkdown,
          sources: fetchedSources,
          quotes: fetchedQuotes,
        });
      } catch (convexErr) {
        console.warn("Failed to persist search to Convex:", convexErr);
      }

    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text antialiased">
      <Header onOpenSettings={() => setShowHistory(!showHistory)} />

      <div className="flex-1 flex flex-col md:flex-row">
        {/* Search History Sidebar */}
        {showHistory && (
          <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-light-border dark:border-dark-border p-4 bg-light-card/50 dark:bg-dark-card/50 backdrop-blur-sm">
            <h3 className="font-serif text-sm font-semibold uppercase tracking-wider mb-4 text-orange-500 flex items-center gap-1.5 border-b border-light-border dark:border-dark-border pb-2">
              <History className="w-4 h-4" />
              <span>Search History</span>
            </h3>
            <div className="space-y-2">
              {recentSearches?.map((s) => (
                <button
                  key={s._id}
                  onClick={() => {
                    setQuery(s.query);
                    setAnswerMarkdown(s.answerMarkdown);
                    setSources(s.sources);
                    setQuotes(s.quotes || []);
                    setShowHistory(false);
                  }}
                  className="w-full text-left p-2.5 rounded-xl border border-light-border dark:border-dark-border bg-light-card dark:bg-dark-card hover:bg-light-hover dark:hover:bg-dark-hover transition text-xs truncate font-medium text-light-text dark:text-dark-text"
                >
                  {s.query}
                </button>
              ))}
              {(!recentSearches || recentSearches.length === 0) && (
                <p className="text-xs text-light-muted dark:text-dark-muted italic">No searches found.</p>
              )}
            </div>
          </aside>
        )}

        <div className="flex-1">
          {!query && !answerMarkdown && !isLoading ? (
            <SearchBar onSearch={handleSearch} isLoading={isLoading} />
          ) : (
            <div className="py-6">
              <div className="max-w-4xl mx-auto px-4 mb-4 flex items-center justify-between">
                <button
                  onClick={() => {
                    setQuery('');
                    setAnswerMarkdown('');
                    setSources([]);
                    setQuotes([]);
                  }}
                  className="text-xs font-semibold text-orange-500 hover:text-orange-600 transition flex items-center space-x-1"
                >
                  ← Back to Search
                </button>
              </div>

              {error ? (
                <div className="max-w-2xl mx-auto my-12 p-6 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-center shadow-lg">
                  <h3 className="font-bold text-lg mb-2 font-serif">Search Error</h3>
                  <p className="text-sm font-sans">{error}</p>
                </div>
              ) : (
                <NewsletterView
                  query={query}
                  answerMarkdown={answerMarkdown}
                  sources={sources}
                  quotes={quotes}
                  isStreaming={isLoading}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
