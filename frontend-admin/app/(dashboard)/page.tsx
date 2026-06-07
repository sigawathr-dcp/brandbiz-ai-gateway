import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { fetchMetrics, fetchModelUsage, fetchTopUsers, fetchReveals } from '@/lib/api'
import MetricCards from '@/components/MetricCards'
import ModelUsageBars from '@/components/ModelUsageBars'
import TopUsersTable from '@/components/TopUsersTable'

export const metadata = { title: 'Dashboard — AI Gateway Admin' }

export default async function DashboardPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')?.value
  if (!token) redirect('/login')

  const [metrics, modelUsage, topUsers, pendingReveals] = await Promise.allSettled([
    fetchMetrics(token, true),
    fetchModelUsage(token),
    fetchTopUsers(token),
    fetchReveals(token, { status: 'pending', limit: '5' }),
  ])

  const m = metrics.status === 'fulfilled' ? metrics.value : null
  const mu = modelUsage.status === 'fulfilled' ? modelUsage.value : []
  const tu = topUsers.status === 'fulfilled' ? topUsers.value : []
  const pr = pendingReveals.status === 'fulfilled' ? pendingReveals.value : []

  return (
    <div style={{ padding: 32, maxWidth: 1280, margin: '0 auto' }}>
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Dashboard</h1>
        <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
          Live metrics from the database.
          {m && (
            <span> Period: <strong>{m.period_start}</strong> &rarr; today</span>
          )}
        </p>
      </div>

      {/* Metric cards */}
      {m ? (
        <MetricCards m={m} />
      ) : (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: '16px 20px', color: 'var(--muted)', fontSize: 13,
          marginBottom: 16,
        }}>
          Could not load metrics — is the backend reachable?
        </div>
      )}

      {/* Pending reveals callout */}
      {pr.length > 0 && (
        <div style={{
          marginTop: 20,
          background: 'var(--warning-bg)',
          border: '1px solid var(--warning)',
          borderRadius: 8,
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          animation: 'fadeUp 0.3s ease',
        }}>
          <div>
            <span style={{ color: 'var(--warning)', fontWeight: 600, fontSize: 13 }}>
              {pr.length} pending reveal request{pr.length !== 1 ? 's' : ''}
            </span>
            <span style={{ color: 'var(--muted)', fontSize: 12, marginLeft: 8 }}>
              {pr.map(r => r.reason.slice(0, 40)).join(' / ')}
            </span>
          </div>
          <Link
            href="/reveal"
            style={{
              background: 'var(--warning)',
              color: '#000',
              padding: '6px 16px',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              textDecoration: 'none',
            }}
          >
            Review &rarr;
          </Link>
        </div>
      )}

      {/* Model usage + top users */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 24 }}>
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: 20,
        }}>
          <h2 style={{ fontSize: 13, fontWeight: 600, marginBottom: 16, color: 'var(--text)' }}>
            Model Usage — This Month
          </h2>
          <ModelUsageBars items={mu} />
        </div>

        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: 20,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
            <h2 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Top Users by Cost</h2>
            <Link href="/audit" style={{ fontSize: 12, color: 'var(--muted)', textDecoration: 'none' }}>
              Full audit &rarr;
            </Link>
          </div>
          <TopUsersTable users={tu} />
        </div>
      </div>
    </div>
  )
}
