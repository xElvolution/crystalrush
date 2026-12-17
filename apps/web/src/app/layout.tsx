import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CrystalRush - 16-Bit Crystal Hollow RPG',
  description:
    'CrystalRush is a 16-bit shared-city tycoon RPG: mine, fish and farm, then trade with Gems and Rush Coins in Crystal Hollow.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
