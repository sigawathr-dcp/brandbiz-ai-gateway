import { cookies } from 'next/headers'
import ConversationList from '@/components/ConversationList'
import ConsentGate from '@/components/ConsentGate'

interface Conversation {
  id: string
  title: string | null
  updated_at: string
}

interface UserInfo {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  role: string
  requires_consent: boolean
}

async function fetchFromBackend<T>(path: string, token: string): Promise<T | null> {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:8000'
  try {
    const res = await fetch(`${backendUrl}${path}`, {
      headers: { Cookie: `access_token=${token}` },
      cache: 'no-store',
    })
    if (!res.ok) return null
    return res.json() as Promise<T>
  } catch {
    return null
  }
}

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value || ''

  const [conversations, user] = await Promise.all([
    fetchFromBackend<Conversation[]>('/conversations', token),
    fetchFromBackend<UserInfo>('/auth/me', token),
  ])

  return (
    <ConsentGate requiresConsent={user?.requires_consent ?? false}>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        <ConversationList conversations={conversations ?? []} user={user} />
        <main style={{ flex: 1, overflow: 'hidden' }}>{children}</main>
      </div>
    </ConsentGate>
  )
}
