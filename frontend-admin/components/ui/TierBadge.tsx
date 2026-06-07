import type { TierKey } from '@/lib/domain'
import { TIERS } from '@/lib/domain'

interface TierBadgeProps {
  tier: TierKey
  variant?: 'badge' | 'subtle' | 'sm'
  className?: string
  style?: React.CSSProperties
}

const COLORS: Record<TierKey, { fg: string; bg: string; border: string }> = {
  T1: { fg: 'var(--t1)', bg: 'var(--t1-bg)', border: 'var(--t1-border)' },
  T2: { fg: 'var(--t2)', bg: 'var(--t2-bg)', border: 'var(--t2-border)' },
  T3: { fg: 'var(--t3)', bg: 'var(--t3-bg)', border: 'var(--t3-border)' },
  T4: { fg: 'var(--t4)', bg: 'var(--t4-bg)', border: 'var(--t4-border)' },
}

export default function TierBadge({ tier, variant = 'badge', className, style }: TierBadgeProps) {
  const { fg, bg, border } = COLORS[tier]
  const info = TIERS[tier]
  const sm = variant === 'sm'
  const subtle = variant === 'subtle' || sm

  return (
    <span
      className={className}
      title={info.description}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        fontSize: sm ? 10 : 11,
        fontWeight: 600,
        lineHeight: 1,
        letterSpacing: '0.04em',
        padding: sm ? '2px 5px' : '3px 8px',
        borderRadius: 'var(--radius-sm)',
        color: subtle ? fg : '#fff',
        background: subtle ? bg : fg,
        border: `1px solid ${border}`,
        whiteSpace: 'nowrap',
        fontFamily: 'var(--font-mono)',
        ...style,
      }}
    >
      {tier}
      {!sm && (
        <span style={{ fontFamily: 'var(--font-sans)', fontWeight: 400, letterSpacing: 0, opacity: 0.85 }}>
          {info.label}
        </span>
      )}
    </span>
  )
}
