import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, XCircle, Clock } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import type { Question } from '@/types'
import { cn } from '@/lib/utils'

interface QuestionCardProps {
  question: Question
  questionNumber: number
  totalQuestions: number
  onAnswer: (answer: string, timeTaken: number) => void
  disabled?: boolean
}

export function QuestionCard({
  question, questionNumber, totalQuestions, onAnswer, disabled,
}: QuestionCardProps) {
  const [selected, setSelected] = useState<string | null>(null)
  const [startTime] = useState(() => Date.now())
  const [shortAnswer, setShortAnswer] = useState('')

  const diff = question.difficulty_level
  const diffColor = diff === 'easy' ? 'success' : diff === 'hard' ? 'danger' : 'warning'

  const handleSubmit = (answer: string) => {
    const elapsed = (Date.now() - startTime) / 1000
    onAnswer(answer, elapsed)
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      <Card padding="lg">
        {/* Meta row */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Question {questionNumber} / {totalQuestions}
            </span>
            <Badge variant={diffColor}>{diff}</Badge>
            <Badge variant="muted">{question.question_type.replace('_', ' ')}</Badge>
          </div>
          <div className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            <Clock size={12} />
            <span>Take your time</span>
          </div>
        </div>

        {/* Progress dots */}
        <div className="flex gap-1.5 mb-6">
          {Array.from({ length: totalQuestions }).map((_, i) => (
            <div
              key={i}
              className="h-1 flex-1 rounded-full transition-all duration-500"
              style={{
                background: i < questionNumber - 1
                  ? 'var(--primary)'
                  : i === questionNumber - 1
                  ? 'var(--primary)'
                  : 'var(--border)',
                opacity: i === questionNumber - 1 ? 1 : i < questionNumber - 1 ? 0.6 : 0.3,
              }}
            />
          ))}
        </div>

        {/* Question text */}
        <p className="text-base font-medium leading-relaxed mb-6" style={{ color: 'var(--text-primary)' }}>
          {question.question_text}
        </p>

        {/* MCQ / True-False */}
        {(question.question_type === 'mcq' || question.question_type === 'true_false') && (
          <div className="space-y-3">
            {question.options.map((opt) => (
              <button
                key={opt}
                disabled={disabled}
                onClick={() => { setSelected(opt); handleSubmit(opt) }}
                className={cn(
                  'w-full text-left px-5 py-3.5 rounded-xl border-2 text-sm font-medium transition-all duration-200',
                  selected === opt
                    ? 'border-[var(--primary)] bg-[var(--primary-subtle)] text-[var(--primary)]'
                    : 'border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--primary-subtle)]',
                  disabled && 'cursor-not-allowed',
                )}
                style={{ color: selected === opt ? undefined : 'var(--text-primary)' }}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {/* Short answer / Fill-in-blank */}
        {(question.question_type === 'short_answer' || question.question_type === 'fill_blank') && (
          <div className="flex gap-3">
            <input
              className="input-base flex-1"
              placeholder={question.question_type === 'fill_blank' ? 'Fill in the blank…' : 'Type your answer…'}
              value={shortAnswer}
              onChange={e => setShortAnswer(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && shortAnswer.trim() && handleSubmit(shortAnswer.trim())}
              disabled={disabled}
              autoFocus
            />
            <Button
              onClick={() => handleSubmit(shortAnswer.trim())}
              disabled={!shortAnswer.trim() || disabled}
            >
              Submit
            </Button>
          </div>
        )}
      </Card>
    </motion.div>
  )
}
