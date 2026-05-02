import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Plus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { LearningStylePicker } from '@/components/features/study/LearningStylePicker'
import { usersApi } from '@/lib/api'
import { useUserStore } from '@/store/userStore'
import { getInitials } from '@/lib/utils'
import type { User, LearningStyle } from '@/types'

const AVATAR_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f59e0b', '#10b981', '#06b6d4', '#3b82f6',
]

interface UserSwitcherModalProps {
  open: boolean
  onClose: () => void
}

export function UserSwitcherModal({ open, onClose }: UserSwitcherModalProps) {
  const { activeUser, setActiveUser } = useUserStore()
  const queryClient = useQueryClient()

  const [showAdd, setShowAdd]     = useState(false)
  const [newName, setNewName]     = useState('')
  const [newColor, setNewColor]   = useState('#6366f1')
  const [newStyle, setNewStyle]   = useState<LearningStyle>('simple')

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: usersApi.list,
    enabled: open,
  })

  const createMutation = useMutation({
    mutationFn: () => usersApi.create(newName.trim(), newStyle, newColor),
    onSuccess: (user: User) => {
      setActiveUser(user)
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success(`Welcome, ${user.name}!`)
      setShowAdd(false)
      setNewName('')
      setNewColor('#6366f1')
      setNewStyle('simple')
      onClose()
    },
    onError: (err: Error) => toast.error(err.message ?? "Couldn't create that profile right now"),
  })

  const handleSelect = (user: User) => {
    if (activeUser?.id === user.id) { onClose(); return }
    setActiveUser(user)
    toast.success(`Switched to ${user.name}`)
    onClose()
  }

  const resetAdd = () => {
    setShowAdd(false)
    setNewName('')
    setNewColor('#6366f1')
    setNewStyle('simple')
  }

  return (
    <Modal
      open={open}
      onClose={() => { resetAdd(); onClose() }}
      title="Switch Student"
      description="Select a profile or add a new one."
      size="md"
    >
      {/* ── Existing users list ── */}
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="animate-spin" size={24} style={{ color: 'var(--primary)' }} />
        </div>
      ) : (
        <div className="space-y-2">
          {users.length === 0 && !showAdd && (
            <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>
              No profiles yet. Create one below.
            </p>
          )}
          {users.map((user) => {
            const isActive = activeUser?.id === user.id
            return (
              <motion.button
                key={user.id}
                layout
                onClick={() => handleSelect(user)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors duration-150 text-left"
                style={{
                  background: isActive ? 'var(--primary-subtle)' : 'var(--bg-elevated)',
                  border: `1.5px solid ${isActive ? 'rgba(79,70,229,0.30)' : 'var(--border)'}`,
                }}
                onMouseEnter={e => {
                  if (!isActive)
                    (e.currentTarget as HTMLElement).style.borderColor = 'rgba(79,70,229,0.28)'
                }}
                onMouseLeave={e => {
                  if (!isActive)
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'
                }}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ background: user.avatar_color ?? '#6366f1' }}
                >
                  {getInitials(user.name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                    {user.name}
                  </p>
                  <p className="text-xs capitalize" style={{ color: 'var(--text-muted)' }}>
                    {user.learning_style} learner
                  </p>
                </div>
                {isActive && (
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--primary)' }}
                  >
                    <Check size={12} className="text-white" strokeWidth={3} />
                  </div>
                )}
              </motion.button>
            )
          })}
        </div>
      )}

      {/* ── Add new student form ── */}
      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div
              className="mt-4 p-5 rounded-2xl"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <p className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                New Student Profile
              </p>

              <Input
                label="Name"
                placeholder="e.g. Alex"
                value={newName}
                onChange={e => setNewName(e.target.value)}
              />

              <p className="text-xs font-medium mt-4 mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                Colour
              </p>
              <div className="flex gap-2.5 flex-wrap mb-4">
                {AVATAR_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewColor(c)}
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200"
                    style={{
                      background: c,
                      boxShadow: newColor === c ? `0 0 0 2px white, 0 0 0 4px ${c}` : 'none',
                      transform: newColor === c ? 'scale(1.18)' : 'scale(1)',
                    }}
                  >
                    {newColor === c && <Check size={11} className="text-white" strokeWidth={3} />}
                  </button>
                ))}
              </div>

              <p className="text-xs font-medium mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                Learning style
              </p>
              <LearningStylePicker value={newStyle} onChange={setNewStyle} compact />

              <div className="flex gap-2 mt-5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={resetAdd}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => createMutation.mutate()}
                  loading={createMutation.isPending}
                  disabled={newName.trim().length < 2}
                  className="flex-1"
                >
                  Create Profile
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Add button ── */}
      {!showAdd && (
        <div className="mt-4">
          <Button
            variant="secondary"
            onClick={() => setShowAdd(true)}
            icon={<Plus size={14} />}
            className="w-full"
          >
            Add New Student
          </Button>
        </div>
      )}
    </Modal>
  )
}
