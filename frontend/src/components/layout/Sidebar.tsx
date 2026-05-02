import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BookOpen, Brain, HelpCircle, BarChart2,
  CalendarDays, Users, ChevronLeft, ChevronRight,
  GraduationCap, ChevronDown,
} from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { useStudyStore } from '@/store/studyStore'
import { useUserStore } from '@/store/userStore'
import { getInitials } from '@/lib/utils'
import { UserSwitcherModal } from '@/components/features/users/UserSwitcherModal'

const NAV_ITEMS = [
  { to: '/materials', icon: BookOpen,     label: 'Materials',  desc: 'Upload & manage' },
  { to: '/study',     icon: Brain,        label: 'Study',      desc: 'Concepts & chat' },
  { to: '/quiz',      icon: HelpCircle,   label: 'Quiz',       desc: 'Practice & test' },
  { to: '/progress',  icon: BarChart2,    label: 'Progress',   desc: 'Track mastery' },
  { to: '/schedule',  icon: CalendarDays, label: 'Schedule',   desc: 'Review planner' },
  { to: '/group',     icon: Users,        label: 'Study Group',desc: 'Collaborate' },
] as const

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useStudyStore()
  const { activeUser } = useUserStore()
  const location = useLocation()
  const [switcherOpen, setSwitcherOpen] = useState(false)

  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 72 : 248 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="relative flex flex-col h-full shrink-0 overflow-hidden"
      style={{
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border)',
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Brand logo */}
      <div className="flex items-center gap-3 px-4 py-5 shrink-0" style={{ minHeight: 68 }}>
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, #818cf8 100%)',
            boxShadow: '0 2px 8px rgba(79,70,229,0.35)',
          }}
        >
          <GraduationCap size={20} className="text-white" />
        </div>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden"
            >
              <p className="text-sm font-bold leading-tight tracking-tight" style={{ color: 'var(--text-primary)' }}>
                Study Buddy
              </p>
              <p className="text-xs font-medium" style={{ color: 'var(--primary)' }}>Your Study Coach</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Divider */}
      <div className="mx-3 mb-3 h-px" style={{ background: 'var(--border)' }} />

      {/* Nav */}
      <nav className="flex-1 px-2 pb-2 space-y-0.5 overflow-y-auto overflow-x-hidden">
        {NAV_ITEMS.map(({ to, icon: Icon, label, desc }) => {
          const active = location.pathname.startsWith(to)
          return (
            <NavLink
              key={to}
              to={to}
              title={sidebarCollapsed ? label : undefined}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative select-none',
              )}
              style={active
                ? {
                    background: 'var(--primary-subtle)',
                    color: 'var(--primary)',
                    boxShadow: 'inset 0 0 0 1px rgba(79,70,229,0.15)',
                  }
                : { color: 'var(--text-muted)' }
              }
              onMouseEnter={e => {
                if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'
              }}
              onMouseLeave={e => {
                if (!active) (e.currentTarget as HTMLElement).style.background = ''
              }}
            >
              {/* Active left accent pill */}
              {active && (
                <span
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full"
                  style={{ background: 'var(--primary)' }}
                />
              )}
              <Icon size={17} className="shrink-0" />
              <AnimatePresence>
                {!sidebarCollapsed && (
                  <motion.div
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -6 }}
                    transition={{ duration: 0.12 }}
                    className="overflow-hidden min-w-0"
                  >
                    <p className="text-sm font-medium leading-tight truncate">
                      {label}
                    </p>
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)', opacity: active ? 0.8 : 1 }}>{desc}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </NavLink>
          )
        })}
      </nav>

      {/* Divider */}
      <div className="mx-3 mt-1 mb-3 h-px" style={{ background: 'var(--border)' }} />

      {/* User chip — click to switch/add user */}
      <button
        onClick={() => setSwitcherOpen(true)}
        className="mx-2 mb-4 rounded-xl transition-all duration-150 text-left w-[calc(100%-16px)] group"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(79,70,229,0.30)'
          ;(e.currentTarget as HTMLElement).style.background = 'var(--primary-subtle)'
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'
          ;(e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)'
        }}
        title={sidebarCollapsed ? (activeUser?.name ?? 'Select student') : undefined}
      >
        {activeUser ? (
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ background: activeUser.avatar_color ?? 'var(--primary)' }}
            >
              {getInitials(activeUser.name)}
            </div>
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 min-w-0 overflow-hidden"
                >
                  <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {activeUser.name}
                  </p>
                  <p className="text-xs capitalize" style={{ color: 'var(--primary)' }}>
                    {activeUser.learning_style}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
            {!sidebarCollapsed && (
              <ChevronDown size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            )}
          </div>
        ) : (
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
            >
              <Users size={14} />
            </div>
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 overflow-hidden"
                >
                  <p className="text-xs font-semibold" style={{ color: 'var(--primary)' }}>
                    Select student
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Click to get started
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </button>

      {!sidebarCollapsed && (
        <p
          className="text-[10px] px-4 pb-3 -mt-1"
          style={{ color: 'var(--text-muted)' }}
        >
          Made by Daleem Rafat
        </p>
      )}

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-16 w-6 h-6 rounded-full flex items-center justify-center z-10 transition-all duration-200 hover:scale-110"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          color: 'var(--text-secondary)',
          boxShadow: 'var(--shadow-sm)',
        }}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {sidebarCollapsed ? <ChevronRight size={11} /> : <ChevronLeft size={11} />}
      </button>

      {/* User switcher modal */}
      <UserSwitcherModal open={switcherOpen} onClose={() => setSwitcherOpen(false)} />
    </motion.aside>
  )
}
