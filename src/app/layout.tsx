import type { Metadata } from 'next';
import './globals.css';
import ConvexClientProvider from '@/components/ConvexClientProvider';

export const metadata: Metadata = {
  title: 'Alpine — Quote-First AI Search Engine',
  description: 'An AI search engine that eliminates hallucinations by weaving verbatim quotes into newsletter breakdowns.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text antialiased selection:bg-orange-500/20 selection:text-orange-500">
        <ConvexClientProvider>
          {children}
        </ConvexClientProvider>
      </body>
    </html>
  );
}

