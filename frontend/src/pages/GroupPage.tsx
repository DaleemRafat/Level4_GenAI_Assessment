import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Users, UserPlus, Trophy } from 'lucide-react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { Leaderboard } from '../components/features/group/Leaderboard'
import { LearningStylePicker, LEARNING_STYLES } from '../components/features/study/LearningStylePicker'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { Skeleton } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/Alert'
import { progressApi, usersApi, documentsApi } from '../lib/api'
import { useUserStore } from '../store/userStore'
import type { User, LearningStyle } from '../types'

export default function GroupPage() {
  const { activeUser, setActiveUser } = useUserStore()
  const queryClient = useQueryClient()

  const [newName, setNewName] = useState('')
  const [newStyle, setNewStyle] = useState<LearningStyle>('simple')
  const [selectedDocId, setSelectedDocId] = useState<string>('')

  // Load all users & documents
  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.list(),
  })

  const { data: documents = [] } = useQuery({
    queryKey: ['documents', activeUser?.id ?? 0],
    queryFn: () => documentsApi.list(activeUser!.id),
    enabled: !!activeUser,
  })

  const { data: leaderboard = [], isLoading: lbLoading } = useQuery({
    queryKey: ['leaderboard', selectedDocId],
    queryFn: () =>
      progressApi.leaderboard(selectedDocId ? Number(selectedDocId) : undefined),
  })

  const createMutation = useMutation({
    mutationFn: () => usersApi.create(newName.trim(), newStyle),
    onSuccess: (created: User) => {
      toast.success(`Profile ready for ${created.name}!`)
      setNewName('')
      setNewStyle('simple')
      setActiveUser(created)
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: () => toast.error("Couldn't create that profile"),
  })

  const handleCreate = () => {
    if (!newName.trim()) return toast.error('Please enter a name first')
    createMutation.mutate()
  }

  const docOptions = documents.map((d: { id: number; title: string }) => ({
    value: String(d.id),
    label: d.title,
  }))

  return (
    <PageWrapper title="Study Group">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left: User management */}
        <div className="flex flex-col gap-5">
          {/* Create new user */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus size={18} className="text-primary" />
              <h2 className="font-semibold text-text-primary">New User</h2>
            </div>
            <div className="flex flex-col gap-3">
              <Input
                label="Display Name"
                placeholder="e.g. Alice"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
              />
              <div>
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Learning Style</p>
                <LearningStylePicker
                  value={newStyle}
                  onChange={setNewStyle}
                  compact
                />
              </div>
              <Button
                variant="primary"
                onClick={handleCreate}
                loading={createMutation.isPending}
                disabled={!newName.trim()}
              >
                Create User
              </Button>
            </div>
          </div>

          {/* User switcher */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Users size={18} className="text-primary" />
              <h2 className="font-semibold text-text-primary">Switch User</h2>
            </div>
            {usersLoading ? (
              <Skeleton lines={4} />
            ) : users.length === 0 ? (
              <p className="text-sm text-text-muted">No profiles yet. Create one above to begin.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {users.map((u: User) => (
                  <motion.button
                    key={u.id}
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => setActiveUser(u)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg border transition-all text-left
                      ${activeUser?.id === u.id
                        ? 'border-primary bg-primary/10 text-text-primary'
                        : 'border-border hover:border-primary/40 text-text-secondary bg-bg-elevated'}`}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white"
                        style={{ backgroundColor: stringToColor(u.name) }}
                      >
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium">{u.name}</span>
                    </div>
                    {(() => {
                      const s = LEARNING_STYLES.find(ls => ls.id === u.learning_style)
                      if (!s) return null
                      return (
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold shrink-0"
                          style={{ background: s.color + '20', color: s.color }}
                        >
                          {s.emoji} {s.label}
                        </span>
                      )
                    })()}
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Leaderboard */}
        <div className="xl:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Trophy size={18} className="text-warning" />
              <h2 className="font-semibold text-text-primary">Leaderboard</h2>
            </div>
            <div className="w-56">
              <Select
                options={[{ value: '', label: 'All materials' }, ...docOptions]}
                value={selectedDocId}
                onChange={setSelectedDocId}
              />
            </div>
          </div>

          {lbLoading ? (
            <Skeleton lines={6} />
          ) : leaderboard.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No leaderboard data yet"
              description="Once quizzes are completed, scores will appear here."
            />
          ) : (
            <Leaderboard entries={leaderboard} currentUserId={activeUser?.id} />
          )}
        </div>
      </div>
    </PageWrapper>
  )
}

/** Deterministic color from a string */
function stringToColor(str: string): string {
  const colors = [
    '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#3b82f6', '#ef4444', '#06b6d4',
  ]
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash)
  return colors[Math.abs(hash) % colors.length]
}
