import { useState, useRef, useEffect } from 'react'
import { Send } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Skeleton'
import { getInitials } from '@/lib/utils'
import type { ChatMessage, User } from '@/types'

interface ChatWidgetProps {
  messages: ChatMessage[]
  onSend: (msg: string) => void
  loading?: boolean
  user?: User
  placeholder?: string
}

export function ChatWidget({ messages, onSend, loading, user, placeholder }: ChatWidgetProps) {
  const [input, setInput] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = () => {
    const msg = input.trim()
    if (!msg || loading) return
    setInput('')
    onSend(msg)
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                style={{ background: msg.role === 'user' ? (user?.avatar_color ?? 'var(--primary)') : 'var(--primary)' }}
              >
                {msg.role === 'user' ? (user ? getInitials(user.name) : '?') : '🎓'}
              </div>

              {/* Bubble */}
              <div
                className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === 'user'
                    ? 'rounded-tr-sm'
                    : 'rounded-tl-sm'
                }`}
                style={
                  msg.role === 'user'
                    ? { background: 'var(--primary)', color: 'white' }
                    : { background: 'var(--bg-elevated)', color: 'var(--text-primary)' }
                }
              >
                {msg.role === 'model' ? (
                  <div className="prose-study text-sm">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
            </motion.div>
          ))}

          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3"
            >
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm"
                style={{ background: 'var(--primary)' }}>🎓</div>
              <div className="rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2"
                style={{ background: 'var(--bg-elevated)' }}>
                <Spinner size={14} style={{ color: 'var(--primary)' } as React.CSSProperties} />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Thinking…</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2 mt-4 pt-4" style={{ borderTop: '1px solid var(--border)' }}>
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder={placeholder ?? 'Ask a follow-up question…'}
          disabled={loading}
          className="flex-1"
        />
        <Button
          onClick={handleSend}
          disabled={!input.trim() || loading}
          loading={loading}
          icon={<Send size={16} />}
          size="md"
        />
      </div>
    </div>
  )
}
