import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { Brain, Play, ChevronRight, RotateCcw, FileText, List, CheckSquare, Square } from 'lucide-react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { QuestionCard } from '../components/features/quiz/QuestionCard'
import { AnswerFeedback } from '../components/features/quiz/AnswerFeedback'
import { SessionSummary } from '../components/features/quiz/SessionSummary'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { documentsApi, quizApi, conceptsApi } from '../lib/api'
import { useUserStore } from '../store/userStore'
import { useStudyStore } from '../store/studyStore'
import type { Question, QuizResult, Concept, DifficultyMode } from '../types'

type QuizPhase = 'setup' | 'loading' | 'question' | 'feedback' | 'results'
type ScopeMode = 'document' | 'concepts'

interface AnswerRecord {
  question: Question
  userAnswer: string
  isCorrect: boolean
  correction?: string
}

const DIFFICULTY_OPTIONS = [
  { value: 'adaptive', label: 'Adaptive (Smart)' },
  { value: 'mixed',    label: 'Mixed' },
  { value: 'easy',     label: 'Easy' },
  { value: 'medium',   label: 'Medium' },
  { value: 'hard',     label: 'Hard' },
]

const COUNT_OPTIONS = [5, 8, 10, 15, 20].map(n => ({
  value: String(n),
  label: `${n} questions`,
}))

const TYPE_OPTIONS = [
  { value: '',            label: 'All types' },
  { value: 'mcq',        label: 'Multiple Choice only' },
  { value: 'true_false', label: 'True / False only' },
  { value: 'short_answer', label: 'Short Answer only' },
]

