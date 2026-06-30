'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import TierBadge from './TierBadge'
import ModelPicker from './ModelPicker'
import { Ic } from './ui/Icon'
import UiTierBadge from './ui/TierBadge'
import { detectTier } from '@/lib/classifier'
import { TIERS } from '@/lib/domain'
import type { TierKey } from '@/lib/domain'

// ---------------------------------------------------------------------------
// Markdown renderer — no external deps.
// ---------------------------------------------------------------------------

function parseInline(text: string): React.ReactNode[] {
  const result: React.ReactNode[] = []
  const regex = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g
  let last = 0, m: RegExpExecArray | null, idx = 0
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) result.push(text.slice(last, m.index))
    const tok = m[0]
    if (tok.startsWith('**'))
      result.push(<strong key={idx++}>{tok.slice(2, -2)}</strong>)
    else if (tok.startsWith('`'))
      result.push(
        <code key={idx++} style={{
          background: 'var(--surface-2)',
          color: 'var(--ink)',
          padding: '1px 5px',
          borderRadius: 4,
          fontFamily: 'var(--font-mono)',
          fontSize: '0.88em',
        }}>
          {tok.slice(1, -1)}
        </code>
      )
    else
      result.push(<em key={idx++}>{tok.slice(1, -1)}</em>)
    last = m.index + tok.length
  }
  if (last < text.length) result.push(text.slice(last))
  return result
}

type MdBlock =
  | { t: 'h'; level: 1 | 2 | 3; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }
  | { t: 'code'; lang: string; code: string }
  | { t: 'img'; alt: string; src: string }
  | { t: 'rule' }
  | { t: 'blank' }

function parseBlocks(src: string): MdBlock[] {
  const lines = src.split('\n')
  const blocks: MdBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim(); i++
      const code: string[] = []
      while (i < lines.length && !lines[i].startsWith('```')) { code.push(lines[i]); i++ }
      blocks.push({ t: 'code', lang, code: code.join('\n') }); i++; continue
    }
    const h3 = line.match(/^### (.+)/); if (h3) { blocks.push({ t: 'h', level: 3, text: h3[1] }); i++; continue }
    const h2 = line.match(/^## (.+)/);  if (h2) { blocks.push({ t: 'h', level: 2, text: h2[1] }); i++; continue }
    const h1 = line.match(/^# (.+)/);   if (h1) { blocks.push({ t: 'h', level: 1, text: h1[1] }); i++; continue }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) { blocks.push({ t: 'rule' }); i++; continue }
    if (/^[*-] /.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[*-] /.test(lines[i])) { items.push(lines[i].slice(2)); i++ }
      blocks.push({ t: 'ul', items }); continue
    }
    if (/^\d+\. /.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\. /.test(lines[i])) { items.push(lines[i].replace(/^\d+\. /, '')); i++ }
      blocks.push({ t: 'ol', items }); continue
    }
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/)
    if (imgMatch) { blocks.push({ t: 'img', alt: imgMatch[1], src: imgMatch[2] }); i++; continue }
    if (line.trim() === '') { blocks.push({ t: 'blank' }); i++; continue }
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !/^[*-] /.test(lines[i]) &&
      !/^\d+\. /.test(lines[i]) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim())
    ) { para.push(lines[i]); i++ }
    if (para.length) blocks.push({ t: 'p', text: para.join(' ') })
  }
  return blocks
}

