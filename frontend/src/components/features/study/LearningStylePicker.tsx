import { Eye, Ear, Hand, MonitorSpeaker, BookOpenCheck, Check } from 'lucide-react'
import { motion } from 'framer-motion'
import type { LearningStyle } from '@/types'
import { cn } from '@/lib/utils'

export const LEARNING_STYLES: {
  id: LearningStyle
  label: string
  emoji: string
  icon: React.ReactNode
  description: string
  color: string
}[] = [
  {
    id: 'simple',
    label: 'Simple',
    emoji: '🎯',
    icon: <BookOpenCheck size={18} />,
    description: 'No jargon, just ideas that actually stick',
    color: '#6366f1',
  },
  {
    id: 'technical',
    label: 'Technical',
    emoji: '⚙️',
    icon: <MonitorSpeaker size={18} />,
    description: 'Full depth: terminology, theory, the works',
    color: '#8b5cf6',
  },
  {
    id: 'visual',
    label: 'Visual',
    emoji: '👁️',
    icon: <Eye size={18} />,
    description: 'Charts, arrows and tables for visual memory',
    color: '#0ea5e9',
  },
  {
    id: 'auditory',
    label: 'Auditory',
    emoji: '🎵',
    icon: <Ear size={18} />,
    description: 'Mnemonics, stories and rhythms you can recall',
    color: '#f59e0b',
  },
  {
    id: 'kinesthetic',
    label: 'Hands-On',
    emoji: '✋',
    icon: <Hand size={18} />,
    description: 'Real examples first, then the theory',
    color: '#10b981',
  },
]

interface LearningStylePickerProps {
  value: LearningStyle
  onChange: (style: LearningStyle) => void
  /** 'compact' = pill row, 'full' = card grid */
  compact?: boolean
  disabled?: boolean
}

export function LearningStylePicker({ value, onChange, compact, disabled }: LearningStylePickerProps) {
  if (compact) {
    return (
      // px-0.5 py-1: give the box-shadow ring breathing room so it isn't clipped
      <div className="flex flex-wrap gap-2 px-0.5 py-1">
        {LEARNING_STYLES.map(s => {
          const isSelected = value === s.id
          return (
            <button
              key={s.id}
              onClick={() => !disabled && onChange(s.id)}
              disabled={disabled}
              title={s.description}
              className={cn(
                'relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200',
                disabled ? 'cursor-default opacity-70' : 'cursor-pointer',
                !isSelected && !disabled && 'hover:scale-105',
              )}
              style={
                isSelected
                  ? {
                      background: s.color,
                      color: '#fff',
                      boxShadow: `0 0 0 2px white, 0 0 0 4px ${s.color}`,
                    }
                  : {
                      background: 'var(--bg-elevated)',
                      color: 'var(--text-secondary)',
                      border: '1px solid var(--border)',
                    }
              }
            >
              <span>{s.emoji}</span>
              {s.label}
              {isSelected && (
                <span className="ml-1 flex items-center justify-center w-3.5 h-3.5 rounded-full bg-white/30">
                  <Check size={9} strokeWidth={3} color="white" />
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  // Full card grid (Onboarding)
  return (
    <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
      {LEARNING_STYLES.map((s, i) => {
        const isSelected = value === s.id
        return (
          <motion.button
            key={s.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            onClick={() => !disabled && onChange(s.id)}
            disabled={disabled}
            className={cn(
              'relative flex flex-col items-center gap-2 p-4 rounded-2xl border-2 text-center transition-all duration-200',
              isSelected
                ? 'scale-105 shadow-md'
                : 'border-[var(--border)] hover:border-[var(--border-subtle)] hover:-translate-y-0.5',
            )}
            style={
              isSelected
                ? { borderColor: s.color, background: s.color + '18' }
                : { background: 'var(--bg-card)' }
            }
          >
            {/* Selected checkmark badge */}
            {isSelected && (
              <span
                className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ background: s.color }}
              >
                <Check size={11} strokeWidth={3} className="text-white" />
              </span>
            )}

            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: s.color + '20', color: s.color }}
            >
              {s.icon}
            </div>
            <div>
              <p
                className="text-xs font-semibold"
                style={{ color: isSelected ? s.color : 'var(--text-primary)' }}
              >
                {s.label}
              </p>
              <p
                className="text-[10px] mt-0.5 leading-tight"
                style={{ color: 'var(--text-muted)' }}
              >
                {s.description}
              </p>
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}