export default function QuizPage() {
  const { activeUser } = useUserStore()
  const { activeDocument } = useStudyStore()
  const queryClient = useQueryClient()

  // ── phase ────────────────────────────────────────────────────────────
  const [phase, setPhase] = useState<QuizPhase>('setup')

  // ── setup config ─────────────────────────────────────────────────────
  const [docId, setDocId]               = useState<string>('')
  const [scopeMode, setScopeMode]       = useState<ScopeMode>('document')
  const [selectedConcepts, setSelectedConcepts] = useState<Set<number>>(new Set())
  const [questionCount, setQuestionCount] = useState('10')
  const [difficulty, setDifficulty]     = useState<DifficultyMode>('adaptive')
  const [questionType, setQuestionType] = useState('')   // '' = all

  // ── session state ─────────────────────────────────────────────────────
  const [sessionId, setSessionId]       = useState<number | null>(null)
  const [questions, setQuestions]       = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers]           = useState<AnswerRecord[]>([])
  const [lastFeedback, setLastFeedback] = useState<{
    isCorrect: boolean
    correctAnswer: string
    correction?: string
    question: Question
    userAnswer: string
  } | null>(null)
  const [result, setResult] = useState<QuizResult | null>(null)

  const userId = activeUser?.id ?? 0
  const selectedDocId = docId || String(activeDocument?.id ?? '')

  // ── queries ───────────────────────────────────────────────────────────
  const { data: documents = [] } = useQuery({
    queryKey: ['documents', userId],
    queryFn: () => documentsApi.list(userId),
    enabled: userId > 0,
  })

  const { data: conceptList = [], isLoading: conceptsLoading } = useQuery({
    queryKey: ['concepts', selectedDocId],
    queryFn: () => conceptsApi.list(Number(selectedDocId), userId),
    enabled: !!selectedDocId && scopeMode === 'concepts',
  })

  // ── mutations ─────────────────────────────────────────────────────────
  const startMutation = useMutation({
    mutationFn: () => {
      const types = questionType ? [questionType as any] : undefined
      const cids = (scopeMode === 'concepts' && selectedConcepts.size > 0)
        ? Array.from(selectedConcepts)
        : undefined
      return quizApi.start(
        userId,
        Number(selectedDocId),
        Number(questionCount),
        difficulty,
        types,
        cids,
      )
    },
    onSuccess: (data) => {
      setSessionId(data.session_id)
      setQuestions(data.questions)
      setCurrentIndex(0)
      setAnswers([])
      setPhase('question')
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail ?? "Couldn't start the quiz"
      toast.error(detail)
      setPhase('setup')
    },
  })

  const answerMutation = useMutation({
    mutationFn: (payload: {
      session_id: number
      question: Question
      user_answer: string
      time_taken_secs: number
    }) =>
      quizApi.submitAnswer({
        session_id:       payload.session_id,
        concept_id:       payload.question.concept_id,
        question_text:    payload.question.question_text,
        question_type:    payload.question.question_type,
        options:          payload.question.options,
        correct_answer:   payload.question.correct_answer,
        user_answer:      payload.user_answer,
        difficulty_level: payload.question.difficulty_level,
        time_taken_secs:  payload.time_taken_secs,
        explanation:      payload.question.explanation,
      }),
    onSuccess: (data, variables) => {
      const record: AnswerRecord = {
        question:    variables.question,
        userAnswer:  variables.user_answer,
        isCorrect:   data.is_correct,
        correction:  data.correction ?? undefined,
      }
      setAnswers(prev => [...prev, record])
      setLastFeedback({
        isCorrect:     data.is_correct,
        correctAnswer: data.correct_answer,
        correction:    data.correction ?? undefined,
        question:      variables.question,
        userAnswer:    variables.user_answer,
      })
      setPhase('feedback')
    },
    onError: () => toast.error("Couldn't submit that answer"),
  })

  const finishMutation = useMutation({
    mutationFn: (sid: number) => quizApi.finish(sid),
    onSuccess: (data) => {
      setResult(data)
      setPhase('results')
      queryClient.invalidateQueries({ queryKey: ['progress'] })
    },
    onError: () => toast.error("Couldn't finish this quiz session"),
  })

  // ── handlers ──────────────────────────────────────────────────────────
  const handleStart = () => {
    if (!selectedDocId) return toast.error('Select a document first')
    if (!activeUser)    return toast.error('Select a user first')
    if (scopeMode === 'concepts' && selectedConcepts.size === 0)
      return toast.error('Select at least one concept')
    setPhase('loading')
    startMutation.mutate()
  }

  // Called by QuestionCard with (answer, timeTaken)
  const handleAnswer = (answer: string, timeTaken: number) => {
    if (!sessionId) return
    answerMutation.mutate({
      session_id:      sessionId,
      question:        questions[currentIndex],
      user_answer:     answer,
      time_taken_secs: timeTaken,
    })
  }

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      finishMutation.mutate(sessionId!)
    } else {
      setCurrentIndex(i => i + 1)
      setLastFeedback(null)
      setPhase('question')
    }
  }

  const handleRestart = () => {
    setPhase('setup')
    setSessionId(null)
    setQuestions([])
    setCurrentIndex(0)
    setAnswers([])
    setLastFeedback(null)
    setResult(null)
  }

  const toggleConcept = (id: number) => {
    setSelectedConcepts(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const toggleAllConcepts = () => {
    if (selectedConcepts.size === conceptList.length) {
      setSelectedConcepts(new Set())
    } else {
      setSelectedConcepts(new Set(conceptList.map((c: Concept) => c.id)))
    }
  }

  const docOptions = documents.map((d: { id: number; title: string }) => ({
    value: String(d.id),
    label: d.title,
  }))

  // ── render ────────────────────────────────────────────────────────────
  return (
    <PageWrapper title="Quiz Mode">
      <AnimatePresence mode="wait">

        {/* ── SETUP ──────────────────────────────────────────────────── */}
        {phase === 'setup' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="max-w-xl mx-auto"
          >
            <div className="card p-6 flex flex-col gap-5">
              {/* Header */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <Brain size={20} className="text-primary" />
                </div>
                <div>
                  <h2 className="font-semibold text-text-primary">Configure Your Quiz</h2>
                  <p className="text-xs text-text-muted">Questions built from your own study materials</p>
                </div>
              </div>

              {/* Document */}
              <Select
                label="Study Material"
                options={[{ value: '', label: 'Choose a document...' }, ...docOptions]}
                value={selectedDocId}
                onChange={v => { setDocId(v); setSelectedConcepts(new Set()); setScopeMode('document') }}
              />

              {/* Scope toggle */}
              {selectedDocId && (
                <div>
                  <p className="text-xs font-medium text-text-muted mb-2">Quiz Scope</p>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { mode: 'document' as ScopeMode, icon: FileText, label: 'Full Document', sub: 'All concepts' },
                      { mode: 'concepts' as ScopeMode, icon: List,     label: 'Select Concepts', sub: 'Choose specific topics' },
                    ] as const).map(({ mode, icon: Icon, label, sub }) => (
                      <button
                        key={mode}
                        onClick={() => setScopeMode(mode)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left transition-all
                          ${scopeMode === mode
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/40 hover:bg-bg-elevated'}`}
                      >
                        <Icon size={18} className={scopeMode === mode ? 'text-primary' : 'text-text-muted'} />
                        <div>
                          <p className={`text-sm font-medium ${scopeMode === mode ? 'text-primary' : 'text-text-primary'}`}>{label}</p>
                          <p className="text-[10px] text-text-muted">{sub}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Concept picker */}
              {scopeMode === 'concepts' && selectedDocId && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium text-text-muted">
                      Select Concepts
                      {conceptList.length > 0 && (
                        <span className="ml-1">({selectedConcepts.size}/{conceptList.length})</span>
                      )}
                    </p>
                    {conceptList.length > 0 && (
                      <button
                        className="text-xs text-primary hover:underline"
                        onClick={toggleAllConcepts}
                      >
                        {selectedConcepts.size === conceptList.length ? 'Deselect all' : 'Select all'}
                      </button>
                    )}
                  </div>

                  {conceptsLoading ? (
                    <div className="space-y-1.5">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-9 rounded-lg shimmer" />
                      ))}
                    </div>
                  ) : conceptList.length === 0 ? (
                    <p className="text-xs text-text-muted py-3 text-center">No concepts found for this document</p>
                  ) : (
                    <div
                      className="flex flex-col gap-1 max-h-52 overflow-y-auto pr-1 rounded-xl p-2"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                    >
                      {conceptList.map((c: Concept) => {
                        const checked = selectedConcepts.has(c.id)
                        return (
                          <button
                            key={c.id}
                            onClick={() => toggleConcept(c.id)}
                            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-left transition-colors
                              ${checked ? 'bg-primary/15 text-primary' : 'hover:bg-bg-base text-text-secondary'}`}
                          >
                            {checked
                              ? <CheckSquare size={15} className="shrink-0 text-primary" />
                              : <Square size={15} className="shrink-0 opacity-40" />
                            }
                            <span className="truncate">{c.name}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Question count + difficulty */}
              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Questions"
                  options={COUNT_OPTIONS}
                  value={questionCount}
                  onChange={setQuestionCount}
                />
                <Select
                  label="Difficulty"
                  options={DIFFICULTY_OPTIONS}
                  value={difficulty}
                  onChange={v => setDifficulty(v as DifficultyMode)}
                />
              </div>

              {/* Question type */}
              <Select
                label="Question Type"
                options={TYPE_OPTIONS}
                value={questionType}
                onChange={setQuestionType}
              />

              <Button
                variant="primary"
                size="lg"
                onClick={handleStart}
                disabled={
                  !selectedDocId ||
                  (scopeMode === 'concepts' && selectedConcepts.size === 0)
                }
                className="mt-1"
              >
                <Play size={16} className="mr-2" />
                Start Quiz
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── LOADING ────────────────────────────────────────────────── */}
        {phase === 'loading' && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-lg mx-auto"
          >
            <div className="card p-8 flex flex-col items-center gap-5">
              <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <div className="text-center">
                <p className="font-medium text-text-primary">Building your quiz questions...</p>
                <p className="text-sm text-text-muted mt-1">This will just take a moment</p>
              </div>
              <Skeleton lines={4} className="w-full" />
            </div>
          </motion.div>
        )}

        {/* ── QUESTION ───────────────────────────────────────────────── */}
        {phase === 'question' && questions.length > 0 && (
          <motion.div
            key={`question-${currentIndex}`}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            className="max-w-2xl mx-auto"
          >
            <QuestionCard
              question={questions[currentIndex]}
              questionNumber={currentIndex + 1}
              totalQuestions={questions.length}
              onAnswer={handleAnswer}
              disabled={answerMutation.isPending}
            />
          </motion.div>
        )}

        {/* ── FEEDBACK ───────────────────────────────────────────────── */}
        {phase === 'feedback' && lastFeedback && (
          <motion.div
            key="feedback"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-2xl mx-auto flex flex-col gap-4"
          >
            <AnswerFeedback
              isCorrect={lastFeedback.isCorrect}
              correctAnswer={lastFeedback.correctAnswer}
              userAnswer={lastFeedback.userAnswer}
              correction={lastFeedback.correction}
            />
            <div className="flex justify-between items-center">
              <p className="text-sm text-text-muted">
                {currentIndex + 1} / {questions.length} answered
              </p>
              <Button variant="primary" onClick={handleNext} loading={finishMutation.isPending}>
                {currentIndex + 1 >= questions.length ? 'See Results' : 'Next Question'}
                <ChevronRight size={16} className="ml-1" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── RESULTS ────────────────────────────────────────────────── */}
        {phase === 'results' && result && (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <SessionSummary result={result} onRetry={handleRestart} />
          </motion.div>
        )}

      </AnimatePresence>
    </PageWrapper>
  )
}
