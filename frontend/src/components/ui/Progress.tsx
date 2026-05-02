import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number           // 0-1
  label?: string
  showPercent?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'mastery' | 'score' | 'custom'
  className?: string
}

function getMasteryClass(value: number): string {
  if (value >= 0.9) return 'mastery-bar-fill mastered'
  if (value >= 0.7) return 'mastery-bar-fill improving'
  if (value >= 0.4) return 'mastery-bar-fill learning'
  return 'mastery-bar-fill weak'
}

const sizeHeights = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }

export function ProgressBar({ value, label, showPercent, size = 'md', variant = 'mastery', className }: ProgressBarProps) {
  const pct = Math.round(value * 100)
  const fillClass = variant === 'mastery'
    ? getMasteryClass(value)
    : 'mastery-bar-fill improving'

  return (
    <div className={cn('w-full', className)}>
      {(label || showPercent) && (
        <div className="flex justify-between items-center mb-1.5">
          {label && <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</span>}
          {showPercent && <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>{pct}%</span>}
        </div>
      )}
      <div className={cn('mastery-bar', sizeHeights[size], 'w-full')}>
        <div
          className={fillClass}
          style={{ width: `${pct}%`, transition: 'width 0.7s cubic-bezier(0.16,1,0.3,1)' }}
        />
      </div>
    </div>
  )
}

// Circular progress ring
export function ProgressRing({
  value, size = 80, strokeWidth = 7, className,
}: {
  value: number; size?: number; strokeWidth?: number; className?: string
}) {
  const r = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * r
  const offset = circumference * (1 - value)
  const color = value >= 0.9 ? '#10b981' : value >= 0.7 ? '#6366f1' : value >= 0.4 ? '#f59e0b' : '#ef4444'

  return (
    <svg width={size} height={size} className={cn('rotate-[-90deg]', className)} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="var(--border)" strokeWidth={strokeWidth} />
      <circle
        cx={size/2} cy={size/2} r={r}
        fill="none" stroke={color} strokeWidth={strokeWidth}
        strokeDasharray={circumference} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.16,1,0.3,1)' }}
      />
    </svg>
  )
}
