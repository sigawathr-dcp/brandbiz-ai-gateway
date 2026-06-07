interface ProviderMarkProps {
  provider: string
  size?: 'sm' | 'md'
  className?: string
}

const PROVIDERS: Record<string, { label: string; bg: string; color: string }> = {
  anthropic:  { label: 'Anthropic',  bg: '#c2410c', color: '#fff' },
  openai:     { label: 'OpenAI',     bg: '#059669', color: '#fff' },
  google:     { label: 'Google',     bg: '#1a73e8', color: '#fff' },
  perplexity: { label: 'Perplexity', bg: '#6d28d9', color: '#fff' },
  local:      { label: 'Local',      bg: 'var(--surface-2)', color: 'var(--muted)' },
}

export default function ProviderMark({ provider, size = 'md', className }: ProviderMarkProps) {
  const key = provider.toLowerCase()
  const info = PROVIDERS[key] ?? { label: provider, bg: 'var(--surface-2)', color: 'var(--muted)' }
  const sm = size === 'sm'

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: sm ? 9 : 10,
        fontWeight: 700,
        fontFamily: 'var(--font-mono)',
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        background: info.bg,
        color: info.color,
        borderRadius: 3,
        padding: sm ? '1px 4px' : '2px 6px',
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      {info.label}
    </span>
  )
}
