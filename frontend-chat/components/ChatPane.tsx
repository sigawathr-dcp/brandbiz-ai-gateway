'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface ChatPaneProps {
  conversationId: string | null
  initialMessages: Message[]
}

export default function ChatPane({ conversationId, initialMessages }: ChatPaneProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [streamingContent, setStreamingContent] = useState('')
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [currentConvId, setCurrentConvId] = useState<string | null>(conversationId)
  const router = useRouter()
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  useEffect(() => {
    if (!isStreaming) inputRef.current?.focus()
  }, [isStreaming])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    const content = input.trim()
    if (!content || isStreaming) return

    setInput('')
    setIsStreaming(true)
    setMessages(prev => [...prev, { role: 'user', content }])
    setStreamingContent('')

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversation_id: currentConvId, content }),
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
              delta?: string
              message?: string
            }

            if (event.type === 'start' && event.conversation_id && !currentConvId) {
              setCurrentConvId(event.conversation_id)
              window.history.replaceState({}, '', `/chat/${event.conversation_id}`)
            } else if (event.type === 'content' && event.delta) {
              fullResponse += event.delta
              setStreamingContent(fullResponse)
            } else if (event.type === 'done') {
              setMessages(prev => [...prev, { role: 'assistant', content: fullResponse }])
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
            // Skip malformed SSE lines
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Message list */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '24px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}>
        {messages.length === 0 && !isStreaming && (
          <div style={{ textAlign: 'center', color: '#555', marginTop: '80px' }}>
            <p style={{ fontSize: '18px', fontWeight: 500, marginBottom: '8px' }}>AI Gateway</p>
            <p>Start a conversation below</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            <div style={{
              padding: '10px 14px',
              borderRadius: '12px',
              maxWidth: '75%',
              background: msg.role === 'user' ? '#2563eb' : '#1e1e1e',
              color: '#e0e0e0',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              lineHeight: 1.6,
              border: msg.role === 'assistant' ? '1px solid #333' : 'none',
            }}>
              {msg.content}
            </div>
          </div>
        ))}

        {streamingContent && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              padding: '10px 14px',
              borderRadius: '12px',
              maxWidth: '75%',
              background: '#1e1e1e',
              color: '#e0e0e0',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              lineHeight: 1.6,
              border: '1px solid #333',
            }}>
              {streamingContent}
              <span style={{ opacity: 0.6, animation: 'blink 1s step-end infinite' }}>▌</span>
            </div>
          </div>
        )}

        {isStreaming && !streamingContent && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              padding: '10px 14px',
              borderRadius: '12px',
              background: '#1e1e1e',
              color: '#888',
              border: '1px solid #333',
            }}>
              <span style={{ animation: 'blink 1s step-end infinite' }}>●●●</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input form */}
      <form
        onSubmit={sendMessage}
        style={{
          padding: '12px 16px',
          borderTop: '1px solid #222',
          display: 'flex',
          gap: '8px',
          background: '#0d0d0d',
        }}
      >
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message…"
          disabled={isStreaming}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: '8px',
            border: '1px solid #333',
            background: '#1a1a1a',
            color: '#e0e0e0',
            fontSize: '14px',
            outline: 'none',
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              sendMessage(e as unknown as React.FormEvent)
            }
          }}
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            background: '#2563eb',
            color: '#fff',
            border: 'none',
            fontSize: '14px',
            fontWeight: 500,
            transition: 'opacity 0.15s',
          }}
        >
          {isStreaming ? '…' : 'Send'}
        </button>
      </form>
    </div>
  )
}
