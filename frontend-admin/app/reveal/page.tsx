import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { fetchReveals, type RevealRequestSummary } from '@/lib/api'
import RevealQueue from '@/components/RevealQueue'

export const metadata = { title: 'Reveal Queue — AI Gateway Admin' }

export default async function RevealPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value
  if (!token) redirect('/login')

  let allReveals: RevealRequestSummary[] = []
  try {
    allReveals = await fetchReveals(token, { limit: '100' })
  } catch {
    // Show empty state if backend unavailable
  }

  const pending = allReveals.filter(r => r.status === 'pending')
  const other = allReveals.filter(r => r.status !== 'pending')

  return (
    <div style={{ padding: 32, maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700 }}>Reveal Queue</h1>
            <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
              4-eyes reveal requests. Approver must be different from requester (enforced server-side).
              Approved reveals expire after 24 hours.
            </p>
          </div>
          {pending.length > 0 && (
            <div style={{
              background: 'var(--warning-bg)',
              border: '1px solid var(--warning)',
              borderRadius: 6,
              padding: '6px 12px',
              fontSize: 12,
              color: 'var(--warning)',
              fontWeight: 600,
            }}>
              {pending.length} pending
            </div>
          )}
        </div>
      </div>

      {pending.length > 0 && (
        <section style={{ marginBottom: 36 }}>
          <h2 style={{ fontSize: 13, fontWeight: 600, marginBottom: 14, color: 'var(--warning)' }}>
            Pending ({pending.length})
          </h2>
          <RevealQueue initialItems={pending} />
        </section>
      )}

      {other.length > 0 && (
        <section>
          <h2 style={{ fontSize: 13, fontWeight: 600, marginBottom: 14, color: 'var(--muted)' }}>
            Recent ({other.length})
          </h2>
          <RevealQueue initialItems={other} />
        </section>
      )}

      {allReveals.length === 0 && (
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: 48,
          textAlign: 'center',
          color: 'var(--muted)',
          fontSize: 13,
        }}>
          No reveal requests yet.
        </div>
      )}
    </div>
  )
}
