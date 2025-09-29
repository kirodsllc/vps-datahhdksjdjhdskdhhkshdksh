import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Analytics } from '@vercel/analytics/react'
import { ServerConfigProvider } from '@/contexts/ServerConfigContext'
import './globals.css'

export const metadata: Metadata = {
  title: 'Pointer - Premium VPS & RDP Hosting Solutions',
  description: 'Get powerful VPS and RDP servers at unbeatable prices with 99.9% uptime, SSD storage, and 24/7 support. 15-day money-back guarantee.',
  keywords: 'VPS hosting, RDP hosting, cloud servers, virtual private servers, web hosting, Pakistan hosting',
  authors: [{ name: 'Pointer Hosting' }],
  creator: 'Pointer Hosting',
  publisher: 'Pointer Hosting',
  robots: 'index, follow',
  openGraph: {
    title: 'Pointer - Premium VPS & RDP Hosting Solutions',
    description: 'Get powerful VPS and RDP servers at unbeatable prices with 99.9% uptime, SSD storage, and 24/7 support.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pointer - Premium VPS & RDP Hosting Solutions',
    description: 'Get powerful VPS and RDP servers at unbeatable prices with 99.9% uptime, SSD storage, and 24/7 support.',
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        {/* Resource hints for better performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://vercel.com" />
        
        {/* Preload critical resources */}
        {/* Image preloads removed to prevent hydration warnings for unused resources */}
        
        <style>{`
html, body {
  margin: 0;
  padding: 0;
  font-family: ${GeistSans.style.fontFamily};
  --font-sans: ${GeistSans.variable};
  --font-mono: ${GeistMono.variable};
}
        `}</style>
      </head>
      <body suppressHydrationWarning>
        <ServerConfigProvider>
          {children}
          <Analytics />
        </ServerConfigProvider>
      </body>
    </html>
  )
}
