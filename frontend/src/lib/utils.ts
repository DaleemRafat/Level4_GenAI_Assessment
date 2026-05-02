import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function formatScore(score: number): string {
  return `${Math.round(score * 100)}%`
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

export function formatRelativeDate(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  if (diff < 7) return `${diff} days ago`
  return formatDate(iso)
}

export function difficultyLabel(d: number): string {
  return ['', 'Beginner', 'Easy', 'Intermediate', 'Advanced', 'Expert'][d] ?? 'Unknown'
}

export function difficultyColor(d: number): string {
  return ['', 'text-success-500', 'text-success-400', 'text-warning-500', 'text-danger-400', 'text-danger-500'][d] ?? ''
}

export function masteryColor(label: string): string {
  switch (label) {
    case 'mastered':  return 'success'
    case 'improving': return 'primary'
    case 'learning':  return 'warning'
    default:          return 'danger'  // weak
  }
}

export function masteryGradient(score: number): string {
  if (score >= 0.9) return 'from-success-500 to-success-400'
  if (score >= 0.7) return 'from-primary-500 to-primary-400'
  if (score >= 0.4) return 'from-warning-500 to-warning-400'
  return 'from-danger-500 to-danger-400'
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

export function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max) + '…' : str
}

export function pluralize(n: number, word: string): string {
  return `${n} ${word}${n !== 1 ? 's' : ''}`
}

export function taskTypeIcon(type: string): string {
  const map: Record<string, string> = {
    learn: '📚', review: '🔄', quiz: '❓', practice: '✏️',
  }
  return map[type] ?? '📌'
}
