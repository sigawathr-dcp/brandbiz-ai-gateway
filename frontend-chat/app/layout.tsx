import type { Metadata } from 'next'
import { IBM_Plex_Sans, IBM_Plex_Sans_Thai, IBM_Plex_Mono } from 'next/font/google'
import TweaksPanel from '@/components/ui/TweaksPanel'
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
        {/* Restore tweaks before React hydrates to prevent flash */}
        <script dangerouslySetInnerHTML={{ __html: `
try{
  var t=localStorage.getItem('tweak-theme');
  if(t==='dark')document.documentElement.setAttribute('data-theme','dark');
  else if(!t && localStorage.getItem('dca_dark')==='true')document.documentElement.setAttribute('data-theme','dark');
  var a=localStorage.getItem('tweak-accent');
  if(a)document.documentElement.style.setProperty('--accent',a);
  var f=localStorage.getItem('tweak-fs');
  if(f)document.documentElement.style.setProperty('--fs',f+'px');
  var d=localStorage.getItem('tweak-density');
  var dm={'compact':'14px','normal':'22px','spacious':'30px'};
  if(d&&dm[d])document.documentElement.style.setProperty('--row-pad',dm[d]);
}catch{}
        `.trim() }} />
      </head>
      <body style={{ height: '100vh', overflow: 'hidden' }}>
        {children}
        {/* Tweaks panel — fixed bottom-right, available on all pages */}
        <div style={{ position: 'fixed', bottom: 16, right: 16, zIndex: 9999 }}>
          <TweaksPanel />
        </div>
      </body>
    </html>
  )
}