function MarkdownContent({ text }: { text: string }) {
  const blocks = parseBlocks(text)
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h':
            return (
              <div key={i} style={{
                margin: '8px 0 4px',
                fontWeight: 600,
                color: 'var(--ink)',
                fontSize: b.level === 1 ? '1.12em' : b.level === 2 ? '1.04em' : '0.97em',
              }}>
                {parseInline(b.text)}
              </div>
            )
          case 'p':
            return <p key={i} style={{ margin: '4px 0' }}>{parseInline(b.text)}</p>
          case 'ul':
            return (
              <ul key={i} style={{ margin: '4px 0', paddingLeft: 20 }}>
                {b.items.map((it, j) => <li key={j}>{parseInline(it)}</li>)}
              </ul>
            )
          case 'ol':
            return (
              <ol key={i} style={{ margin: '4px 0', paddingLeft: 20 }}>
                {b.items.map((it, j) => <li key={j}>{parseInline(it)}</li>)}
              </ol>
            )
          case 'code':
            return (
              <pre key={i} style={{
                background: 'var(--surface-sunk)',
                border: '1px solid var(--line)',
                borderRadius: 'var(--r-md)',
                padding: '10px 14px',
                overflowX: 'auto',
                margin: '6px 0',
                fontSize: '0.85em',
                fontFamily: 'var(--font-mono)',
                color: 'var(--ink-2)',
                lineHeight: 1.6,
              }}>
                <code>{b.code}</code>
              </pre>
            )
          case 'img':
            return (
              <img
                key={i}
                src={b.src}
                alt={b.alt}
                style={{ maxWidth: '100%', borderRadius: 8, display: 'block', margin: '8px 0' }}
              />
            )
          case 'rule':
            return <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--line)', margin: '8px 0' }} />
          case 'blank':
            return <div key={i} style={{ height: 6 }} />
          default:
            return null
        }
      })}
    </>
  )
}

// ---------------------------------------------------------------------------
// ThinkingDots
// ---------------------------------------------------------------------------

function ThinkingDots() {
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      fontSize: 12,
      color: 'var(--ink-3)',
    }}>
      {[0, 1, 2].map(n => (
        <span
          key={n}
          style={{
            display: 'inline-block',
            width: 5,
            height: 5,
            borderRadius: '50%',
            background: 'var(--ink-3)',
            animation: 'blink 1.2s step-end infinite',
            animationDelay: `${n * 0.25}s`,
          }}
        />
      ))}
      <span style={{ marginLeft: 2, fontStyle: 'italic' }}>routing through the policy engine…</span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// PolicyHint — appears above composer when tier ≥ T2
// ---------------------------------------------------------------------------

function PolicyHint({ tier, mode }: { tier: TierKey; mode: 'banner' | 'badge' | 'subtle' }) {
  if (tier === 'T1') return null
  const t = TIERS[tier]
  if (mode === 'subtle') return null
  if (mode === 'badge') {
    return (
      <div style={{ padding: '0 0 8px' }}>
        <UiTierBadge tier={tier} mode="subtle" />
      </div>
    )
  }
  // banner (default)
  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: 9,
      padding: '10px 14px',
      marginBottom: 10,
      background: t.bg,
      borderRadius: 'var(--r-md)',
      fontSize: 12.5,
      color: 'var(--ink-2)',
      lineHeight: 1.4,
      border: `1px solid ${t.color}30`,
    }}>
      <Ic.info size={14} style={{ color: t.color, flexShrink: 0, marginTop: 1 }} />
      <span>
        <strong style={{ color: t.color }}>Classified as {tier}</strong>
        {' · '}{t.description}
      </span>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Welcome / empty-state
// ---------------------------------------------------------------------------

const SUGGESTIONS = [
  { icon: 'message' as const, label: 'Draft an email',         prompt: 'Write a professional email to ' },
  { icon: 'search' as const,  label: 'Summarise a document',   prompt: 'Summarise the following document:\n\n' },
  { icon: 'cpu' as const,     label: 'Generate code',          prompt: 'Write a function in Python that ' },
  { icon: 'dollar' as const,  label: 'Analyse an expense',     prompt: 'Analyse this expense report:\n\n' },
]

