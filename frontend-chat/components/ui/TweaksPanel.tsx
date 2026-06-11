'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ic } from './Icon'
import { ROLE_LABELS } from '@/lib/domain'
import type { Role } from '@/lib/domain'

// ---------------------------------------------------------------------------
// localStorage keys
// ---------------------------------------------------------------------------
const KEY_THEME    = 'tweak-theme'      // 'light' | 'dark'
const KEY_ACCENT   = 'tweak-accent'     // hex string
const KEY_DENSITY  = 'tweak-density'    // 'compact' | 'normal' | 'spacious'
const KEY_FS       = 'tweak-fs'         // '13' | '14' | '15' | '16'
const KEY_TIER_COMMS = 'tweak-tier-comms' // 'banner' | 'badge' | 'subtle'

const ACCENT_PRESETS = [
  { label: 'Indigo',  value: '#4f46e5' },
  { label: 'Violet',  value: '#7c3aed' },
  { label: 'Rose',    value: '#e11d48' },
  { label: 'Teal',    value: '#0d9488' },
  { label: 'Amber',   value: '#d97706' },
]

const DENSITY_MAP: Record<string, string> = {
  compact:   '14px',
  normal:    '22px',
  spacious:  '30px',
}

// ---------------------------------------------------------------------------
// TweaksPanel — self-contained floating panel
// ---------------------------------------------------------------------------

