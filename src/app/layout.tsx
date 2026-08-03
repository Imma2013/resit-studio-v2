import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Quill — Quote-First AI Search Engine',
  description: 'An AI search engine that eliminates hallucinations by weaving human-verified verbatim quotes into newsletter breakdowns.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text antialiased selection:bg-orange-500/20 selection:text-orange-500">
        {children}
      </body>
    </html>
  );
}
