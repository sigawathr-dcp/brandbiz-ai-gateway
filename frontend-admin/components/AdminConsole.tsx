'use client'

import { useState } from 'react'
import type {
  RolePermissionMatrix,
  DeptPermissionMatrix,
  ModelInfo,
  Department,
  DashboardMetrics,
  ModelUsageItem,
} from '@/lib/api'
import { Ic } from '@/components/ui/Icon'
import ConfirmDialog from './ConfirmDialog'

const ROLES = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'ADMIN']
const ROLE_LABELS: Record<string, string> = {
  L1: 'Level 1', L2: 'Level 2', L3: 'Level 3', L4: 'Level 4',
  L5: 'Level 5', L6: 'Level 6', ADMIN: 'Admin',
}
const QUOTA_PLACEHOLDER: Record<string, number> = {
  L1: 50_000, L2: 100_000, L3: 200_000, L4: 300_000,
  L5: 500_000, L6: 750_000, ADMIN: 1_000_000,
}

interface Props {
  roleMatrix: RolePermissionMatrix[]
  deptMatrix: DeptPermissionMatrix[]
  models: ModelInfo[]
  departments: Department[]
  metrics: DashboardMetrics | null
  modelUsage: ModelUsageItem[]
}

export default function AdminConsole({
  roleMatrix, deptMatrix, models, departments, metrics, modelUsage,
}: Props) {
  const [tab, setTab] = useState<'access' | 'quotas'>('access')

  return (
    <div>
      {/* Tab bar */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
        {([
          { id: 'access', label: 'External model access', Icon: Ic.Globe },
          { id: 'quotas', label: 'Token quotas & cost caps', Icon: Ic.Sliders },
        ] as const).map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              background: 'transparent',
              padding: '11px 20px',
              fontSize: 13,
              fontWeight: tab === id ? 600 : 400,
              color: tab === id ? 'var(--text)' : 'var(--muted)',
              borderBottom: tab === id ? '2px solid var(--accent)' : '2px solid transparent',
              borderRadius: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              transition: 'color 0.1s',
            }}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      <div style={{ paddingTop: 28 }}>
        {tab === 'access' && (
          <AccessTab roleMatrix={roleMatrix} deptMatrix={deptMatrix} models={models} departments={departments} />
        )}
        {tab === 'quotas' && (
          <QuotasTab metrics={metrics} modelUsage={modelUsage} />
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab 1: External model access
// ─────────────────────────────────────────────────────────────────────────────

function AccessTab({
  roleMatrix, models,
}: {
  roleMatrix: RolePermissionMatrix[]
  deptMatrix: DeptPermissionMatrix[]
  models: ModelInfo[]
  departments: Department[]
}) {
  const externalModels = models.filter(m => !m.is_local && m.is_active)

  const initPerms = () => {
    const map: Record<string, Set<string>> = {}
    ROLES.forEach(r => { map[r] = new Set() })
    roleMatrix.forEach(row => { map[row.role] = new Set(row.model_codes) })
    return map
  }

  const [perms, setPerms] = useState<Record<string, Set<string>>>(initPerms)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<{ role: string; codes: string[] } | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  function toggle(role: string, code: string) {
    setPerms(prev => {
      const next = { ...prev, [role]: new Set(prev[role]) }
      if (next[role].has(code)) next[role].delete(code)
      else next[role].add(code)
      return next
    })
    setDirty(true)
  }

  function requestSave(role: string) {
    setPending({ role, codes: [...perms[role]] })
  }

  async function doSave() {
    if (!pending) return
    setSaving(true)
    setSaveError('')
    try {
      const res = await fetch('/api/admin/permissions/role', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: pending.role, model_codes: pending.codes }),
      })
      if (!res.ok) throw new Error(await res.text())
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
      setPending(null)
    }
  }

  const totalEnabled = ROLES.reduce((n, r) => n + (perms[r]?.size ?? 0), 0)

  return (
    <div>
      {/* Master status banner */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '14px 20px',
        marginBottom: 20,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 20, borderRadius: 10,
            background: totalEnabled > 0 ? 'var(--accent)' : 'var(--border)',
            position: 'relative', flexShrink: 0,
          }}>
            <div style={{
              position: 'absolute',
              top: 2, left: totalEnabled > 0 ? 18 : 2,
              width: 16, height: 16, borderRadius: '50%',
              background: '#fff',
              boxShadow: '0 1px 2px rgba(0,0,0,.2)',
              transition: 'left 0.2s',
            }} />
          </div>
          <div>
            <div style={{ fontWeight: 500, fontSize: 13 }}>External AI providers</div>
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>
              {totalEnabled > 0
                ? `${totalEnabled} role-model access grant${totalEnabled !== 1 ? 's' : ''} active`
                : 'No external model access granted — all traffic stays local'}
            </div>
          </div>
        </div>
        <div style={{
          fontSize: 11, color: 'var(--info)', background: 'var(--info-bg)',
          border: '1px solid var(--info)', borderRadius: 4, padding: '3px 8px',
        }}>
          read-only — no master-switch endpoint
        </div>
      </div>

      {/* T3/T4 always-local note */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        background: 'var(--warning-bg)',
        border: '1px solid var(--warning)',
        borderRadius: 8,
        padding: '12px 16px',
        marginBottom: 24,
        fontSize: 12,
        color: 'var(--text-2)',
      }}>
        <Ic.Lock size={14} style={{ color: 'var(--warning)', marginTop: 1, flexShrink: 0 }} />
        <span>
          <strong style={{ color: 'var(--warning)' }}>Tier 3 &amp; Tier 4</strong> messages are
          always processed locally — the policy engine enforces this before routing, regardless of
          permissions set here.
        </span>
      </div>

      {/* Error */}
      {saveError && (
        <div style={{
          background: 'var(--danger-bg)', border: '1px solid var(--danger)',
          color: 'var(--danger)', borderRadius: 6, padding: '8px 12px',
          fontSize: 13, marginBottom: 16,
        }}>
          {saveError}
        </div>
      )}

      {/* Matrix */}
      {externalModels.length === 0 ? (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: 40, textAlign: 'center', color: 'var(--muted)', fontSize: 13,
        }}>
          No external models found. Add models in the Models catalog first.
        </div>
      ) : (
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          overflow: 'hidden',
        }}>
          <div style={{
            padding: '12px 20px',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>Role × Model access matrix</div>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>
                Check a cell to allow that role to route to the external model. Save per row.
              </div>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 110 }}>Role</th>
                  {externalModels.map(m => (
                    <th key={m.code} style={{ minWidth: 110, textAlign: 'center' }}>
                      <div style={{ fontWeight: 500 }}>{m.display_name}</div>
                      <div style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 10 }}>{m.provider}</div>
                    </th>
                  ))}
                  <th style={{ width: 80 }}></th>
                </tr>
              </thead>
              <tbody>
                {ROLES.map(role => (
                  <tr key={role}>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: 12 }}>{role}</div>
                      <div style={{ color: 'var(--muted)', fontSize: 11 }}>{ROLE_LABELS[role]}</div>
                    </td>
                    {externalModels.map(m => (
                      <td key={m.code} style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={perms[role]?.has(m.code) ?? false}
                          onChange={() => toggle(role, m.code)}
                          style={{ width: 15, height: 15, cursor: 'pointer', accentColor: 'var(--accent)' }}
                        />
                      </td>
                    ))}
                    <td>
                      <button
                        className="primary"
                        onClick={() => requestSave(role)}
                        style={{ fontSize: 12, padding: '4px 12px' }}
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {dirty && (
            <div style={{
              padding: '10px 20px',
              borderTop: '1px solid var(--border)',
              background: 'var(--accent-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12,
              color: 'var(--accent)',
            }}>
              <Ic.AlertCircle size={13} />
              Unsaved changes — click Save on any modified row to persist.
            </div>
          )}
        </div>
      )}

      {pending && (
        <ConfirmDialog
          title={`Update ${pending.role} permissions`}
          description={
            pending.codes.length === 0
              ? `Remove all external model access for ${pending.role}.`
              : `Grant ${pending.role} access to:\n${pending.codes.join(', ')}`
          }
          onConfirm={doSave}
          onCancel={() => setPending(null)}
          confirmLabel={saving ? 'Saving…' : 'Apply'}
        />
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Tab 2: Token quotas & cost caps (display-only)
// ─────────────────────────────────────────────────────────────────────────────

function QuotasTab({
  metrics,
  modelUsage,
}: {
  metrics: DashboardMetrics | null
  modelUsage: ModelUsageItem[]
}) {
  const maxCost = Math.max(...modelUsage.map(i => i.cost_usd), 0.0001)

  return (
    <div>
      {/* Gap notice */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        background: 'var(--info-bg)',
        border: '1px solid var(--info)',
        borderRadius: 8,
        padding: '12px 16px',
        marginBottom: 24,
        fontSize: 12,
        color: 'var(--text-2)',
      }}>
        <Ic.Info size={14} style={{ color: 'var(--info)', marginTop: 1, flexShrink: 0 }} />
        <span>
          <strong style={{ color: 'var(--info)' }}>Read-only view.</strong>{' '}
          Editing budget limits requires a{' '}
          <code style={{ fontFamily: 'var(--font-mono)' }}>/admin/quotas</code>{' '}
          GET/PUT endpoint (not yet implemented — deferred to a future backend task).
          Per-role budget sliders below are placeholder values only.
        </span>
      </div>

      {/* Summary cards */}
      {metrics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
          {[
            { label: 'Active users', value: metrics.active_users.toLocaleString(), icon: Ic.Users, accent: false },
            { label: 'Messages (month)', value: metrics.total_messages_month.toLocaleString(), icon: Ic.MessageSquare, accent: false },
            { label: 'External cost', value: `$${metrics.external_cost_month_usd.toFixed(2)}`, icon: Ic.TrendingUp, accent: metrics.external_cost_month_usd > 0 },
            { label: 'PII blocks', value: metrics.pii_blocks_month.toLocaleString(), icon: Ic.Shield, accent: metrics.pii_blocks_month > 0 },
            { label: 'Pending reveals', value: metrics.pending_reveals.toLocaleString(), icon: Ic.Eye, accent: metrics.pending_reveals > 0 },
          ].map(({ label, value, icon: Icon, accent }) => (
            <div key={label} style={{
              background: 'var(--surface)',
              border: `1px solid ${accent ? 'var(--warning)' : 'var(--border)'}`,
              borderRadius: 8,
              padding: '16px 18px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' }}>
                  {label}
                </span>
                <Icon size={14} style={{ color: accent ? 'var(--warning)' : 'var(--muted)', flexShrink: 0 }} />
              </div>
              <div style={{ fontSize: 26, fontWeight: 700, marginTop: 8, color: accent ? 'var(--warning)' : 'var(--text)' }}>
                {value}
              </div>
            </div>
          ))}
        </div>
      )}

      {!metrics && (
        <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 28 }}>
          Could not load metrics — is the backend reachable?
        </div>
      )}

      {/* Model usage */}
      {modelUsage.length > 0 && (
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: '20px 24px', marginBottom: 28,
        }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 16 }}>
            External model usage — this month
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {modelUsage.map(item => (
              <div key={item.model_code}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                  <span style={{ fontWeight: 500 }}>{item.model_code}</span>
                  <span style={{ color: 'var(--muted)' }}>
                    {item.message_count.toLocaleString()} msgs
                    &nbsp;·&nbsp;
                    {(item.tokens_input + item.tokens_output).toLocaleString()} tokens
                    &nbsp;·&nbsp;
                    <span style={{ color: item.cost_usd > 0 ? 'var(--warning)' : 'var(--muted)' }}>
                      ${item.cost_usd.toFixed(4)}
                    </span>
                  </span>
                </div>
                <div style={{ background: 'var(--border)', borderRadius: 4, height: 6 }}>
                  <div style={{
                    background: 'var(--accent)',
                    height: 6,
                    borderRadius: 4,
                    width: `${Math.max((item.cost_usd / maxCost) * 100, item.cost_usd > 0 ? 2 : 0)}%`,
                    transition: 'width 0.3s',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Per-role budget rows */}
      <div style={{
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: 8, overflow: 'hidden',
      }}>
        <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>Per-role monthly token budget</div>
          <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>
            Placeholder values — sliders are read-only until the quota-config endpoint is available.
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th style={{ width: 100 }}>Role</th>
              <th>Monthly token budget</th>
              <th style={{ width: 120, textAlign: 'right' }}>Limit</th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map(role => {
              const budget = QUOTA_PLACEHOLDER[role] ?? 100_000
              return (
                <tr key={role}>
                  <td>
                    <div style={{ fontWeight: 500, fontSize: 12 }}>{role}</div>
                    <div style={{ color: 'var(--muted)', fontSize: 11 }}>{ROLE_LABELS[role]}</div>
                  </td>
                  <td style={{ paddingRight: 24 }}>
                    <input
                      type="range"
                      min={0}
                      max={1_000_000}
                      value={budget}
                      disabled
                      readOnly
                      style={{ width: '100%', accentColor: 'var(--accent)', opacity: 0.5, cursor: 'not-allowed' }}
                    />
                  </td>
                  <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontSize: 12 }}>
                    {(budget / 1000).toFixed(0)}k tokens
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