function Welcome({ firstName, onSelect }: { firstName: string; onSelect: (text: string) => void }) {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 24px',
      animation: 'fadeIn 0.3s ease',
    }}>
      {/* Shield tile */}
      <div style={{
        width: 52,
        height: 52,
        borderRadius: 'var(--r-lg)',
        background: 'var(--accent)',
        color: '#fff',
        display: 'grid',
        placeItems: 'center',
        marginBottom: 20,
        boxShadow: '0 4px 16px rgba(79,70,229,.28)',
      }}>
        <Ic.shield size={28} strokeWidth={2} />
      </div>

      {/* Thai greeting */}
      <h2 style={{ fontSize: 21, fontWeight: 700, color: 'var(--ink)', margin: '0 0 6px', letterSpacing: '-.01em' }}>
        สวัสดี{firstName ? `, ${firstName}` : ''} 👋
      </h2>
      <p style={{ fontSize: 13, color: 'var(--ink-3)', margin: '0 0 28px', textAlign: 'center', maxWidth: 340, lineHeight: 1.6 }}>
        Every message is classified, routed through the policy engine, and end-to-end encrypted before storage.
      </p>

      {/* 2×2 suggestion grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 10,
        width: '100%',
        maxWidth: 500,
      }}>
        {SUGGESTIONS.map(s => {
          const IconComp = Ic[s.icon]
          return (
            <button
              key={s.label}
              type="button"
              onClick={() => onSelect(s.prompt)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '13px 15px',
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: 'var(--r-md)',
                color: 'var(--ink-2)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                textAlign: 'left',
                boxShadow: 'var(--shadow-1)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = 'var(--accent)'
                e.currentTarget.style.background = 'var(--accent-weak)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--line)'
                e.currentTarget.style.background = 'var(--surface)'
              }}
            >
              {IconComp && <IconComp size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
              {s.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// SourcesPanel — collapsible RAG citations footer
// ---------------------------------------------------------------------------

function SourcesPanel({ sources }: { sources: { file_id: string; filename: string; chunk_index: number; score: number }[] }) {
  if (!sources.length) return null
  return (
    <details style={{ marginTop: 6 }}>
      <summary style={{
        fontSize: 11,
        color: 'var(--ink-muted, #888)',
        cursor: 'pointer',
        userSelect: 'none',
        listStyle: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
      }}>
        <span style={{ fontSize: 9, opacity: 0.7 }}>▶</span>
        {`Sources (${sources.length})`}
      </summary>
      <div style={{ marginTop: 4, paddingLeft: 4, borderLeft: '2px solid var(--border, #e0e0e0)' }}>
        {sources.map((s) => (
          <div key={`${s.file_id}:${s.chunk_index}`} style={{
            fontSize: 11,
            color: 'var(--ink-muted, #888)',
            padding: '2px 0',
            display: 'flex',
            gap: 6,
            alignItems: 'baseline',
          }}>
            <span style={{ fontWeight: 500, color: 'var(--ink, #333)' }}>{s.filename}</span>
            <span>{`· chunk #${s.chunk_index}`}</span>
            <span>{`· score ${s.score.toFixed(2)}`}</span>
          </div>
        ))}
      </div>
    </details>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface Source {
  file_id: string
  filename: string
  chunk_index: number
  score: number
}

interface Message {
  role: 'user' | 'assistant'
  content: string
  imageUrl?: string
  sources?: Source[]
  model?: string
  downgraded?: boolean
  reason?: string
  tier?: TierKey
  tokensIn?: number
  tokensOut?: number
}

interface ChatPaneProps {
  conversationId: string | null
  initialMessages: Message[]
  initialAgentId?: string | null
}

interface AgentChip {
  id: string
  name: string
  model: string
  avatar_color: string | null
}

export default function ChatPane({ conversationId, initialMessages, initialAgentId }: ChatPaneProps) {
  const [messages, setMessages]               = useState<Message[]>(initialMessages)
  const [streamingContent, setStreamingContent] = useState('')
  const [pendingModel, setPendingModel]       = useState<string | undefined>()
  const [pendingDowngraded, setPendingDowngraded] = useState(false)
  const [pendingReason, setPendingReason]     = useState<string | undefined>()
  const [pendingTier, setPendingTier]         = useState<TierKey | undefined>()
  const [input, setInput]                     = useState('')
  const [isStreaming, setIsStreaming]         = useState(false)
  const [currentConvId, setCurrentConvId]     = useState<string | null>(conversationId)
  const [selectedModel, setSelectedModel]     = useState('auto')
  const [firstName, setFirstName]             = useState('')
  const [tierComms, setTierComms]             = useState<'banner' | 'badge' | 'subtle'>('banner')
  const [agentChip, setAgentChip]             = useState<AgentChip | null>(null)
  const router = useRouter()
  const bottomRef   = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  // Persist agent_id across turns in the same conversation
  const agentIdRef = useRef<string | null>(initialAgentId ?? null)

  // Load agent chip info if an agent is associated with this conversation
  useEffect(() => {
    const aid = agentIdRef.current
    if (!aid) return
    fetch(`/api/agent/${aid}`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then((data: { id: string; name: string; model: string; avatar_color: string | null } | null) => {
        if (!data) return
        setAgentChip({ id: data.id, name: data.name, model: data.model, avatar_color: data.avatar_color })
      })
      .catch(() => {})
  }, [])

  // Fetch user first name for welcome greeting
  useEffect(() => {
    fetch('/api/me')
      .then(r => r.ok ? r.json() : null)
      .then((d: { display_name?: string; email?: string } | null) => {
        if (!d) return
        const name = d.display_name ?? d.email ?? ''
        setFirstName(name.split(/[\s@]/)[0])
      })
      .catch(() => {})
  }, [])

  // Read tierComms preference from localStorage (set by TweaksPanel)
  useEffect(() => {
    try {
      const stored = localStorage.getItem('tweak-tier-comms') as 'banner' | 'badge' | 'subtle' | null
      if (stored) setTierComms(stored)
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  useEffect(() => {
    if (!isStreaming) textareaRef.current?.focus()
  }, [isStreaming])

  const autoResize = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 180) + 'px'
  }, [])

  // Live tier classification of composer input (display-only)
  const liveTier = input.trim().length > 2 ? detectTier(input) : null

  async function sendMessage() {
    const content = input.trim()
    if (!content || isStreaming) return

    setInput('')
    if (textareaRef.current) { textareaRef.current.style.height = 'auto' }
    setIsStreaming(true)
    setMessages(prev => [...prev, { role: 'user', content }])
    setStreamingContent('')
    setPendingModel(undefined)
    setPendingDowngraded(false)
    setPendingReason(undefined)
    setPendingTier(undefined)

    let turnModel: string | undefined
    let turnDowngraded = false
    let turnReason: string | undefined
    let turnTier: TierKey | undefined
    let turnTokensIn: number | undefined
    let turnTokensOut: number | undefined
    let turnImageUrl: string | undefined
    let turnSources: Source[] | undefined

    try {
      const chatBody: Record<string, unknown> = {
        conversation_id: currentConvId,
        content,
        model: agentIdRef.current ? 'auto' : selectedModel,
      }
      if (agentIdRef.current) chatBody.agent_id = agentIdRef.current

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chatBody),
      })

      if (!res.ok) {
        const text = await res.text()
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${text}` }])
        return
      }

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullResponse = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6)) as {
              type: string
              conversation_id?: string
              model?: string
              event?: string
              reason?: string
              delta?: string
              message?: string
              tokens_input?: number
              tokens_output?: number
              url?: string
              sources?: Source[]
            }

            if (event.type === 'start') {
              if (event.conversation_id && !currentConvId) {
                setCurrentConvId(event.conversation_id)
                window.history.replaceState({}, '', `/chat/${event.conversation_id}`)
              }
              if (event.model) {
                turnModel = event.model
                setPendingModel(event.model)
                turnTier = 'T1'
                setPendingTier('T1')
              }
            } else if (event.type === 'notice' && event.event === 'downgrade_to_local') {
              turnDowngraded = true
              setPendingDowngraded(true)
              if (event.reason) { turnReason = event.reason; setPendingReason(event.reason) }
              if (event.model)  { turnModel = event.model;   setPendingModel(event.model) }
              if (event.reason === 'tier_blocks_external') {
                turnTier = 'T3'
                setPendingTier('T3')
              } else {
                turnTier = undefined
                setPendingTier(undefined)
              }
            } else if (event.type === 'image' && event.url) {
              turnImageUrl = event.url
            } else if (event.type === 'sources' && event.sources?.length) {
              turnSources = event.sources
            } else if (event.type === 'content' && event.delta) {
              fullResponse += event.delta
              setStreamingContent(fullResponse)
            } else if (event.type === 'done') {
              if (event.tokens_input !== undefined) turnTokensIn = event.tokens_input
              if (event.tokens_output !== undefined) turnTokensOut = event.tokens_output
              setMessages(prev => [
                ...prev,
                {
                  role: 'assistant',
                  content: fullResponse,
                  imageUrl: turnImageUrl,
                  sources: turnSources,
                  model: turnModel,
                  downgraded: turnDowngraded || undefined,
                  reason: turnReason,
                  tier: turnTier,
                  tokensIn: turnTokensIn,
                  tokensOut: turnTokensOut,
                },
              ])
              setStreamingContent('')
              router.refresh()
            } else if (event.type === 'error') {
              setMessages(prev => [
                ...prev,
                { role: 'assistant', content: `Error: ${event.message ?? 'Unknown error'}` },
              ])
              setStreamingContent('')
            }
          } catch {
            // ignore malformed SSE
          }
        }
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Network error. Please try again.' }])
      setStreamingContent('')
    } finally {
      setIsStreaming(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const isEmpty = messages.length === 0 && !isStreaming

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      background: 'var(--bg)',
    }}>

      {/* Header bar */}
      <div style={{
        flexShrink: 0,
        height: 48,
        borderBottom: '1px solid var(--line)',
        background: 'var(--surface)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: 10,
      }}>
        {agentChip ? (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 600,
            color: 'var(--ink)',
          }}>
            {/* Agent avatar dot */}
            <span style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: agentChip.avatar_color ?? '#6C63FF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 700,
              fontSize: 10,
              flexShrink: 0,
            }}>
              {agentChip.name.trim().slice(0, 1).toUpperCase()}
            </span>
            {agentChip.name}
            <span style={{ fontWeight: 400, color: 'var(--ink-3)', fontSize: 12 }}>
              ({agentChip.model})
            </span>
            <button
              onClick={() => router.push('/agent')}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--ink-4)', display: 'flex' }}
            >
              <Ic.info size={13} strokeWidth={2} />
            </button>
          </span>
        ) : (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            fontSize: 12.5,
            fontWeight: 600,
            color: 'var(--t1)',
          }}>
            <Ic.shield size={15} strokeWidth={2.1} />
            Policy gateway active
            <span style={{ fontWeight: 400, color: 'var(--ink-3)', fontSize: 12 }}>
              · every message is classified before it routes
            </span>
          </span>
        )}
      </div>

      {/* Message list */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: isEmpty ? 0 : '24px 0',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {isEmpty
          ? <Welcome firstName={firstName} onSelect={t => { setInput(t); setTimeout(() => { textareaRef.current?.focus(); autoResize() }, 0) }} />
          : (
            <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
              {messages.map((msg, i) => (
                msg.role === 'user'
                  ? (
                    /* User bubble — right-aligned, accent */
                    <div key={i} style={{ display: 'flex', justifyContent: 'flex-end', animation: 'fadeUp 0.2s ease' }}>
                      <div style={{
                        maxWidth: '72%',
                        padding: '11px 16px',
                        borderRadius: '16px 16px 4px 16px',
                        background: 'var(--accent)',
                        color: '#fff',
                        fontSize: 14,
                        lineHeight: 1.6,
                        wordBreak: 'break-word',
                        whiteSpace: 'pre-wrap',
                      }}>
                        {msg.content}
                      </div>
                    </div>
                  )
                  : (
                    /* Assistant — body text + meta footer */
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', animation: 'fadeUp 0.2s ease', maxWidth: '88%' }}>
                      <div style={{
                        fontSize: 14,
                        lineHeight: 1.7,
                        color: 'var(--ink)',
                        wordBreak: 'break-word',
                        paddingBottom: 2,
                      }}>
                        {msg.imageUrl
                          ? <img src={msg.imageUrl} alt="Generated image" style={{ maxWidth: '100%', borderRadius: 8, display: 'block' }} />
                          : <MarkdownContent text={msg.content} />
                        }
                      </div>
                      {msg.model && (
                        <TierBadge
                          model={msg.model}
                          downgraded={msg.downgraded}
                          reason={msg.reason}
                          tier={msg.tier}
                          tokensIn={msg.tokensIn}
                          tokensOut={msg.tokensOut}
                        />
                      )}
                      {msg.sources && msg.sources.length > 0 && (
                        <SourcesPanel sources={msg.sources} />
                      )}
                    </div>
                  )
              ))}

              {/* Streaming assistant message */}
              {(streamingContent || (isStreaming && !streamingContent)) && (
                <div style={{ display: 'flex', flexDirection: 'column', animation: 'fadeUp 0.15s ease', maxWidth: '88%' }}>
                  <div style={{
                    fontSize: 14,
                    lineHeight: 1.7,
                    color: 'var(--ink)',
                    wordBreak: 'break-word',
                    paddingBottom: 2,
                    minHeight: 28,
                  }}>
                    {streamingContent
                      ? (
                        <>
                          <MarkdownContent text={streamingContent} />
                          <span style={{
                            display: 'inline-block',
                            width: 2,
                            height: '1em',
                            background: 'var(--accent)',
                            verticalAlign: 'text-bottom',
                            animation: 'blink 0.8s step-end infinite',
                            marginLeft: 2,
                          }} />
                        </>
                      )
                      : <ThinkingDots />
                    }
                  </div>
                  {pendingModel && (
                    <TierBadge
                      model={pendingModel}
                      downgraded={pendingDowngraded || undefined}
                      reason={pendingReason}
                      tier={pendingTier}
                    />
                  )}
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )
        }
      </div>

      {/* Composer area */}
      <div style={{
        flexShrink: 0,
        padding: '10px 20px 16px',
        background: 'var(--bg)',
      }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>

          {/* Policy hint (above composer) */}
          {liveTier && liveTier.tier !== 'T1' && (
            <PolicyHint tier={liveTier.tier} mode={tierComms} />
          )}

          {/* Composer card */}
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--line)',
            borderRadius: 'var(--r-xl)',
            boxShadow: 'var(--shadow-2)',
          }}>
            {/* Textarea */}
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); autoResize() }}
              onKeyDown={handleKeyDown}
              placeholder="Type a message… (Enter to send, Shift+Enter for newline)"
              disabled={isStreaming}
              rows={1}
              style={{
                display: 'block',
                width: '100%',
                padding: '14px 16px 6px',
                background: 'transparent',
                border: 'none',
                color: 'var(--ink)',
                fontSize: 14,
                lineHeight: 1.6,
                resize: 'none',
                outline: 'none',
                minHeight: 46,
                maxHeight: 180,
                overflowY: 'auto',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
              }}
            />

            {/* Composer bottom bar */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 10px 10px',
            }}>
              {/* Live tier chip (left side) */}
              {liveTier && liveTier.tier !== 'T1' ? (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: TIERS[liveTier.tier].color,
                  background: TIERS[liveTier.tier].bg,
                  padding: '3px 10px',
                  borderRadius: 99,
                  transition: 'all 0.2s',
                  userSelect: 'none',
                }}>
                  <Ic.shield size={11} strokeWidth={2.2} />
                  classified as {liveTier.tier}
                </span>
              ) : (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11.5,
                  color: 'var(--ink-4)',
                  userSelect: 'none',
                }}>
                  <Ic.shield size={11} strokeWidth={1.8} />
                  T1 · General
                </span>
              )}

              <div style={{ flex: 1 }} />

              <ModelPicker value={selectedModel} onChange={setSelectedModel} />

              {/* Send button — 40×40 rounded */}
              <button
                type="button"
                onClick={sendMessage}
                disabled={isStreaming || !input.trim()}
                title="Send"
                style={{
                  width: 40,
                  height: 40,
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: 'var(--r-md)',
                  background: isStreaming || !input.trim() ? 'var(--surface-2)' : 'var(--accent)',
                  color: isStreaming || !input.trim() ? 'var(--ink-4)' : '#fff',
                  border: 'none',
                  cursor: isStreaming || !input.trim() ? 'default' : 'pointer',
                  transition: 'background 0.15s, color 0.15s',
                  boxShadow: isStreaming || !input.trim() ? 'none' : '0 2px 8px rgba(79,70,229,.35)',
                }}
              >
                {isStreaming
                  ? <Ic.RefreshCw size={17} style={{ animation: 'spin 1s linear infinite' }} />
                  : <Ic.send size={17} strokeWidth={2} />
                }
              </button>
            </div>
          </div>

          {/* Retention footnote */}
          <p style={{
            marginTop: 8,
            fontSize: 10.5,
            color: 'var(--ink-4)',
            textAlign: 'center',
            lineHeight: 1.5,
          }}>
            All messages are logged, AES-256 encrypted, and auto-deleted after 30 days.
            Tier 3/4 data stays on the local model. Decryption requires 4-eyes admin approval.
          </p>
        </div>
      </div>
    </div>
  )
}
