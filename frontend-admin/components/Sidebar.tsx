'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Ic, type IconProps } from '@/components/ui/Icon'

type IconDef = (props: IconProps) => React.ReactElement

interface NavItem {
  href: string
  label: string
  Icon: IconDef
}

const PRIMARY_NAV: NavItem[] = [
  { href: '/', label: 'Dashboard', Icon: Ic.BarChart2 },
  { href: '/admin-console', label: 'Admin Console', Icon: Ic.Settings },
]

const GOVERNANCE_NAV: NavItem[] = [
  { href: '/users', label: 'Users', Icon: Ic.Users },
  { href: '/audit', label: 'Audit Log', Icon: Ic.FileText },
  { href: '/reveal', label: 'Reveal Queue', Icon: Ic.Eye },
]

function NavLink({ href, label, Icon, active }: NavItem & { active: boolean }) {
  return (
    <Link
      href={href}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        padding: '7px 12px',
        borderRadius: 6,
        marginBottom: 1,
        color: active ? 'var(--accent)' : 'var(--muted)',
        background: active ? 'var(--accent-subtle)' : 'transparent',
        fontSize: 13,
        fontWeight: active ? 500 : 400,
        textDecoration: 'none',
        transition: 'color 0.1s, background 0.1s',
      }}
    >
      <Icon size={14} style={{ flexShrink: 0, opacity: active ? 1 : 0.7 }} />
      {label}
    </Link>
  )
}

export default function Sidebar() {
  const path = usePathname()

  function isActive(href: string) {
    return href === '/' ? path === '/' : path.startsWith(href)
  }

  return (
    <nav style={{
      width: 'var(--sidebar-w)',
      height: '100vh',
      position: 'sticky',
      top: 0,
      background: 'var(--surface)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      overflowY: 'auto',
    }}>
      {/* Logo block */}
      <div style={{
        padding: '18px 18px 14px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        flexShrink: 0,
      }}>
        <div style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          background: 'var(--accent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          flexShrink: 0,
        }}>
          <Ic.Cpu size={16} />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.3, color: 'var(--text)' }}>
            Decomplica AI
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 11 }}>Gateway</div>
        </div>
      </div>

      {/* Primary nav */}
      <div style={{ padding: '10px 8px 0', flexShrink: 0 }}>
        {PRIMARY_NAV.map(item => (
          <NavLink key={item.href} {...item} active={isActive(item.href)} />
        ))}
      </div>

      {/* Governance group */}
      <div style={{ padding: '16px 8px 0', flexShrink: 0 }}>
        <div style={{
          fontSize: 10,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.07em',
          color: 'var(--muted)',
          padding: '0 12px 6px',
        }}>
          Governance
        </div>
        {GOVERNANCE_NAV.map(item => (
          <NavLink key={item.href} {...item} active={isActive(item.href)} />
        ))}
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* Operator footer */}
      <div style={{
        padding: '12px 16px 16px',
        borderTop: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 24,
            height: 24,
            borderRadius: '50%',
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <Ic.User size={12} style={{ color: 'var(--muted)' }} />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-2)' }}>Operator</div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>AI Gateway v1</div>
          </div>
        </div>
      </div>
    </nav>
  )
}
