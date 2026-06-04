'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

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
}

interface ConversationListProps {
  conversations: Conversation[]
  user: UserInfo | null
}

export default function ConversationList({ conversations, user }: ConversationListProps) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' }).catch(() => {})
    router.push('/login')
    router.refresh()
  }

  return (
    <aside style={{
      width: '260px',
      flexShrink: 0,
      background: '#111',
      borderRight: '1px solid #222',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
    }}>
      {/* New chat button */}
      <div style={{ padding: '12px' }}>
        <Link href="/chat">
          <button style={{
            width: '100%',
            padding: '10px',
            borderRadius: '8px',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            fontSize: '14px',
            fontWeight: 500,
          }}>
            + New Chat
          </button>
        </Link>
      </div>

      {/* Conversation list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px' }}>
        {conversations.length === 0 && (
          <p style={{ color: '#555', fontSize: '13px', textAlign: 'center', marginTop: '20px' }}>
            No conversations yet
          </p>
        )}
        {conversations.map(conv => {
          const isActive = pathname === `/chat/${conv.id}`
          return (
            <Link key={conv.id} href={`/chat/${conv.id}`}>
              <div style={{
                padding: '8px 10px',
                borderRadius: '6px',
                marginBottom: '2px',
                background: isActive ? '#1e1e1e' : 'transparent',
                color: isActive ? '#e0e0e0' : '#888',
                fontSize: '13px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                border: isActive ? '1px solid #333' : '1px solid transparent',
                transition: 'background 0.1s',
              }}>
                {conv.title ?? 'New conversation'}
              </div>
            </Link>
          )
        })}
      </div>

      {/* User footer */}
      {user && (
        <div style={{
          padding: '10px 12px',
          borderTop: '1px solid #222',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{
              color: '#ccc',
              fontSize: '13px',
              margin: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {user.display_name ?? user.email}
            </p>
            <p style={{ color: '#555', fontSize: '11px', margin: 0 }}>{user.role}</p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              flexShrink: 0,
              padding: '5px 9px',
              borderRadius: '6px',
              background: 'transparent',
              color: '#666',
              border: '1px solid #333',
              fontSize: '12px',
            }}
          >
            Sign out
          </button>
        </div>
      )}
    </aside>
  )
}
