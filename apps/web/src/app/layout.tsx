import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CrystalRush: Crystal Hollow',
  description:
    'Explore Crystal Hollow in a cozy 16-bit town RPG: mine glowing crystal veins, fish Crystal Lake, grow crops on Sunfield Farm, complete Task Board jobs, and upgrade your tools.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#1c1830',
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
