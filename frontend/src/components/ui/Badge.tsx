import { cn } from '@/lib/utils'

type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'muted' | 'secondary'

interface BadgeProps {
  variant?: BadgeVariant
  className?: string
  children: React.ReactNode
  dot?: boolean
}

export function Badge({ variant = 'primary', dot, children, className }: BadgeProps) {
  return (
    <span className={cn('badge', `badge-${variant}`, className)}>
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

// Difficulty badge maps 1-5 to a color
export function DifficultyBadge({ level }: { level: number }) {
  const labels = ['', 'Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert']
  const variants: BadgeVariant[] = ['muted', 'success', 'success', 'warning', 'danger', 'danger']
  return (
    <Badge variant={variants[level] ?? 'muted'}>
      {labels[level] ?? `Level ${level}`}
    </Badge>
  )
}

// Mastery label badge
export function MasteryBadge({ label }: { label: string }) {
  const variantMap: Record<string, BadgeVariant> = {
    mastered: 'success', improving: 'primary', learning: 'warning', weak: 'danger',
  }
  return <Badge variant={variantMap[label] ?? 'muted'}>{label}</Badge>
}
