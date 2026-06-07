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

  const pct = Math.min(100, Math.round((quota.tokens_used / quota.tokens_limit) * 100))
  const usedK = (quota.tokens_used / 1000).toFixed(1)
  const limitK = (quota.tokens_limit / 1000).toFixed(0)
  const cost = parseFloat(quota.cost_used_usd).toFixed(2)
  const barColor = pct >= 90 ? 'var(--danger)' : pct >= 70 ? 'var(--warning)' : 'var(--success)'

  return (
    <div style={{ minWidth: 100 }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 10,
        color: 'var(--muted)',
        marginBottom: 4,
      }}>
        <span>{usedK}k / {limitK}k tk</span>
        <span>${cost}</span>
      </div>
      <div style={{
        height: 3,
        background: 'var(--border)',
        borderRadius: 'var(--radius-full)',
        overflow: 'hidden',
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: barColor,
          borderRadius: 'var(--radius-full)',
          transition: 'width 0.3s ease',
        }} />
      </div>
    </div>
  )
}
