import { motion } from 'framer-motion'
import { AlertTriangle, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/Progress'
import { DifficultyBadge } from '@/components/ui/Badge'
import type { ConceptMastery } from '@/types'

interface WeakConceptsPanelProps {
  concepts: ConceptMastery[]
  onStudy?: (conceptId: number) => void
}

export function WeakConceptsPanel({ concepts, onStudy }: WeakConceptsPanelProps) {
  if (!concepts.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <span className="text-4xl mb-3">🎉</span>
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>No weak concepts!</p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>All concepts are at 40%+ mastery</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {concepts.slice(0, 10).map((c, i) => (
        <motion.div
          key={c.concept_id}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          className="flex items-center gap-4 px-4 py-3 rounded-xl cursor-pointer transition-all duration-200 hover:bg-[var(--primary-subtle)]"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          onClick={() => onStudy?.(c.concept_id)}
        >
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'var(--danger-subtle)' }}
          >
            <AlertTriangle size={14} style={{ color: 'var(--danger)' }} />
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
              {c.concept_name}
            </p>
            <ProgressBar value={c.mastery_score} size="sm" className="mt-1.5" />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <DifficultyBadge level={c.difficulty} />
            <TrendingUp size={14} style={{ color: 'var(--primary)', cursor: 'pointer' }} title="Study this" />
          </div>
        </motion.div>
      ))}
    </div>
  )
}
