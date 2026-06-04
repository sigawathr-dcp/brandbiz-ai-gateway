// Client-side API helpers (browser → Next.js API routes → FastAPI backend)
// All auth is handled via the httpOnly access_token cookie forwarded by the proxy routes.

export interface Conversation {
  id: string
  title: string | null
  created_at: string
  updated_at: string
}

export async function fetchConversations(): Promise<Conversation[]> {
  const res = await fetch('/api/conversations')
  if (!res.ok) return []
  return res.json()
}
