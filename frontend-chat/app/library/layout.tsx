import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import NavSidebar from '@/components/NavSidebar'
import ConsentGate from '@/components/ConsentGate'

const BACKEND = process.env.BACKEND_URL || 'http://localhost:8000'

interface UserInfo {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  role: string
  requires_consent: boolean
}

async function fetchUser(token: string): Promise<UserInfo | null> {
  try {
    const res = await fetch(`${BACKEND}/auth/me`, {
      headers: { Cookie: `access_token=${token}` },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export default async function LibraryLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value
  if (!token) redirect('/login')

  const user = await fetchUser(token)
  if (!user) redirect('/login')

  return (
    <ConsentGate requiresConsent={user.requires_consent}>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        <NavSidebar user={user} />
        <main style={{ flex: 1, overflow: 'auto', minWidth: 0 }}>
          {children}
        </main>
      </div>
    </ConsentGate>
  )
}
