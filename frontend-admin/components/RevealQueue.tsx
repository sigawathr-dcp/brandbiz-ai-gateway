'use client'

import { useState } from 'react'
import type { RevealRequestSummary } from '@/lib/api'

const STATUS_COLOR: Record<string, string> = {
  pending: 'var(--warning)',
  approved: 'var(--success)',
  denied: 'var(--danger)',
  expired: 'var(--muted)',
  completed: 'var(--muted)',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999,
      background: `${STATUS_COLOR[status] ?? 'var(--muted)'}22`,
      color: STATUS_COLOR[status] ?? 'var(--muted)',
    }}>
      {status}
    </span>
  )
}

export default function RevealQueue({
  initialItems,
}: {
  initialItems: RevealRequestSummary[]
}) {
  const [items, setItems] = useState(initialItems)
  const [processing, setProcessing] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function act(id: string, action: 'approve' | 'deny') {
    setProcessing(id)
    setError(null)
    try {
      const res = await fetch(`/api/admin/reveals/${id}/${action}`, { method: 'POST' })
      if (!res.ok) {
        const txt = await res.text()
        setError(`${action} failed: ${txt}`)
        return
      }
      const updated: RevealRequestSummary = await res.json()
      setItems(prev => prev.map(r => (r.id === id ? updated : r)))
    } catch (e) {
      setError(String(e))
    } finally {
      setProcessing(null)
    }
  }

  if (items.length === 0) {
    return (
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: 32,
        textAlign: 'center',
        color: 'var(--muted)',
      }}>
        No reveal requests found.
      </div>
    )
  }

  return (
    <div>
      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.1)',
          border: '1px solid var(--danger)',
          borderRadius: 6,
          padding: '10px 14px',
          marginBottom: 12,
          color: 'var(--danger)',
          fontSize: 13,
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {items.map(r => (
          <div
            key={r.id}
            style={{
              background: 'var(--surface)',
              border: `1px solid ${r.status === 'pending' ? 'var(--warning)' : 'var(--border)'}`,
              borderRadius: 8,
              padding: '16px 20px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <StatusBadge status={r.status} />
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {new Date(r.created_at).toLocaleString()}
                  </span>
                </div>

                <div style={{ fontWeight: 500, marginBottom: 4, wordBreak: 'break-all' }}>
                  Reason: {r.reason}
                </div>

                <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', flexWrap: 'wrap', gap: '4px 16px' }}>
                  <span>Requester: <code>{r.requester_id.slice(0, 8)}…</code></span>
                  <span>Message: <code>{r.target_message_id.slice(0, 8)}…</code></span>
                  {r.approver_id && (
                    <span>Approver: <code>{r.approver_id.slice(0, 8)}…</code></span>
                  )}
                  {r.approved_at && (
                    <span>Approved: {new Date(r.approved_at).toLocaleString()}</span>
                  )}
                  {r.expires_at && r.status === 'approved' && (
                    <span style={{ color: 'var(--warning)' }}>
                      Expires: {new Date(r.expires_at).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              {r.status === 'pending' && (
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <button
                    className="primary"
                    disabled={processing === r.id}
                    onClick={() => act(r.id, 'approve')}
                    style={{ fontSize: 12, padding: '5px 12px' }}
                  >
                    {processing === r.id ? '…' : 'Approve'}
                  </button>
                  <button
                    className="danger"
                    disabled={processing === r.id}
                    onClick={() => act(r.id, 'deny')}
                    style={{ fontSize: 12, padding: '5px 12px' }}
                  >
                    Deny
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
