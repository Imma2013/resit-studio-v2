'use client';

import React from 'react';
import { Feather } from 'lucide-react';
import MessageSources, { SourceItem } from './MessageSources';

interface NewsletterViewProps {
  query: string;
  answerMarkdown: string;
  sources: SourceItem[];
  isStreaming: boolean;
}

export default function NewsletterView({
  query,
  answerMarkdown,
  sources,
  isStreaming,
}: NewsletterViewProps) {
  // Owaves clean editorial formatter (no orange borders!)
  const renderOwavesContent = (content: string) => {
    if (!content) return null;

    const sections = content.split(/(?=###\s+)/g);

    return sections.map((sec, secIdx) => {
      const lines = sec.split('\n');
      const headerLine = lines.find(l => l.startsWith('### '));
      const bodyLines = lines.filter(l => !l.startsWith('### '));

      return (
        <div key={secIdx} className="mb-10">
          {headerLine && (
            <h2 className="font-serif text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mb-4 pb-2 border-b border-slate-200 dark:border-slate-800">
              {headerLine.replace('### ', '')}
            </h2>
          )}

          <div className="space-y-4">
            {bodyLines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;

              // Render verbatim blockquote (Owaves Style: clean text with smart quotes, no bright border boxes)
              if (trimmed.startsWith('>') || trimmed.startsWith('“') || trimmed.startsWith('"')) {
                const quoteText = trimmed.replace(/^>\s*/, '').replace(/^“|"$|^"/g, '');
                
                const parts = quoteText.split(/(\*\*.*?\*\*)/g);

                return (
                  <div key={lineIdx} className="my-5 pl-4 border-l-2 border-slate-400 dark:border-slate-600 py-1">
                    <p className="font-serif text-lg md:text-xl text-slate-800 dark:text-slate-200 leading-relaxed italic">
                      “{parts.map((p, pIdx) => {
                        if (p.startsWith('**') && p.endsWith('**')) {
                          return (
                            <strong key={pIdx} className="font-bold not-italic text-slate-950 dark:text-white">
                              {p.slice(2, -2)}
                            </strong>
                          );
                        }
                        return p;
                      })}”
                    </p>
                  </div>
                );
              }

              // Attribution line
              if (trimmed.startsWith('—') || trimmed.startsWith('- ')) {
                return (
                  <p key={lineIdx} className="text-xs font-sans font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest -mt-2 mb-4">
                    {trimmed}
                  </p>
                );
              }

              // Regular paragraph commentary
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
            <Feather className="w-4 h-4 text-slate-700 dark:text-slate-300" />
            <span>Quill Owaves Analytical Breakdown</span>
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            "{query}"
          </h1>
        </div>

        {isStreaming && (
          <div className="flex items-center space-x-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Fetching Verified Quotes...</span>
          </div>
        )}
      </div>

      {/* Primary Sources Grid (Vane / Google AI Style) */}
      <MessageSources sources={sources} />

      {/* Owaves Newsletter Answer Body */}
      <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 md:p-10 shadow-lg">
        {renderOwavesContent(answerMarkdown)}

        {isStreaming && (
          <div className="inline-block w-2 h-5 bg-slate-400 ml-1 animate-ping" />
        )}
      </article>
    </div>
  );
}
