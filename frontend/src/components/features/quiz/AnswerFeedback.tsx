import { motion } from 'framer-motion'
import { CheckCircle, XCircle } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import { cn } from '@/lib/utils'

interface AnswerFeedbackProps {
  isCorrect: boolean
  correctAnswer: string
  userAnswer: string
  correction?: string
}

export function AnswerFeedback({ isCorrect, correctAnswer, userAnswer, correction }: AnswerFeedbackProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={cn(
        'rounded-xl border-2 p-5',
        isCorrect
          ? 'border-green-500/60 bg-green-500/5'
          : 'border-red-500/60 bg-red-500/5',
      )}
    >
      {/* Result banner */}
      <div className={cn(
        'flex items-center gap-3 mb-5 px-4 py-3 rounded-xl',
        isCorrect ? 'bg-green-500/10' : 'bg-red-500/10',
      )}>
        {isCorrect
          ? <CheckCircle size={22} className="text-green-500 shrink-0" />
          : <XCircle size={22} className="text-red-500 shrink-0" />
        }
        <div>
          <p className={cn('text-sm font-bold', isCorrect ? 'text-green-500' : 'text-red-500')}>
            {isCorrect ? 'Spot on! 🎯' : "Almost there - let's look at this together"}
          </p>
          {!isCorrect && (
            <p className="text-xs mt-0.5 text-text-secondary">
              Correct answer: <strong>{correctAnswer}</strong>
            </p>
          )}
        </div>
      </div>

      {/* Your answer (only on wrong) */}
      {!isCorrect && (
        <div className="mb-4">
          <p className="text-xs font-semibold mb-1 text-text-muted">Your answer:</p>
          <p className="text-sm px-3 py-2 rounded-lg bg-red-500/10 text-red-400">
            {userAnswer || <em>No answer</em>}
          </p>
        </div>
      )}

      {/* Tutor tip / correction */}
      {correction && (
        <div className="rounded-xl px-4 py-3 bg-yellow-500/10 border border-yellow-500/20">
          <p className="text-xs font-semibold mb-1 text-yellow-500">💡 Daleem's Note:</p>
          <div className="prose-study text-sm">
            <ReactMarkdown>{correction}</ReactMarkdown>
          </div>
        </div>
      )}
    </motion.div>
  )
}
