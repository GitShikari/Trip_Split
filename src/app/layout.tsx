import type { Metadata, Viewport } from 'next';
import { AuthProvider } from '@/components/auth/AuthProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'TripSplit — Multi-Stop Group Trip Planner & Smart Settlement',
  description:
    'Plan multi-stop collaborative journeys, handle late joiners & early exits automatically, track shared expenses with exact rounding, and settle with minimal transfers.',
  icons: {
    icon: '/images/logo-mark.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1E1B4B',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body className="min-h-screen font-sans antialiased selection:bg-orange-200 selection:text-indigo-950">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
