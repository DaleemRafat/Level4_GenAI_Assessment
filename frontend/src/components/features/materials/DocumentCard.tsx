import { Trash2, BookOpen, Tag, Hash } from 'lucide-react'
import { motion } from 'framer-motion'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { Document } from '@/types'
import { formatRelativeDate } from '@/lib/utils'

interface DocumentCardProps {
  doc: Document & { concept_count?: number }
  active?: boolean
  onClick: () => void
  onDelete: () => void
}

const SOURCE_ICONS: Record<string, string> = {
  pdf: '📄', docx: '📝', txt: '📃', paste: '📋',
}

export function DocumentCard({ doc, active, onClick, onDelete }: DocumentCardProps) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card
        hover
        onClick={onClick}
        padding="md"
        className={active ? 'ring-2 ring-[var(--primary)] !shadow-glow' : ''}
      >
        <div className="flex items-start justify-between gap-3">
          {/* Icon + title */}
          <div className="flex gap-3 min-w-0">
            <span className="text-2xl shrink-0">{SOURCE_ICONS[doc.source_type] ?? '📄'}</span>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {doc.title}
              </p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {formatRelativeDate(doc.created_at ?? '')}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 size={14} />}
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            className="shrink-0 hover:!text-danger-500 hover:!bg-[var(--danger-subtle)]"
            aria-label="Delete document"
          />
        </div>

        {/* Stats row */}
        <div className="flex flex-wrap gap-2 mt-4">
          {doc.concept_count !== undefined && (
            <Badge variant="primary">
              <BookOpen size={10} />
              {doc.concept_count} concepts
            </Badge>
          )}
          <Badge variant="muted">
            <Hash size={10} />
            {doc.word_count?.toLocaleString()} words
          </Badge>
          {doc.page_count > 0 && (
            <Badge variant="muted">
              <Tag size={10} />
              {doc.page_count} {doc.source_type === 'paste' ? 'lines' : 'pages'}
            </Badge>
          )}
        </div>

        {active && (
          <div
            className="mt-3 pt-3 text-xs font-medium"
            style={{
              borderTop: '1px solid var(--border)',
              color: 'var(--primary)',
            }}
          >
            ✓ Active document
          </div>
        )}
      </Card>
    </motion.div>
  )
}
