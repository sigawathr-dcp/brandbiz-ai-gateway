import type { Metadata } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Sans_Thai, IBM_Plex_Mono } from 'next/font/google'
import ThemeToggle from '@/components/ui/ThemeToggle'
import './globals.css'

const ibmSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

const ibmSansThai = IBM_Plex_Sans_Thai({
  subsets: ['thai'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans-thai',
  display: 'swap',
})

const ibmMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AI Gateway',
  description: 'Decomplica AI Chat',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={`${ibmSans.variable} ${ibmSansThai.variable} ${ibmMono.variable}`}
    >
      <head>
        {/* Apply saved theme before React hydrates to prevent flash */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem('dca_dark')==='true')document.documentElement.setAttribute('data-theme','dark')}catch{}` }} />
      </head>
      <body style={{ height: '100vh', overflow: 'hidden' }}>
        {children}
        <ThemeToggle />
      </body>
    </html>
  )
}
