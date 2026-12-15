import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CrystalRush — 16-Bit Nervos Fiber Multiplayer RPG',
  description:
    'Multiplayer 16-bit shared-city resource RPG powered by instant Nervos Fiber micropayments, dual assets (GOLD UDT + CKB/RUSD), hold-invoice geode extraction, and Sponsored Caves.',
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
