import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import toast from 'react-hot-toast'
import { Brain, MessageSquare, CheckCircle2, Circle, ChevronDown } from 'lucide-react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { LearningStylePicker, LEARNING_STYLES } from '../components/features/study/LearningStylePicker'
import { ChatWidget } from '../components/features/study/ChatWidget'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { StudySpinner } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/Alert'
import { Badge } from '../components/ui/Badge'
import { ProgressBar } from '../components/ui/Progress'
import { conceptsApi, documentsApi, usersApi } from '../lib/api'
import { useUserStore } from '../store/userStore'
import { useStudyStore } from '../store/studyStore'
import type { Concept, ChatMessage, LearningStyle } from '../types'

export default function StudyPage() {
  const { activeUser } = useUserStore()
  const { activeDocument, setActiveDocument } = useStudyStore()
  const queryClient = useQueryClient()

  const [activeConcept, setActiveConcept] = useState<Concept | null>(null)
  const [explanation, setExplanation] = useState('')
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [showChat, setShowChat] = useState(false)
  const [understoodIds, setUnderstoodIds] = useState<Set<number>>(new Set())
  const [styleOpen, setStyleOpen] = useState(false)

  const userId = activeUser?.id ?? 0
  // Local mutable style — mirrors store but can change within the session
  const [learningStyle, setLearningStyleLocal] = useState<LearningStyle>(
    activeUser?.learning_style ?? 'simple'
  )

  const { data: documents = [] } = useQuery({
    queryKey: ['documents', userId],
    queryFn: () => documentsApi.list(userId),
    enabled: userId > 0,
  })

  const { data: concepts = [], isLoading: conceptsLoading } = useQuery({
    queryKey: ['concepts', activeDocument?.id],
    queryFn: () => conceptsApi.list(activeDocument!.id, userId),
    enabled: !!activeDocument,
  })

  // Persist learning style change to DB + store
  const { updateLearningStyle } = useUserStore()
  const styleChangeMutation = useMutation({
    mutationFn: (style: LearningStyle) => usersApi.updateStyle(userId, style),
    onSuccess: (_, style) => {
      updateLearningStyle(style)
      toast.success("Switched! Let's learn your way 🎨", { duration: 2000 })
      // Re-generate explanation for the active concept in the new style
      if (activeConcept) {
        setExplanation('')
        setShowChat(false)
        setChatHistory([])
        explainMutation.mutate({ conceptId: activeConcept.id, style })
      }
    },
    onError: () => toast.error("Couldn't save that style yet. Try once more?"),
  })

  const handleStyleChange = (style: LearningStyle) => {
    setLearningStyleLocal(style)
    setStyleOpen(false)
    styleChangeMutation.mutate(style)
  }

  const explainMutation = useMutation({
    mutationFn: ({ conceptId, style }: { conceptId: number; style: string }) =>
      conceptsApi.explain(conceptId, userId, activeDocument!.id, style),
    onSuccess: (data) => {
      setExplanation(data.explanation)
      setChatHistory([])
      setShowChat(false)
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      toast.error(msg || "Couldn't generate the explanation right now")
    },
  })

  const chatMutation = useMutation({
    mutationFn: ({ conceptId, message }: { conceptId: number; message: string }) =>
      conceptsApi.chat(conceptId, userId, activeDocument!.id, learningStyle, message),
    onSuccess: (data) => {
      setChatHistory(prev => [
        ...prev,
        { role: 'model', content: data.reply, timestamp: new Date().toISOString() },
      ])
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail
      toast.error(msg || "Couldn't send that message")
    },
  })

  const markUnderstoodMutation = useMutation({
    mutationFn: (conceptId: number) => conceptsApi.markUnderstood(conceptId, userId),
    onSuccess: (data) => {
      setUnderstoodIds(prev => new Set(prev).add(data.concept_id))
      const pct = Math.round(data.mastery_score * 100)
      toast.success(`Sweet! You're now at ${pct}% mastery 🎓`)
      queryClient.invalidateQueries({ queryKey: ['concepts', activeDocument?.id] })
    },
    onError: () => toast.error("Hmm, couldn't save that progress. Try again?"),
  })

  const handleExplain = (concept: Concept) => {
    setActiveConcept(concept)
    setExplanation('')
    explainMutation.mutate({ conceptId: concept.id, style: learningStyle })
  }

  const handleSendMessage = (msg: string) => {
    if (!activeConcept) return
    setChatHistory(prev => [
      ...prev,
      { role: 'user', content: msg, timestamp: new Date().toISOString() },
    ])
    chatMutation.mutate({ conceptId: activeConcept.id, message: msg })
  }

  // A concept is "understood" if marked this session OR mastery ≥ 80%
  const isUnderstood = (c: Concept) =>
    understoodIds.has(c.id) || (c.mastery_score ?? 0) >= 0.8

  const understoodCount = concepts.filter((c: Concept) => isUnderstood(c)).length

  const docOptions = documents.map((d: { id: number; title: string }) => ({
    value: String(d.id),
    label: d.title,
  }))

  return (
    <PageWrapper title="Study Mode">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-full">
        {/* Left: Document + Concept selector */}
        <div className="flex flex-col gap-4">
          <div className="card p-4">
            <h3 className="text-sm font-medium text-text-muted mb-3">Document</h3>
            <Select
              options={[{ value: '', label: 'Choose a document...' }, ...docOptions]}
              value={activeDocument ? String(activeDocument.id) : ''}
              onChange={val => {
                const doc = documents.find((d: { id: number }) => d.id === Number(val))
                setActiveDocument(doc ?? null)
                setActiveConcept(null)
                setExplanation('')
              }}
            />
          </div>

          {/* Learning style switcher */}
          <div className="card p-4">
            {/* Header — always visible */}
            <button
              className="w-full flex items-center justify-between gap-3"
              onClick={() => setStyleOpen(o => !o)}
            >
              <div>
                <h3 className="text-xs font-medium text-left" style={{ color: 'var(--text-muted)' }}>
                  Learning Style
                </h3>
                {(() => {
                  const s = LEARNING_STYLES.find(s => s.id === learningStyle)!
                  return (
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold"
                        style={{ background: s.color + '20', color: s.color }}
                      >
                        {s.emoji} {s.label}
                      </span>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {s.description}
                      </span>
                    </div>
                  )
                })()}
              </div>
              <ChevronDown
                size={16}
                className="shrink-0 transition-transform duration-200"
                style={{
                  color: 'var(--text-muted)',
                  transform: styleOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
              />
            </button>

            {/* Expandable picker */}
            <AnimatePresence>
              {styleOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ overflow: styleOpen ? 'visible' : 'hidden' }}
                >
                  <div className="pt-3 mt-3" style={{ borderTop: '1px solid var(--border)' }}>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                      Switch style - explanation refreshes instantly
                    </p>
                    <LearningStylePicker
                      value={learningStyle}
                      onChange={handleStyleChange}
                      compact
                      disabled={styleChangeMutation.isPending}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Concepts list */}
          <div className="card p-4 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-text-muted">
                Concepts
                {concepts.length > 0 && (
                  <span className="ml-1 text-xs">({concepts.length})</span>
                )}
              </h3>
              {concepts.length > 0 && (
                <span className="text-xs font-medium" style={{ color: 'var(--success, #22c55e)' }}>
                  {understoodCount}/{concepts.length} done
                </span>
              )}
            </div>

            {/* Completion progress bar */}
            {concepts.length > 0 && (
              <ProgressBar
                value={understoodCount / concepts.length}
                variant="mastery"
                size="sm"
                className="mb-3"
              />
            )}

            {!activeDocument ? (
              <p className="text-xs text-text-muted">Pick a document above to start studying</p>
            ) : conceptsLoading ? (
              <div className="space-y-2">{[...Array(5)].map((_,i) => (
                <div key={i} className="h-8 rounded-lg shimmer" />
              ))}</div>
            ) : concepts.length === 0 ? (
              <p className="text-xs text-text-muted">No concepts found yet - try reprocessing this material</p>
            ) : (
              <div className="flex flex-col gap-1">
                {concepts.map((c: Concept) => {
                  const done = isUnderstood(c)
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleExplain(c)}
                      className={`text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center gap-2
                        ${activeConcept?.id === c.id
                          ? 'bg-primary/20 text-primary font-medium'
                          : 'hover:bg-bg-elevated text-text-secondary'}`}
                    >
                      {/* Status icon */}
                      {done
                        ? <CheckCircle2 size={14} className="shrink-0" style={{ color: 'var(--success, #22c55e)' }} />
                        : <Circle size={14} className="shrink-0 opacity-30" />
                      }
                      <span className={`flex-1 truncate ${done ? 'line-through opacity-60' : ''}`}>{c.name}</span>
                      {/* Mastery % pill if partially learned but not yet understood */}
                      {!done && (c.mastery_score ?? 0) > 0 && (
                        <span className="text-[10px] tabular-nums shrink-0 px-1.5 py-0.5 rounded-full"
                          style={{ background: 'var(--bg-base)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                          {Math.round((c.mastery_score ?? 0) * 100)}%
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Middle: Explanation */}
        <div className="xl:col-span-2 flex flex-col gap-4">
          {!activeConcept ? (
            <div className="card flex-1 flex items-center justify-center">
              <EmptyState
                icon={Brain}
                title="Pick a concept and let's break it down"
                description="Choose any concept on the left and I'll explain it in your preferred learning style."
              />
            </div>
          ) : (
            <>
              <div className="card p-5 flex-1 overflow-y-auto">
                <div className="flex items-start justify-between mb-4 gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-text-primary">{activeConcept.name}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      {(() => {
                        const s = LEARNING_STYLES.find(s => s.id === learningStyle)!
                        return (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold"
                            style={{ background: s.color + '20', color: s.color }}
                          >
                            {s.emoji} {s.label}
                          </span>
                        )
                      })()}
                      {(activeConcept as any).importance && (
                        <Badge
                          variant={(activeConcept as any).importance > 7 ? 'warning' : 'secondary'}
                          size="sm"
                        >
                          Importance: {(activeConcept as any).importance}/10
                        </Badge>
                      )}
                    </div>
                  </div>
                  {/* Ask AI button — only show once explanation is ready */}
                  {explanation && !explainMutation.isPending && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowChat(v => !v)}
                      className="shrink-0"
                    >
                      <MessageSquare size={15} className="mr-1" />
                      {showChat ? 'Hide Chat' : 'Ask AI'}
                    </Button>
                  )}
                </div>

                {/* Loading state — brain spinner */}
                {explainMutation.isPending ? (
                  <StudySpinner label="Working on the best explanation for you..." />
                ) : explanation ? (
                  <>
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="prose-study"
                    >
                      <ReactMarkdown>{explanation}</ReactMarkdown>
                    </motion.div>

                    {/* I Understood button */}
                    <div className="mt-6 pt-4 flex justify-end" style={{ borderTop: '1px solid var(--border)' }}>
                      {understoodIds.has(activeConcept.id) ? (
                        <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--success, #22c55e)' }}>
                          <CheckCircle2 size={18} />
                          Marked as understood
                        </div>
                      ) : (
                        <Button
                          variant="success"
                          size="sm"
                          loading={markUnderstoodMutation.isPending}
                          onClick={() => markUnderstoodMutation.mutate(activeConcept.id)}
                        >
                          <CheckCircle2 size={15} className="mr-1.5" />
                          I Understood This
                        </Button>
                      )}
                    </div>
                  </>
                ) : null}
              </div>

              {/* Chat widget */}
              {showChat && explanation && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="card p-4"
                  style={{ minHeight: 320 }}
                >
                  <ChatWidget
                    messages={chatHistory}
                    onSend={handleSendMessage}
                    loading={chatMutation.isPending}
                    user={activeUser ?? undefined}
                  />
                </motion.div>
              )}
            </>
          )}
        </div>
      </div>
    </PageWrapper>
  )
}
