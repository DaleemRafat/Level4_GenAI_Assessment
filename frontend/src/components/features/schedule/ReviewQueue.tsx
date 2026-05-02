import { motion } from 'framer-motion'
import { CalendarDays, AlertCircle, Clock } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/Progress'
import { Button } from '@/components/ui/Button'
import type { ReviewItem } from '@/types'
import { pluralize } from '@/lib/utils'

interface ReviewQueueProps {
  items: ReviewItem[]
  onStartReview?: (item: ReviewItem) => void
}

export function ReviewQueue({ items, onStartReview }: ReviewQueueProps) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <span className="text-4xl mb-3">✅</span>
        <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>All caught up!</p>
        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>No reviews due today</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <motion.div
          key={item.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06 }}
          className="flex items-center gap-4 px-4 py-3.5 rounded-xl"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          {/* Overdue indicator */}
          <div
            className="w-9 h-9 rounded-xl flex flex-col items-center justify-center text-center shrink-0"
            style={{
              background: item.overdue_days > 2 ? 'var(--danger-subtle)' : 'var(--warning-subtle)',
              color: item.overdue_days > 2 ? 'var(--danger)' : 'var(--warning)',
            }}
          >
            {item.overdue_days > 0
              ? <><span className="text-[11px] font-bold leading-none">+{item.overdue_days}</span>
                  <span className="text-[9px]">days</span></>
              : <CalendarDays size={16} />
            }
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
              {item.concept_name}
            </p>
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              {item.document_title}
            </p>
            <ProgressBar value={item.mastery_score} size="sm" className="mt-2" />
          </div>

          {/* Right */}
          <div className="flex flex-col items-end gap-2 shrink-0">
            <Badge variant={item.overdue_days > 2 ? 'danger' : 'warning'}>
              {item.overdue_days > 0 ? `${pluralize(item.overdue_days, 'day')} overdue` : 'Due today'}
            </Badge>
            {onStartReview && (
              <Button size="sm" onClick={() => onStartReview(item)}>Review</Button>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  )
}
