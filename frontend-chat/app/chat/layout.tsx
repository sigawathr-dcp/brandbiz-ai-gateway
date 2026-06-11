import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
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

/**
 * Fetch from the internal backend.
 *
 * Returns the parsed JSON on success, or null on 404/other non-fatal codes.
 * Throws on network errors (ECONNREFUSED etc.) and on 401 (let the caller
 * redirect to login) so failures never silently produce a logged-out sidebar.
 */
async function fetchFromBackend<T>(path: string, token: string): Promise<T | null> {
  const backendUrl = process.env.BACKEND_URL || 'http://localhost:8000'
  // Network errors propagate — they must not be swallowed here.
  const res = await fetch(`${backendUrl}${path}`, {
    headers: { Cookie: `access_token=${token}` },
    cache: 'no-store',
  })
  if (res.status === 401) {
    // Token missing or expired — hard throw so the layout can redirect.
    throw Object.assign(new Error('Unauthorized'), { status: 401 })
  }
  if (!res.ok) return null
  return res.json() as Promise<T>
}

export default async function ChatLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value || ''

  if (!token) {
    redirect('/login')
  }

  let user: UserInfo | null = null
  let conversations: Conversation[] | null = null

  try {
    ;[conversations, user] = await Promise.all([
      fetchFromBackend<Conversation[]>('/conversations', token),
      fetchFromBackend<UserInfo>('/auth/me', token),
    ])
  } catch (err: unknown) {
    const status = (err as { status?: number }).status
    if (status === 401) {
      // Expired or invalid token — send back to login.
      redirect('/login')
    }
    // Network / 5xx: backend unreachable. Re-throw so Next.js error.tsx
    // (or the default error boundary) shows "Something went wrong" rather
    // than rendering a sidebar with no user info.
    throw err
  }

  return (
    <ConsentGate requiresConsent={user?.requires_consent ?? false}>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
        <ConversationList conversations={conversations ?? []} user={user} />
        <main style={{ flex: 1, overflow: 'hidden' }}>{children}</main>
      </div>
    </ConsentGate>
  )
}
