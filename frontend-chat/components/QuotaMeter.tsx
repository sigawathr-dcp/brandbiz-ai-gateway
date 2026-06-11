'use client'

import { useEffect, useState } from 'react'

interface QuotaStatus {
  tokens_used: number
  tokens_limit: number
  cost_used_usd: string
  period_start: string
}

interface QuotaMeterProps {
  /** Increment to force a refresh (pass from ChatPane after each turn). */
  refreshKey?: number
  /** Auto-poll interval in ms. 0 = no polling. */
  pollInterval?: number
}

function fmt(n: number) {
  return n >= 1_000_000
    ? (n / 1_000_000).toFixed(2) + 'M'
    : Math.round(n / 1000) + 'k'
}

export default function QuotaMeter({ refreshKey = 0, pollInterval = 0 }: QuotaMeterProps) {
  const [quota, setQuota] = useState<QuotaStatus | null>(null)

  function load() {
    fetch('/api/quota')
      .then(r => r.ok ? r.json() : null)
      .then((d: QuotaStatus | null) => setQuota(d))
      .catch(() => {})
  }

  useEffect(() => { load() }, [refreshKey])

  useEffect(() => {
    if (!pollInterval) return
    const id = setInterval(load, pollInterval)
    return () => clearInterval(id)
  }, [pollInterval])

  if (!quota || quota.tokens_limit === 0) return null

  const pct = Math.min(100, (quota.tokens_used / quota.tokens_limit) * 100)
  const warn = pct > 80
  const barColor = pct >= 90 ? 'var(--t4)' : pct >= 70 ? 'var(--t3)' : 'var(--accent)'

  return (
    <div style={{
      padding: '12px 14px',
      border: '1px solid var(--line)',
      borderRadius: 'var(--r-md)',
      background: 'var(--surface)',
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 8,
      }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-2)' }}>External token budget</span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11.5,
          color: warn ? 'var(--t3)' : 'var(--ink-3)',
        }}>
          {fmt(quota.tokens_used)}<span style={{ color: 'var(--ink-4)' }}> / {fmt(quota.tokens_limit)}</span>
        </span>
      </div>
      <div style={{
        height: 6,
        borderRadius: 99,
        background: 'var(--surface-sunk)',
        overflow: 'hidden',
      }}>
        <div style={{
          width: pct + '%',
          height: '100%',
          borderRadius: 99,
          background: barColor,
          transition: 'width .5s cubic-bezier(.2,.8,.2,1)',
        }} />
      </div>
      <div style={{ fontSize: 11, color: 'var(--ink-4)', marginTop: 7 }}>
        Resets 1 Jul · local model is free
      </div>
    </div>
  )
}
