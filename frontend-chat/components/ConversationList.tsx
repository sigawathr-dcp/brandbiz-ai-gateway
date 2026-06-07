'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Ic } from './ui/Icon'
import QuotaMeter from './QuotaMeter'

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

function groupByRecency(convs: Conversation[]) {
  const now = Date.now()
  const DAY = 86_400_000
  const groups: { label: string; items: Conversation[] }[] = [
    { label: 'Today',     items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'This week', items: [] },
    { label: 'Earlier',   items: [] },
  ]
  for (const c of convs) {
    const age = now - new Date(c.updated_at).getTime()
    if (age < DAY)          groups[0].items.push(c)
    else if (age < 2 * DAY) groups[1].items.push(c)
    else if (age < 7 * DAY) groups[2].items.push(c)
    else                    groups[3].items.push(c)
  }
  return groups.filter(g => g.items.length > 0)
}

export default function ConversationList({ conversations, user }: ConversationListProps) {
  const pathname = usePathname()
  const router = useRouter()
  const groups = groupByRecency(conversations)

  const initials = user?.display_name
    ? user.display_name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : (user?.email?.[0] ?? '?').toUpperCase()

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' }).catch(() => {})
    router.push('/login')
    router.refresh()
  }

  return (
    <aside style={{
      width: 'var(--sidebar-w)',
      flexShrink: 0,
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
    }}>

      {/* Logo block */}
      <div style={{
        padding: '14px 16px 12px',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32,
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Ic.Cpu size={17} style={{ color: '#fff' }} />
          </div>
          <div style={{ lineHeight: 1.25 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Decomplica</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>AI Gateway</div>
          </div>
        </div>
      </div>

      {/* New chat button */}
      <div style={{ padding: '10px 12px 6px', flexShrink: 0 }}>
        <Link href="/chat" style={{ display: 'block' }}>
          <button style={{
            width: '100%',
            padding: '7px 0',
            borderRadius: 'var(--radius)',
            background: 'var(--accent)',
            color: '#fff',
            border: 'none',
            fontSize: 13,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            transition: 'opacity 0.15s',
          }}>
            <Ic.Plus size={14} />
            New chat
          </button>
        </Link>
      </div>

      {/* Primary nav */}
      <nav style={{ padding: '2px 8px 6px', flexShrink: 0 }}>
        <NavItem
          href="/chat"
          icon={<Ic.MessageSquare size={14} />}
          label="Chat"
          active={pathname.startsWith('/chat')}
        />
        <NavItem
          href="#"
          icon={<Ic.BookOpen size={14} />}
          label="Knowledge base"
          muted
          badge="soon"
        />
      </nav>

      <div style={{ height: 1, background: 'var(--border)', flexShrink: 0 }} />

      {/* Conversation list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 8px' }}>
        {groups.length === 0 && (
          <p style={{ color: 'var(--muted)', fontSize: 12, textAlign: 'center', marginTop: 28, lineHeight: 1.7 }}>
            No conversations yet.
          </p>
        )}
        {groups.map(group => (
          <div key={group.label}>
            <div style={{
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--muted)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              padding: '8px 6px 3px',
            }}>
              {group.label}
            </div>
            {group.items.map(conv => {
              const isActive = pathname === `/chat/${conv.id}`
              return (
                <Link key={conv.id} href={`/chat/${conv.id}`} style={{ display: 'block' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 8px',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: 1,
                    background: isActive ? 'var(--accent-subtle)' : 'transparent',
                    color: isActive ? 'var(--accent)' : 'var(--text-2)',
                    border: `1px solid ${isActive ? 'var(--border-2)' : 'transparent'}`,
                    fontSize: 13,
                    transition: 'background 0.1s',
                    cursor: 'pointer',
                  }}>
                    <Ic.MessageSquare size={12} style={{ flexShrink: 0, color: 'var(--muted)', opacity: 0.6 }} />
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {conv.title ?? 'New conversation'}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        ))}
      </div>

      {/* Admin console link */}
      <div style={{ padding: '4px 8px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
        <a
          href={process.env.NEXT_PUBLIC_ADMIN_URL ?? 'http://localhost:3001'}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'block' }}
        >
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            padding: '5px 8px',
            borderRadius: 'var(--radius-sm)',
            color: 'var(--muted)',
            fontSize: 12,
          }}>
            <Ic.Shield size={12} />
            Admin console
          </div>
        </a>
      </div>

      {/* User footer */}
      {user && (
        <div style={{
          padding: '10px 12px',
          borderTop: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          <div style={{ marginBottom: 8 }}>
            <QuotaMeter pollInterval={30_000} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Avatar initial */}
            <div style={{
              width: 28,
              height: 28,
              borderRadius: 'var(--radius-full)',
              background: 'var(--accent-subtle)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 700,
              flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{
                margin: 0,
                fontSize: 12,
                fontWeight: 500,
                color: 'var(--text)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {user.display_name ?? user.email}
              </p>
              <p style={{ margin: 0, fontSize: 10, color: 'var(--muted)' }}>{user.role}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              style={{
                flexShrink: 0,
                padding: 5,
                borderRadius: 'var(--radius-sm)',
                background: 'transparent',
                color: 'var(--muted)',
                border: 'none',
                display: 'flex',
                transition: 'color 0.1s',
              }}
            >
              <Ic.LogOut size={14} />
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}

function NavItem({
  href, icon, label, active, muted, badge,
}: {
  href: string
  icon: React.ReactNode
  label: string
  active?: boolean
  muted?: boolean
  badge?: string
}) {
  return (
    <Link href={href} style={{ display: 'block' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '5px 8px',
        borderRadius: 'var(--radius-sm)',
        marginBottom: 1,
        background: active ? 'var(--accent-subtle)' : 'transparent',
        color: muted ? 'var(--muted)' : active ? 'var(--accent)' : 'var(--text-2)',
        fontSize: 13,
        transition: 'background 0.1s, color 0.1s',
        opacity: muted ? 0.7 : 1,
      }}>
        {icon}
        <span style={{ flex: 1 }}>{label}</span>
        {badge && (
          <span style={{
            fontSize: 9,
            fontWeight: 600,
            color: 'var(--muted)',
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: '1px 5px',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}>
            {badge}
          </span>
        )}
      </div>
    </Link>
  )
}
