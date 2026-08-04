'use client';

import React from 'react';
import { Mountain, Quote, ExternalLink, Bookmark } from 'lucide-react';
import MessageSources, { SourceItem } from './MessageSources';

export interface EvidenceQuote {
  id: string;
  verbatimQuote: string;
  sourceUrl: string;
  authorOrPublisher: string;
  qualityScore: number;
}

interface NewsletterViewProps {
  query: string;
  answerMarkdown: string;
  sources: SourceItem[];
  quotes?: EvidenceQuote[];
  isStreaming: boolean;
}

export default function NewsletterView({
  query,
  answerMarkdown,
  sources,
  quotes = [],
  isStreaming,
}: NewsletterViewProps) {
  const quoteById = new Map(quotes.map(quote => [quote.id, quote]));

  const renderContent = (content: string) => {
    if (!content) return null;

    const sections = content.split(/(?=###\s+)/g);

    return sections.map((sec, secIdx) => {
      const lines = sec.split('\n');
      const headerLine = lines.find(l => l.startsWith('### '));
      const bodyLines = lines.filter(l => !l.startsWith('### '));

      return (
        <div key={secIdx} className="mb-8">
          {headerLine && (
            <h2 className="font-serif text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
              {headerLine.replace('### ', '')}
            </h2>
          )}

          <div className="space-y-4">
            {bodyLines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;

              // Handle [[quote:Q1]] placeholder
              const quoteMatch = trimmed.match(/^\[\[quote:(Q\d+)\]\]$/);
              if (quoteMatch) {
                const quote = quoteById.get(quoteMatch[1]);
                if (!quote) return null;
                return (
                  <figure key={lineIdx} className="my-6 pl-5 border-l-4 border-orange-500 py-2 bg-orange-500/5 rounded-r-xl">
                    <p className="font-serif text-lg md:text-xl text-slate-800 dark:text-slate-200 leading-relaxed italic">
                      “{quote.verbatimQuote}”
                    </p>
                    <a
                      href={quote.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center space-x-1 border-b border-orange-500 text-xs font-semibold tracking-wide text-orange-600 dark:text-orange-400 hover:text-orange-700"
                    >
                      <span>— {quote.authorOrPublisher}</span>
                      <ExternalLink className="w-3 h-3 ml-1" />
                    </a>
                  </figure>
                );
              }

              // Handle markdown blockquote starting with '>'
              if (trimmed.startsWith('>')) {
                const quoteText = trimmed.replace(/^>\s*/, '');
                return (
                  <figure key={lineIdx} className="my-6 pl-5 border-l-4 border-orange-500 py-2 bg-orange-500/5 rounded-r-xl">
                    <p className="font-serif text-lg md:text-xl text-slate-800 dark:text-slate-200 leading-relaxed italic">
                      {quoteText}
                    </p>
                  </figure>
                );
              }

              // Handle author attribution starting with '—' or '--'
              if (trimmed.startsWith('—') || trimmed.startsWith('--')) {
                return (
                  <p key={lineIdx} className="-mt-3 mb-4 text-xs font-semibold text-orange-600 dark:text-orange-400 font-sans tracking-wide">
                    {trimmed}
                  </p>
                );
              }

              // Render bullet points or regular paragraph text
              return (
                <p key={lineIdx} className="font-sans text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                  {trimmed}
                </p>
              );
            })}
          </div>
        </div>
      );
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Query Banner */}
      <div className="mb-8 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-start justify-between">
        <div>
          <div className="flex items-center space-x-2 text-xs font-sans font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
            <Mountain className="w-4 h-4 text-orange-500" />
            <span>Alpine Evidence Brief</span>
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            "{query}"
          </h1>
        </div>

        {isStreaming && (
          <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping"></span>
            <span>Firecrawl Scraping & Streaming...</span>
          </div>
        )}
      </div>

      {/* Primary Sources Grid (Perplexity / Vane Style) */}
      <MessageSources sources={sources} />

      {/* Owaves Newsletter Answer Body */}
      <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-10 shadow-lg">
        {renderContent(answerMarkdown)}

        {isStreaming && (
          <div className="inline-block w-2 h-5 bg-orange-500 ml-1 animate-ping" />
        )}
      </article>
    </div>
  );
}
