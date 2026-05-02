import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { DifficultyBadge, MasteryBadge, Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/Progress'
import type { Concept } from '@/types'
import { cn } from '@/lib/utils'

interface ConceptListProps {
  concepts: Concept[]
  onSelect?: (concept: Concept) => void
  selectedId?: number
}

export function ConceptList({ concepts, onSelect, selectedId }: ConceptListProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const toggle = (id: number) =>
    setExpanded(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  if (!concepts.length) return (
    <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
      No concepts extracted yet.
    </p>
  )

  return (
    <div className="space-y-2">
      {concepts.map((c) => {
        const isExpanded = expanded.has(c.id)
        const isSelected = selectedId === c.id

        return (
          <motion.div
            key={c.id}
            layout
            className={cn(
              'rounded-xl border overflow-hidden transition-all duration-200 cursor-pointer',
              isSelected
                ? 'border-[var(--primary)] bg-[var(--primary-subtle)]'
                : 'border-[var(--border)] hover:border-[var(--border-subtle)]',
            )}
            style={{ background: isSelected ? undefined : 'var(--bg-card)' }}
          >
            {/* Row header */}
            <div
              className="flex items-center gap-3 px-4 py-3"
              onClick={() => { onSelect?.(c); toggle(c.id) }}
            >
              <span style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </span>
              <span className="text-sm font-medium flex-1 min-w-0 truncate" style={{ color: 'var(--text-primary)' }}>
                {c.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <DifficultyBadge level={c.difficulty} />
                {c.mastery_label && <MasteryBadge label={c.mastery_label} />}
              </div>
            </div>

            {/* Expanded content */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="px-4 pb-4 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                    <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--text-secondary)' }}>
                      {c.description}
                    </p>

                    {c.topic_tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {c.topic_tags.map(tag => (
                          <Badge key={tag} variant="muted">{tag}</Badge>
                        ))}
                      </div>
                    )}

                    {c.mastery_score !== undefined && (
                      <ProgressBar
                        value={c.mastery_score}
                        label="Mastery"
                        showPercent
                        size="sm"
                      />
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )
      })}
    </div>
  )
}
