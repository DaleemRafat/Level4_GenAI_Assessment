import { motion } from 'framer-motion'
import { Trophy, RotateCcw, BarChart2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { ProgressRing } from '@/components/ui/Progress'
import { Badge } from '@/components/ui/Badge'
import type { QuizResult } from '@/types'

interface SessionSummaryProps {
  result: QuizResult
  onRetry: () => void
}

function getGrade(pct: number): { label: string; emoji: string; color: string } {
  if (pct >= 90) return { label: 'You absolutely nailed it!', emoji: '🏆', color: '#10b981' }
  if (pct >= 75) return { label: 'Really solid work!',        emoji: '⭐', color: '#6366f1' }
  if (pct >= 60) return { label: "Getting there - you've got this!", emoji: '👍', color: '#f59e0b' }
  if (pct >= 40) return { label: 'A little more practice goes a long way', emoji: '💪', color: '#f59e0b' }
  return           { label: "Let's review and come back stronger", emoji: '📚', color: '#ef4444' }
}

export function SessionSummary({ result, onRetry }: SessionSummaryProps) {
  const navigate = useNavigate()
  const grade = getGrade(result.percentage)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto"
    >
      <Card padding="lg" glow>
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
            className="text-5xl mb-3"
          >
            {grade.emoji}
          </motion.div>
          <h2 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>{grade.label}</h2>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Quiz complete — here's your breakdown</p>
        </div>

        {/* Big score ring */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <ProgressRing value={result.score} size={120} strokeWidth={10} />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-2xl font-bold tabular-nums" style={{ color: grade.color }}>
                  {result.percentage}%
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>score</p>
              </div>
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {[
            { label: 'Correct', value: result.correct, color: '#10b981' },
            { label: 'Wrong',   value: result.total - result.correct, color: '#ef4444' },
            { label: 'Total',   value: result.total, color: 'var(--text-primary)' },
          ].map(stat => (
            <div key={stat.label} className="text-center card-elevated p-3">
              <p className="text-2xl font-bold tabular-nums" style={{ color: stat.color }}>{stat.value}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Per-question mini breakdown */}
        <div className="mb-6">
          <p className="text-xs font-semibold mb-3" style={{ color: 'var(--text-muted)' }}>ANSWER LOG</p>
          <div className="flex flex-wrap gap-2">
            {result.responses.map((r, i) => (
              <div
                key={i}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold"
                style={{
                  background: r.is_correct ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                  color: r.is_correct ? 'var(--success)' : 'var(--danger)',
                }}
                title={r.is_correct ? 'Correct' : `Wrong — ${r.correct_answer}`}
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onRetry} icon={<RotateCcw size={16} />} className="flex-1">
            Try Again
          </Button>
          <Button onClick={() => navigate('/progress')} icon={<BarChart2 size={16} />} className="flex-1">
            View Progress
          </Button>
        </div>
      </Card>
    </motion.div>
  )
}
