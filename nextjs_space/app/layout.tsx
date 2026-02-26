import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXTAUTH_URL || 'http://localhost:3000'),
  title: 'SUCA - Simulador Urbanista Col·lectiu Avançat',
  description: 'Joc educatiu de simulacio urbanistica multijugador per explorar dinamiques de mercat immobiliari i corrupcio politica',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
  },
  openGraph: {
    title: 'SUCA - Simulador Urbanista Col·lectiu Avançat',
    description: 'Joc educatiu de simulacio urbanistica multijugador per explorar dinamiques de mercat immobiliari i corrupcio politica',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ca" suppressHydrationWarning>
      <head>
        <script src="https://apps.abacus.ai/chatllm/appllm-lib.js"></script>
      </head>
      <body className={`${inter?.className ?? ''} bg-slate-900 text-white antialiased`}>
        {children}
      </body>
    </html>
  );
}
