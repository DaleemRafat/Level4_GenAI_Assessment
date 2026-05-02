import { motion } from 'framer-motion'
import { Trophy, Target } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ProgressRing } from '@/components/ui/Progress'
import type { LeaderboardEntry } from '@/types'
import { getInitials } from '@/lib/utils'

interface LeaderboardProps {
  entries: LeaderboardEntry[]
  currentUserId?: number
}

const RANK_STYLES = [
  { bg: '#f59e0b20', border: '#f59e0b40', color: '#f59e0b', medal: '🥇' },
  { bg: '#94a3b820', border: '#94a3b840', color: '#94a3b8', medal: '🥈' },
  { bg: '#cd7c3920', border: '#cd7c3940', color: '#cd7c39', medal: '🥉' },
]

export function Leaderboard({ entries, currentUserId }: LeaderboardProps) {
  if (!entries.length) {
    return (
      <div className="text-center py-10">
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          No quiz attempts yet. Be the first!
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {entries.map((entry, i) => {
        const isMe = entry.user_id === currentUserId
        const rankStyle = RANK_STYLES[i] ?? null

        return (
          <motion.div
            key={entry.user_id}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06 }}
            className="flex items-center gap-4 px-4 py-3 rounded-xl transition-all"
            style={{
              background: isMe ? 'var(--primary-subtle)' : rankStyle?.bg ?? 'var(--bg-elevated)',
              border: `1px solid ${isMe ? 'var(--primary)' : rankStyle?.border ?? 'var(--border)'}`,
            }}
          >
            {/* Rank */}
            <div className="w-7 text-center shrink-0">
              {i < 3
                ? <span className="text-lg">{RANK_STYLES[i].medal}</span>
                : <span className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>#{i + 1}</span>
              }
            </div>

            {/* Avatar */}
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ background: entry.avatar_color }}
            >
              {getInitials(entry.name)}
            </div>

            {/* Name */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                {entry.name} {isMe && <span style={{ color: 'var(--primary)' }}>(you)</span>}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {entry.sessions_count} session{entry.sessions_count !== 1 ? 's' : ''}  ·
                avg {Math.round(entry.avg_score * 100)}%
              </p>
            </div>

            {/* Best score */}
            <div className="text-right shrink-0">
              <p className="text-lg font-bold tabular-nums" style={{ color: rankStyle?.color ?? 'var(--text-primary)' }}>
                {Math.round(entry.best_score * 100)}%
              </p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>best</p>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
