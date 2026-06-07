'use client'

import { useEffect, useRef, useState } from 'react'
import { Ic } from './ui/Icon'
import ProviderMark from './ui/ProviderMark'
import { MODEL_BY_CODE } from '@/lib/domain'

interface ModelOption {
  code: string
  display_name: string
  provider: string
  is_local: boolean
}

interface ModelPickerProps {
  value: string
  onChange: (code: string) => void
}

const BLURBS: Record<string, string> = {
  'auto':                   'Routes to local Qwen 2.5 14B — always on, no external calls',
  'qwen2.5-14b-local':      'Local 14B — full data privacy, T3/T4 safe',
  'claude-haiku-4-5':       'Fast, lightweight Claude for quick tasks',
  'claude-sonnet-4':        'Balanced Claude — strong reasoning & coding',
  'claude-opus-4':          'Most capable Claude — complex analysis',
  'gpt-4o-mini':            'Fast & cost-effective GPT-4o variant',
  'gpt-4o':                 'OpenAI flagship — multimodal capable',
  'gemini-2.5-flash':       'Google Gemini — fast multimodal',
  'gemini-2.5-flash-image': 'Google Gemini with vision capabilities',
  'perplexity-sonar':       'Real-time web search augmented answers',
}

export default function ModelPicker({ value, onChange }: ModelPickerProps) {
  const [models, setModels] = useState<ModelOption[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/models')
      .then(r => r.ok ? r.json() : [])
      .then((data: ModelOption[]) => {
        setModels(data)
        if (value !== 'auto' && !data.find(m => m.code === value)) onChange('auto')
      })
      .catch(() => setModels([]))
      .finally(() => setLoading(false))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  const options: ModelOption[] = [
    { code: 'auto', display_name: 'Auto (local)', provider: 'local', is_local: true },
    ...models.filter(m => !m.is_local),
  ]

  const sel = options.find(m => m.code === value) ?? options[0]
  const selInfo = MODEL_BY_CODE[value] ?? { label: sel?.display_name ?? value, provider: sel?.provider ?? 'local', isLocal: true }

  return (
    <div ref={ref} style={{ position: 'relative', flexShrink: 0 }}>
      <button
        type="button"
        onClick={() => !loading && setOpen(o => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 10px',
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          color: 'var(--text)',
          fontSize: 12,
          fontWeight: 500,
          cursor: loading ? 'default' : 'pointer',
          transition: 'border-color 0.15s, background 0.15s',
          whiteSpace: 'nowrap',
        }}
      >
        <ProviderMark provider={selInfo.provider} size="sm" />
        <span style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {selInfo.label}
        </span>
        <Ic.ChevronDown
          size={11}
          style={{
            color: 'var(--muted)',
            transition: 'transform 0.15s',
            transform: open ? 'rotate(180deg)' : 'none',
          }}
        />
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          bottom: 'calc(100% + 8px)',
          left: 0,
          width: 272,
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-lg)',
          overflow: 'hidden',
          zIndex: 200,
          animation: 'fadeUp 0.12s ease',
        }}>
          <div style={{
            padding: '7px 12px',
            borderBottom: '1px solid var(--border)',
          }}>
            <p style={{
              margin: 0,
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--muted)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}>
              Select model
            </p>
          </div>
          <div style={{ maxHeight: 320, overflowY: 'auto' }}>
            {options.map((m, idx) => {
              const info = MODEL_BY_CODE[m.code] ?? { label: m.display_name, provider: m.provider, isLocal: m.is_local }
              const isSelected = m.code === value
              const isLast = idx === options.length - 1
              return (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => { onChange(m.code); setOpen(false) }}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    width: '100%',
                    padding: '9px 12px',
                    background: isSelected ? 'var(--accent-subtle)' : 'transparent',
                    border: 'none',
                    borderBottom: isLast ? 'none' : '1px solid var(--border)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background 0.1s',
                  }}
                >
                  <div style={{ marginTop: 1, flexShrink: 0 }}>
                    <ProviderMark provider={info.provider} size="sm" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: isSelected ? 'var(--accent)' : 'var(--text)',
                    }}>
                      {info.label}
                    </div>
                    <div style={{
                      fontSize: 10,
                      color: 'var(--muted)',
                      marginTop: 1,
                      lineHeight: 1.45,
                    }}>
                      {BLURBS[m.code] ?? (m.is_local ? 'Local inference' : 'External API')}
                    </div>
                  </div>
                  {isSelected && (
                    <Ic.Check size={12} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 3 }} />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
