'use client'

import ProviderMark from './ui/ProviderMark'
import UiTierBadge from './ui/TierBadge'
import { modelInfo } from '@/lib/domain'
import type { TierKey } from '@/lib/domain'

interface TierBadgeProps {
  model?: string
  downgraded?: boolean
  reason?: string
  tier?: TierKey
  tokensIn?: number
  tokensOut?: number
}

const REASON_COPY: Record<string, string> = {
  tier_blocks_external: 'Message contains sensitive data — routed to local model to prevent data leaving company infrastructure.',
  tier_blocked:         'Message contains sensitive data — routed to local model.',
  role_not_allowed:     'Your role does not have access to the requested external model.',
}

export default function TierBadge({ model, downgraded, reason, tier, tokensIn, tokensOut }: TierBadgeProps) {
  if (!model) return null

  const info = modelInfo(model)
  const reasonCopy = reason ? (REASON_COPY[reason] ?? 'Routed to local model.') : null
  const showTokens = (tokensIn !== undefined && tokensIn > 0) || (tokensOut !== undefined && tokensOut > 0)

  return (
    <div style={{ marginTop: 6 }}>
      {/* Meta row: provider mark + model name + "kept local" pill + tier badge */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        flexWrap: 'wrap',
      }}>
        <ProviderMark provider={info.provider} size="sm" />
        <span style={{
          fontSize: 11,
          fontWeight: 500,
          color: 'var(--muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          {info.label}
        </span>
        {downgraded && (
          <span style={{
            fontSize: 10,
            fontWeight: 600,
            color: 'var(--warning)',
            background: 'var(--warning-bg)',
            border: '1px solid var(--t3-border)',
            borderRadius: 'var(--radius-sm)',
            padding: '1px 6px',
            whiteSpace: 'nowrap',
          }}>
            kept local
          </span>
        )}
        {tier && <UiTierBadge tier={tier} variant="sm" />}
      </div>

      {/* Downgrade explainer */}
      {downgraded && reasonCopy && (
        <div style={{
          marginTop: 5,
          fontSize: 11,
          color: 'var(--warning)',
          background: 'var(--warning-bg)',
          border: '1px solid var(--t3-border)',
          borderRadius: 'var(--radius-sm)',
          padding: '5px 10px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 6,
          maxWidth: 480,
        }}>
          <span style={{ flexShrink: 0 }}>⚠</span>
          <span>{reasonCopy}</span>
        </div>
      )}

      {/* Token / audit footer */}
      <div style={{
        marginTop: 4,
        fontSize: 10,
        color: 'var(--muted)',
        display: 'flex',
        gap: 8,
        alignItems: 'center',
      }}>
        <span>Logged · encrypted · 30-day retention</span>
        {showTokens && (
          <>
            <span style={{ opacity: 0.4 }}>·</span>
            <span>{tokensIn ?? 0} / {tokensOut ?? 0} tokens</span>
          </>
        )}
      </div>
    </div>
  )
}
