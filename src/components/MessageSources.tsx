'use client';

import React, { useState } from 'react';
import { Globe, ExternalLink, X, FileText } from 'lucide-react';

export interface SourceItem {
  title: string;
  url: string;
  domain: string;
  quoteCount: number;
  snippet?: string;
}

interface MessageSourcesProps {
  sources: SourceItem[];
}

export default function MessageSources({ sources }: MessageSourcesProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!sources || sources.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-light-muted dark:text-dark-muted flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-orange-500" />
          <span>Primary Verified Sources ({sources.length})</span>
        </h3>
        {sources.length > 4 && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="text-xs font-medium text-orange-500 hover:text-orange-600 transition flex items-center gap-1"
          >
            View All ({sources.length})
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {sources.slice(0, 4).map((source, idx) => (
          <a
            key={idx}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border hover:border-orange-500/50 p-3 rounded-xl transition flex flex-col justify-between space-y-2 shadow-sm hover:shadow-md"
          >
            <div className="flex items-center space-x-2">
              <img
                src={`https://s2.googleusercontent.com/s2/favicons?domain_url=${encodeURIComponent(source.url)}`}
                alt="favicon"
                className="w-4 h-4 rounded shrink-0"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
              <span className="text-xs font-medium text-light-muted dark:text-dark-muted truncate">
                {source.domain}
              </span>
            </div>

            <p className="text-xs font-semibold text-light-text dark:text-dark-text line-clamp-2 group-hover:text-orange-500 transition">
              {source.title}
            </p>

            <div className="flex items-center justify-between text-[10px] text-light-muted dark:text-dark-muted pt-1 border-t border-light-border/50 dark:border-dark-border/50">
              <span className="flex items-center gap-1 text-orange-600 dark:text-orange-400 font-medium">
                <FileText className="w-3 h-3" />
                {source.quoteCount || 1} Quotes
              </span>
              <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition text-orange-500" />
            </div>
          </a>
        ))}
      </div>

      {/* Sources Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-light-card dark:bg-dark-card border border-light-border dark:border-dark-border rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] flex flex-col shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-light-border dark:border-dark-border">
              <h3 className="font-bold text-lg text-light-text dark:text-dark-text flex items-center gap-2">
                <Globe className="w-5 h-5 text-orange-500" />
                <span>All Verified Web Sources</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-3 pt-4 pr-1">
              {sources.map((source, idx) => (
                <a
                  key={idx}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-4 rounded-xl border border-light-border dark:border-dark-border hover:border-orange-500/50 bg-light-bg dark:bg-dark-bg transition group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-2">
                      <img
                        src={`https://s2.googleusercontent.com/s2/favicons?domain_url=${encodeURIComponent(source.url)}`}
                        alt="favicon"
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-xs font-semibold text-orange-500">{source.domain}</span>
                    </div>
                    <span className="text-xs text-light-muted dark:text-dark-muted">Source #{idx + 1}</span>
                  </div>
                  <h4 className="text-sm font-bold text-light-text dark:text-dark-text group-hover:text-orange-500 transition mb-1">
                    {source.title}
                  </h4>
                  {source.snippet && (
                    <p className="text-xs text-light-muted dark:text-dark-muted line-clamp-2">{source.snippet}</p>
                  )}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
