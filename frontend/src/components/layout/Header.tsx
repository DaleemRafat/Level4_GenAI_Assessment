import { Sun, Moon } from 'lucide-react'
import { useUserStore } from '@/store/userStore'
import { useStudyStore } from '@/store/studyStore'

interface HeaderProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { theme, toggleTheme } = useUserStore()
  const { activeDocument } = useStudyStore()

  return (
    <header
      className="flex items-center justify-between px-8 py-0 shrink-0"
      style={{
        background: 'var(--bg-sidebar)',
        borderBottom: '1px solid var(--border)',
        minHeight: 68,
      }}
    >
      {/* Left — page title + breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <h1 className="text-base font-bold tracking-tight shrink-0" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h1>
        {activeDocument && (
          <>
            <span className="text-xs font-medium px-1" style={{ color: 'var(--border-subtle)' }}>›</span>
            <span
              className="text-sm font-medium truncate max-w-[220px] px-2.5 py-0.5 rounded-full"
              style={{
                color: 'var(--primary)',
                background: 'var(--primary-subtle)',
                border: '1px solid rgba(79,70,229,0.15)',
              }}
            >
              {activeDocument.title}
            </span>
          </>
        )}
        {subtitle && (
          <p className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>{subtitle}</p>
        )}
      </div>

      {/* Right — actions + theme toggle */}
      <div className="flex items-center gap-2 shrink-0 ml-4">
        {actions}

        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200"
          style={{ color: 'var(--text-muted)', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--primary-subtle)'
            ;(e.currentTarget as HTMLElement).style.color = 'var(--primary)'
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'
            ;(e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
          }}
          aria-label="Toggle theme"
          title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  )
}
