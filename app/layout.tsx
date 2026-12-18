import './globals.css';
import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter/index.css';
import '@fontsource-variable/plus-jakarta-sans/index.css';
import 'leaflet/dist/leaflet.css';

export const viewport: Viewport = { width: 'device-width', initialScale: 1, maximumScale: 5 };

export const metadata: Metadata = {
  title: 'AI AirGuard — Air Quality Prediction & Early Warning System',
  description: 'AI-powered air quality prediction, pollution hotspot journey, and early warning system for Asia.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
