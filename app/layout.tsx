import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import './globals.css'

export const metadata: Metadata = {
  title: 'Research Papers · Tuan Nguyen',
  description: 'Auto-updated, searchable lists of research papers: LLM serving, federated learning, backdoor learning and machine unlearning.',
  openGraph: {
    title: 'Research Papers · Tuan Nguyen',
    description: 'Auto-updated, searchable lists of research papers: LLM serving, federated learning, backdoor learning and machine unlearning.',
    type: 'website',
    locale: 'en_GB',
    siteName: 'Research Papers',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Research Papers · Tuan Nguyen',
    description: 'Auto-updated, searchable lists of research papers.',
  },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#F6F5F2" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0E1116" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon-192.svg" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <Script id="clustrmaps" strategy="lazyOnload"
          src="https://clustrmaps.com/map_v2.js?d=7-Udvej828PGj6gVsaVm-bV7Pu4M0wfCk72xPaD7RNM&cl=ffffff&w=200" />
      </body>
    </html>
  )
}