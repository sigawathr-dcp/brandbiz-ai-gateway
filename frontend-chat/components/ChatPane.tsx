'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import TierBadge from './TierBadge'
import ModelPicker from './ModelPicker'
import { Ic } from './ui/Icon'
import type { TierKey } from '@/lib/domain'

// ---------------------------------------------------------------------------
// Markdown renderer — no external deps. Covers headings, fenced code, lists,
// hr, bold, italic, inline code. Uses CSS tokens for light/dark compatibility.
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
          color: 'var(--text)',
          padding: '1px 5px',
          borderRadius: 'var(--radius-xs)',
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
                color: 'var(--text)',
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
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                padding: '10px 14px',
                overflowX: 'auto',
                margin: '6px 0',
                fontSize: '0.85em',
                fontFamily: 'var(--font-mono)',
                color: 'var(--text-2)',
                lineHeight: 1.6,
              }}>
                <code>{b.code}</code>
              </pre>
            )
          case 'rule':
            return <hr key={i} style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '8px 0' }} />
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
// Thinking / loading indicator
// ---------------------------------------------------------------------------

function ThinkingDots() {
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 4,
      fontSize: 12,
      color: 'var(--muted)',
      fontStyle: 'italic',
    }}>
      <span>routing through the policy engine</span>
      {[0, 1, 2].map(n => (
        <span
          key={n}
          style={{
            display: 'inline-block',
            width: 4,
            height: 4,
            borderRadius: 'var(--radius-full)',
            background: 'var(--muted)',
            animation: 'blink 1.2s step-end infinite',
            animationDelay: `${n * 0.2}s`,
          }}
        />
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Welcome / empty-state suggestion cards
// ---------------------------------------------------------------------------

const SUGGESTIONS = [
  { icon: <Ic.FileText size={16} />, label: 'Summarize a document',    prompt: 'Please summarize the following document for me:\n\n' },
  { icon: <Ic.Zap       size={16} />, label: 'Write code',             prompt: 'Write a function that ' },
  { icon: <Ic.TrendingUp size={16} />, label: 'Analyze data',          prompt: 'Analyze the following data and give me key insights:\n\n' },
  { icon: <Ic.MessageSquare size={16} />, label: 'Draft an email',     prompt: 'Draft a professional email that ' },
]

function Welcome({ onSelect }: { onSelect: (text: string) => void }) {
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
      <div style={{
        width: 52,
        height: 52,
        borderRadius: 'var(--radius)',
        background: 'var(--accent-subtle)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
      }}>
        <Ic.Cpu size={26} style={{ color: 'var(--accent)' }} />
      </div>
      <h2 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text)', margin: '0 0 6px' }}>
        AI Gateway
      </h2>
      <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 28px', textAlign: 'center', maxWidth: 320 }}>
        Your messages are classified, routed through the policy engine, and encrypted before storage.
      </p>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: 10,
        width: '100%',
        maxWidth: 480,
      }}>
        {SUGGESTIONS.map(s => (
          <button
            key={s.label}
            type="button"
            onClick={() => onSelect(s.prompt)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 14px',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              color: 'var(--text-2)',
              fontSize: 13,
              fontWeight: 500,
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'border-color 0.15s, background 0.15s',
            }}
          >
            <span style={{ color: 'var(--accent)', flexShrink: 0 }}>{s.icon}</span>
            {s.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface Message {
  role: 'user' | 'assistant'
  content: string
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
}

export default function ChatPane({ conversationId, initialMessages }: ChatPaneProps) {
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
  const router = useRouter()
  const bottomRef  = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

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

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation_id: currentConvId, content, model: selectedModel }),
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
            }

            if (event.type === 'start') {
              if (event.conversation_id && !currentConvId) {
                setCurrentConvId(event.conversation_id)
                window.history.replaceState({}, '', `/chat/${event.conversation_id}`)
              }
              if (event.model) {
                turnModel = event.model
                setPendingModel(event.model)
                // Default tier — external model allowed means T1/T2
                turnTier = 'T1'
                setPendingTier('T1')
              }
            } else if (event.type === 'notice' && event.event === 'downgrade_to_local') {
              turnDowngraded = true
              setPendingDowngraded(true)
              if (event.reason) { turnReason = event.reason; setPendingReason(event.reason) }
              if (event.model)  { turnModel = event.model;   setPendingModel(event.model) }
              // Infer tier from reason
              if (event.reason === 'tier_blocks_external') {
                turnTier = 'T3'
                setPendingTier('T3')
              } else {
                // Role-blocked — not a tier issue; clear tier badge
                turnTier = undefined
                setPendingTier(undefined)
              }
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

      {/* Message list */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: isEmpty ? 0 : '20px 0',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {isEmpty
          ? <Welcome onSelect={t => { setInput(t); setTimeout(() => { textareaRef.current?.focus(); autoResize() }, 0) }} />
          : (
            <div style={{ maxWidth: 760, width: '100%', margin: '0 auto', padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {messages.map((msg, i) => (
                msg.role === 'user'
                  ? (
                    <div key={i} style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <div style={{
                        maxWidth: '72%',
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-lg)',
                        background: 'var(--accent)',
                        color: '#fff',
                        fontSize: 14,
                        lineHeight: 1.6,
                        wordBreak: 'break-word',
                        whiteSpace: 'pre-wrap',
                        animation: 'fadeUp 0.2s ease',
                      }}>
                        {msg.content}
                      </div>
                    </div>
                  )
                  : (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', animation: 'fadeUp 0.2s ease' }}>
                      <div style={{
                        padding: '14px 16px',
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-lg)',
                        fontSize: 14,
                        lineHeight: 1.65,
                        color: 'var(--text)',
                        wordBreak: 'break-word',
                      }}>
                        <MarkdownContent text={msg.content} />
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
                    </div>
                  )
              ))}

              {/* Streaming assistant message */}
              {(streamingContent || (isStreaming && !streamingContent)) && (
                <div style={{ display: 'flex', flexDirection: 'column', animation: 'fadeUp 0.15s ease' }}>
                  <div style={{
                    padding: '14px 16px',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    fontSize: 14,
                    lineHeight: 1.65,
                    color: 'var(--text)',
                    wordBreak: 'break-word',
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

      {/* Composer */}
      <div style={{
        flexShrink: 0,
        padding: '12px 20px 16px',
        borderTop: '1px solid var(--border)',
        background: 'var(--surface)',
      }}>
        <div style={{
          maxWidth: 760,
          margin: '0 auto',
        }}>
          {/* Composer card */}
          <div style={{
            background: 'var(--bg)',
            border: '1px solid var(--border-2)',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
            transition: 'border-color 0.15s',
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
                padding: '13px 16px 4px',
                background: 'transparent',
                border: 'none',
                color: 'var(--text)',
                fontSize: 14,
                lineHeight: 1.6,
                resize: 'none',
                outline: 'none',
                minHeight: 44,
                maxHeight: 180,
                overflowY: 'auto',
                fontFamily: 'inherit',
              }}
            />

            {/* Composer bottom bar */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 10px 10px',
            }}>
              <ModelPicker value={selectedModel} onChange={setSelectedModel} />
              <div style={{ flex: 1 }} />
              <button
                type="button"
                onClick={sendMessage}
                disabled={isStreaming || !input.trim()}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 14px',
                  borderRadius: 'var(--radius)',
                  background: isStreaming || !input.trim() ? 'var(--border)' : 'var(--accent)',
                  color: isStreaming || !input.trim() ? 'var(--muted)' : '#fff',
                  border: 'none',
                  fontSize: 13,
                  fontWeight: 500,
                  transition: 'background 0.15s, color 0.15s',
                }}
              >
                {isStreaming
                  ? <><Ic.RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} /> Generating</>
                  : <><Ic.Send size={13} /> Send</>
                }
              </button>
            </div>
          </div>

          {/* Retention footnote */}
          <p style={{
            marginTop: 8,
            fontSize: 10,
            color: 'var(--muted)',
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
