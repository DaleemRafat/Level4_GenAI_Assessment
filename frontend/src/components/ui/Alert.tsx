import { cn } from '@/lib/utils'
import { AlertTriangle, CheckCircle, Info, XCircle } from 'lucide-react'

type AlertVariant = 'info' | 'success' | 'warning' | 'error'

interface AlertProps {
  variant?: AlertVariant
  title?: string
  children: React.ReactNode
  className?: string
}

const icons = {
  info:    <Info size={16} />,
  success: <CheckCircle size={16} />,
  warning: <AlertTriangle size={16} />,
  error:   <XCircle size={16} />,
}

const styles: Record<AlertVariant, { bg: string; border: string; text: string }> = {
  info:    { bg: 'var(--primary-subtle)', border: 'var(--primary)', text: 'var(--primary)' },
  success: { bg: 'var(--success-subtle)', border: 'var(--success)', text: 'var(--success)' },
  warning: { bg: 'var(--warning-subtle)', border: 'var(--warning)', text: 'var(--warning)' },
  error:   { bg: 'var(--danger-subtle)',  border: 'var(--danger)',  text: 'var(--danger)' },
}

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const s = styles[variant]
  return (
    <div
      className={cn('flex gap-3 rounded-xl p-4', className)}
      style={{ background: s.bg, border: `1px solid ${s.border}20` }}
    >
      <span style={{ color: s.text, flexShrink: 0, marginTop: '2px' }}>{icons[variant]}</span>
      <div>
        {title && <p className="text-sm font-semibold mb-0.5" style={{ color: s.text }}>{title}</p>}
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{children}</p>
      </div>
    </div>
  )
}

// Empty state component
export function EmptyState({
  icon: Icon, title, description, action,
}: {
  icon?: React.ElementType
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      {Icon && (
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
          style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}>
          <Icon size={32} />
        </div>
      )}
      <h3 className="text-base font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      {description && <p className="text-sm max-w-sm" style={{ color: 'var(--text-muted)' }}>{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
