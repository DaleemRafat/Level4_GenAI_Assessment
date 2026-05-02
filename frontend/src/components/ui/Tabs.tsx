import { cn } from '@/lib/utils'

interface TabsProps {
  tabs: { id: string; label: string; icon?: React.ReactNode; count?: number }[]
  active: string
  onChange: (id: string) => void
  className?: string
}

export function Tabs({ tabs, active, onChange, className }: TabsProps) {
  return (
    <div
      className={cn('flex gap-1 p-1 rounded-xl', className)}
      style={{ background: 'var(--bg-elevated)' }}
      role="tablist"
    >
      {tabs.map(tab => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={active === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
            active === tab.id
              ? 'text-white shadow-sm'
              : 'hover:text-[var(--text-primary)]',
          )}
          style={
            active === tab.id
              ? { background: 'var(--primary)', color: 'white' }
              : { color: 'var(--text-muted)' }
          }
        >
          {tab.icon}
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={cn(
                'ml-0.5 px-1.5 py-0.5 rounded-full text-xs font-semibold',
                active === tab.id ? 'bg-white/20 text-white' : 'bg-[var(--border)] text-[var(--text-muted)]',
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
