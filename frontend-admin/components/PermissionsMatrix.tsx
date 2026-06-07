'use client'

import { useState } from 'react'
import type { RolePermissionMatrix, DeptPermissionMatrix, ModelInfo, Department } from '@/lib/api'
import ConfirmDialog from './ConfirmDialog'

const ROLES = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'ADMIN']

interface Props {
  roleMatrix: RolePermissionMatrix[]
  deptMatrix: DeptPermissionMatrix[]
  models: ModelInfo[]
  departments: Department[]
}

export default function PermissionsMatrix({ roleMatrix, deptMatrix, models, departments }: Props) {
  const [tab, setTab] = useState<'role' | 'dept'>('role')

  return (
    <div>
      {/* Tab switcher */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {(['role', 'dept'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              background: 'transparent',
              color: tab === t ? 'var(--text)' : 'var(--muted)',
              borderBottom: tab === t ? '2px solid var(--accent)' : '2px solid transparent',
              borderRadius: 0,
              padding: '8px 16px',
              fontWeight: tab === t ? 600 : 400,
            }}
          >
            {t === 'role' ? 'Role permissions' : 'Department add-ons'}
          </button>
        ))}
      </div>

      {tab === 'role' && (
        <RoleMatrix matrix={roleMatrix} models={models} />
      )}
      {tab === 'dept' && (
        <DeptMatrixView matrix={deptMatrix} models={models} departments={departments} />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Role × Model matrix
// ---------------------------------------------------------------------------

function RoleMatrix({ matrix, models }: { matrix: RolePermissionMatrix[]; models: ModelInfo[] }) {
  const externalModels = models.filter(m => !m.is_local && m.is_active)

  const initMap = () => {
    const m: Record<string, Set<string>> = {}
    ROLES.forEach(r => { m[r] = new Set() })
    matrix.forEach(row => { m[row.role] = new Set(row.model_codes) })
    return m
  }
  const [perms, setPerms] = useState<Record<string, Set<string>>>(initMap)
  const [pending, setPending] = useState<{ role: string; codes: string[] } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function toggle(role: string, code: string) {
    setPerms(prev => {
      const next = { ...prev, [role]: new Set(prev[role]) }
      if (next[role].has(code)) next[role].delete(code)
      else next[role].add(code)
      return next
    })
  }

  function saveRow(role: string) {
    setPending({ role, codes: [...perms[role]] })
  }

  async function doSave() {
    if (!pending) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/admin/permissions/role', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: pending.role, model_codes: pending.codes }),
      })
      if (!res.ok) throw new Error(await res.text())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
      setPending(null)
    }
  }

  if (externalModels.length === 0) {
    return (
      <p style={{ color: 'var(--muted)', padding: 32, textAlign: 'center' }}>
        No external models found. Add models in the Models catalog first.
      </p>
    )
  }

  return (
    <div>
      {error && (
        <div style={{ background: '#450a0a', color: '#fca5a5', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
          {error}
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th style={{ minWidth: 80 }}>Role</th>
              {externalModels.map(m => (
                <th key={m.code} style={{ minWidth: 100, fontSize: 11 }}>{m.display_name}</th>
              ))}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map(role => (
              <tr key={role}>
                <td><span className={`badge badge-${role.toLowerCase()}`}>{role}</span></td>
                {externalModels.map(m => (
                  <td key={m.code} style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={perms[role]?.has(m.code) ?? false}
                      onChange={() => toggle(role, m.code)}
                      style={{ width: 16, height: 16, cursor: 'pointer' }}
                    />
                  </td>
                ))}
                <td>
                  <button className="primary" onClick={() => saveRow(role)} style={{ fontSize: 12 }}>
                    Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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

// ---------------------------------------------------------------------------
// Department × Model matrix
// ---------------------------------------------------------------------------

function DeptMatrixView({
  matrix, models, departments,
}: {
  matrix: DeptPermissionMatrix[]
  models: ModelInfo[]
  departments: Department[]
}) {
  const externalModels = models.filter(m => !m.is_local && m.is_active)

  const initMap = () => {
    const m: Record<number, Set<string>> = {}
    departments.forEach(d => { m[d.id] = new Set() })
    matrix.forEach(row => { m[row.department_id] = new Set(row.model_codes) })
    return m
  }
  const [perms, setPerms] = useState<Record<number, Set<string>>>(initMap)
  const [pending, setPending] = useState<{ deptId: number; codes: string[] } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function toggle(deptId: number, code: string) {
    setPerms(prev => {
      const next = { ...prev, [deptId]: new Set(prev[deptId] ?? []) }
      if (next[deptId].has(code)) next[deptId].delete(code)
      else next[deptId].add(code)
      return next
    })
  }

  async function doSave() {
    if (!pending) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch('/api/admin/permissions/department', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ department_id: pending.deptId, model_codes: pending.codes }),
      })
      if (!res.ok) throw new Error(await res.text())
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setSaving(false)
      setPending(null)
    }
  }

  if (departments.length === 0) {
    return <p style={{ color: 'var(--muted)', padding: 32, textAlign: 'center' }}>No departments configured.</p>
  }
  if (externalModels.length === 0) {
    return <p style={{ color: 'var(--muted)', padding: 32, textAlign: 'center' }}>No external models.</p>
  }

  return (
    <div>
      {error && (
        <div style={{ background: '#450a0a', color: '#fca5a5', padding: '8px 12px', borderRadius: 6, marginBottom: 16, fontSize: 13 }}>
          {error}
        </div>
      )}
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th style={{ minWidth: 120 }}>Department</th>
              {externalModels.map(m => (
                <th key={m.code} style={{ minWidth: 100, fontSize: 11 }}>{m.display_name}</th>
              ))}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {departments.map(dept => (
              <tr key={dept.id}>
                <td style={{ fontWeight: 500 }}>{dept.name}</td>
                {externalModels.map(m => (
                  <td key={m.code} style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={perms[dept.id]?.has(m.code) ?? false}
                      onChange={() => toggle(dept.id, m.code)}
                      style={{ width: 16, height: 16, cursor: 'pointer' }}
                    />
                  </td>
                ))}
                <td>
                  <button
                    className="primary"
                    onClick={() => setPending({ deptId: dept.id, codes: [...(perms[dept.id] ?? [])] })}
                    style={{ fontSize: 12 }}
                  >
                    Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pending && (
        <ConfirmDialog
          title={`Update ${departments.find(d => d.id === pending.deptId)?.name} add-ons`}
          description={
            pending.codes.length === 0
              ? 'Remove all department model add-ons.'
              : `Grant department add-on access to:\n${pending.codes.join(', ')}`
          }
          onConfirm={doSave}
          onCancel={() => setPending(null)}
          confirmLabel={saving ? 'Saving…' : 'Apply'}
        />
      )}
    </div>
  )
}
