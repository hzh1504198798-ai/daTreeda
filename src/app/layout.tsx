import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/ui/providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: '搭搭 Dada — AI Component Platform',
  description: 'Build software by describing what you want. AI generates components that work together.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <body className={inter.className}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