export default function TweaksPanel() {
  const [open, setOpen] = useState(false)
  const [theme, setTheme]         = useState<'light' | 'dark'>('light')
  const [accent, setAccent]       = useState('#4f46e5')
  const [density, setDensity]     = useState<'compact' | 'normal' | 'spacious'>('normal')
  const [fs, setFs]               = useState('15')
  const [tierComms, setTierComms] = useState<'banner' | 'badge' | 'subtle'>('banner')
  const [demoRole, setDemoRole]   = useState<Role>('L3')
  const [roleSwitching, setRoleSwitching] = useState(false)
  const [roleMsg, setRoleMsg]     = useState('')
  const panelRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const t = localStorage.getItem(KEY_THEME)
      if (t === 'dark') { setTheme('dark') }
      const a = localStorage.getItem(KEY_ACCENT)
      if (a) setAccent(a)
      const d = localStorage.getItem(KEY_DENSITY)
      if (d === 'compact' || d === 'spacious') setDensity(d)
      const f = localStorage.getItem(KEY_FS)
      if (f) setFs(f)
      const tc = localStorage.getItem(KEY_TIER_COMMS)
      if (tc === 'badge' || tc === 'subtle') setTierComms(tc as 'badge' | 'subtle')
    } catch { /* ignore */ }
  }, [])

  // Close on outside click
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  function applyTheme(t: 'light' | 'dark') {
    setTheme(t)
    try { localStorage.setItem(KEY_THEME, t) } catch { /* ignore */ }
    document.documentElement.setAttribute('data-theme', t)
  }

  function applyAccent(a: string) {
    setAccent(a)
    try { localStorage.setItem(KEY_ACCENT, a) } catch { /* ignore */ }
    document.documentElement.style.setProperty('--accent', a)
  }

  function applyDensity(d: 'compact' | 'normal' | 'spacious') {
    setDensity(d)
    try { localStorage.setItem(KEY_DENSITY, d) } catch { /* ignore */ }
    document.documentElement.style.setProperty('--row-pad', DENSITY_MAP[d])
  }

  function applyFs(f: string) {
    setFs(f)
    try { localStorage.setItem(KEY_FS, f) } catch { /* ignore */ }
    document.documentElement.style.setProperty('--fs', f + 'px')
  }

  function applyTierComms(tc: 'banner' | 'badge' | 'subtle') {
    setTierComms(tc)
    try { localStorage.setItem(KEY_TIER_COMMS, tc) } catch { /* ignore */ }
  }

  async function switchRole(role: Role) {
    setDemoRole(role)
    setRoleSwitching(true)
    setRoleMsg('')
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    try {
      const res = await fetch(`${apiUrl}/auth/dev-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: undefined, role }),
      })
      if (res.ok) {
        setRoleMsg('✓ Switched — entitlements updated')
        router.refresh()
      } else {
        // dev-login requires email — try to get current email first
        const meRes = await fetch('/api/me')
        if (meRes.ok) {
          const me = await meRes.json() as { email?: string }
          const res2 = await fetch(`${apiUrl}/auth/dev-login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ email: me.email, role }),
          })
          if (res2.ok) {
            setRoleMsg('✓ Switched — entitlements updated')
            router.refresh()
          } else {
            setRoleMsg('Could not switch role')
          }
        } else {
          setRoleMsg('Could not read current session')
        }
      }
    } catch {
      setRoleMsg('Network error')
    } finally {
      setRoleSwitching(false)
    }
  }

  return (
    <div ref={panelRef} style={{ position: 'relative' }}>
      {/* Toggle button */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        title="Display settings"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
          borderRadius: 'var(--r-md)',
          border: '1px solid var(--line)',
          background: open ? 'var(--accent-weak)' : 'var(--surface)',
          color: open ? 'var(--accent)' : 'var(--ink-2)',
          fontSize: 12.5,
          fontWeight: 500,
          cursor: 'pointer',
          boxShadow: 'var(--shadow-1)',
          transition: 'background 0.15s, color 0.15s',
        }}
      >
        <Ic.sliders size={15} strokeWidth={1.8} />
        Display
      </button>

      {/* Panel */}
      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 8px)',
          right: 0,
          width: 300,
          background: 'var(--surface)',
          border: '1px solid var(--line)',
          borderRadius: 'var(--r-lg)',
          boxShadow: 'var(--shadow-3)',
          padding: '16px 16px 14px',
          zIndex: 100,
          animation: 'popIn .14s ease',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <span style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--ink)' }}>Appearance &amp; Demo</span>
            <button
              onClick={() => setOpen(false)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-3)', padding: 2 }}
            >
              <Ic.x size={16} />
            </button>
          </div>

          {/* ── Dark mode ── */}
          <Section label="Color scheme">
            <div style={{ display: 'flex', gap: 6 }}>
              {(['light', 'dark'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => applyTheme(t)}
                  style={{
                    flex: 1,
                    padding: '7px 0',
                    borderRadius: 'var(--r-sm)',
                    border: `1.5px solid ${theme === t ? 'var(--accent)' : 'var(--line)'}`,
                    background: theme === t ? 'var(--accent-weak)' : 'transparent',
                    color: theme === t ? 'var(--accent)' : 'var(--ink-2)',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  {t === 'light' ? <Ic.Sun size={13} /> : <Ic.Moon size={13} />}
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </Section>

          {/* ── Accent ── */}
          <Section label="Accent colour">
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
              {ACCENT_PRESETS.map(p => (
                <button
                  key={p.value}
                  onClick={() => applyAccent(p.value)}
                  title={p.label}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: p.value,
                    border: `2px solid ${accent === p.value ? 'var(--ink)' : 'transparent'}`,
                    cursor: 'pointer',
                    boxShadow: '0 1px 4px rgba(0,0,0,.15)',
                    outline: 'none',
                  }}
                />
              ))}
              <input
                type="color"
                value={accent}
                onChange={e => applyAccent(e.target.value)}
                title="Custom colour"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  border: '1.5px solid var(--line)',
                  padding: 0,
                  cursor: 'pointer',
                  background: 'var(--surface-2)',
                }}
              />
            </div>
          </Section>

          {/* ── Density ── */}
          <Section label="Density">
            <div style={{ display: 'flex', gap: 6 }}>
              {(['compact', 'normal', 'spacious'] as const).map(d => (
                <button
                  key={d}
                  onClick={() => applyDensity(d)}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 'var(--r-sm)',
                    border: `1.5px solid ${density === d ? 'var(--accent)' : 'var(--line)'}`,
                    background: density === d ? 'var(--accent-weak)' : 'transparent',
                    color: density === d ? 'var(--accent)' : 'var(--ink-2)',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          </Section>

          {/* ── Font size ── */}
          <Section label={`Font size (${fs}px)`}>
            <input
              type="range"
              min={13}
              max={17}
              step={1}
              value={fs}
              onChange={e => applyFs(e.target.value)}
              style={{ width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' }}
            />
          </Section>

          {/* ── Tier comms ── */}
          <Section label="Tier classification display">
            <div style={{ display: 'flex', gap: 6 }}>
              {(['banner', 'badge', 'subtle'] as const).map(tc => (
                <button
                  key={tc}
                  onClick={() => applyTierComms(tc)}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    borderRadius: 'var(--r-sm)',
                    border: `1.5px solid ${tierComms === tc ? 'var(--accent)' : 'var(--line)'}`,
                    background: tierComms === tc ? 'var(--accent-weak)' : 'transparent',
                    color: tierComms === tc ? 'var(--accent)' : 'var(--ink-2)',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textTransform: 'capitalize',
                  }}
                >
                  {tc}
                </button>
              ))}
            </div>
          </Section>

          {/* ── Demo role switch ── */}
          <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 12 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-4)', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 8 }}>
              Demo role
            </div>
            <select
              value={demoRole}
              onChange={e => switchRole(e.target.value as Role)}
              disabled={roleSwitching}
              style={{
                width: '100%',
                padding: '8px 10px',
                borderRadius: 'var(--r-md)',
                border: '1px solid var(--line-2)',
                background: 'var(--surface-sunk)',
                color: 'var(--ink)',
                fontSize: 13,
                cursor: roleSwitching ? 'not-allowed' : 'pointer',
                outline: 'none',
                opacity: roleSwitching ? 0.6 : 1,
              }}
            >
              {(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'ADMIN'] as Role[]).map(r => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </select>
            {roleMsg && (
              <div style={{
                marginTop: 7,
                fontSize: 11.5,
                color: roleMsg.startsWith('✓') ? 'var(--t1)' : '#e53e3e',
                fontWeight: 500,
              }}>
                {roleMsg}
              </div>
            )}
            <p style={{ margin: '7px 0 0', fontSize: 11, color: 'var(--ink-4)', lineHeight: 1.45 }}>
              Changes re-authenticate via dev-login so real backend entitlements (model access, quotas, admin) update immediately.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Helper ──
function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{
        fontSize: 11,
        fontWeight: 600,
        color: 'var(--ink-4)',
        textTransform: 'uppercase',
        letterSpacing: '.04em',
        marginBottom: 7,
      }}>
        {label}
      </div>
      {children}
    </div>
  )
}
