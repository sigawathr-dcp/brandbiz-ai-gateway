import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'AI Gateway Admin',
  description: 'Company AI Gateway Administration',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
