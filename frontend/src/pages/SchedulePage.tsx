import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  Calendar, Sparkles, BookOpen, ListChecks, Pencil,
  Save, X, RotateCcw, ChevronDown,
} from 'lucide-react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { ReviewQueue } from '../components/features/schedule/ReviewQueue'
import { StudyScheduleView } from '../components/features/schedule/StudySchedule'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/Alert'
import { scheduleApi, documentsApi, conceptsApi } from '../lib/api'
import { useUserStore } from '../store/userStore'
import type { StudySchedule } from '../types'

// ─── helpers ──────────────────────────────────────────────────────────────

type ScopeMode = 'document' | 'concepts'

function overallProgress(schedule: StudySchedule) {
  let total = 0
  let done = 0
  for (const day of schedule.days) {
    total += day.tasks.length
    done += day.tasks.filter(t => t.completed).length
  }
  return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 }
}

// ─── component ────────────────────────────────────────────────────────────

export default function SchedulePage() {
  const { activeUser } = useUserStore()
  const queryClient = useQueryClient()

  const userId = activeUser?.id ?? 0

  // ─── generator form state ───
  const [selectedDocId, setSelectedDocId] = useState('')
  const [scopeMode, setScopeMode] = useState<ScopeMode>('document')
  const [selectedConcepts, setSelectedConcepts] = useState<Set<number>>(new Set())
  const [deadline, setDeadline] = useState('')
  const [hoursPerDay, setHoursPerDay] = useState('2')

  // ─── edit mode state ────────
  const [editMode, setEditMode] = useState(false)
  const [editSchedule, setEditSchedule] = useState<StudySchedule | null>(null)

  const today = new Date().toISOString().slice(0, 10)

  // ─── queries ────────────────
  const { data: docs = [] } = useQuery({
    queryKey: ['documents', userId],
    queryFn: () => documentsApi.list(userId),
    enabled: userId > 0,
  })

  const { data: conceptList = [], isLoading: conceptsLoading } = useQuery({
    queryKey: ['concepts', selectedDocId],
    queryFn: () => conceptsApi.list(Number(selectedDocId), userId),
    enabled: scopeMode === 'concepts' && !!selectedDocId,
  })

  const { data: reviewQueue = [], isLoading: queueLoading } = useQuery({
    queryKey: ['schedule', 'queue', userId],
    queryFn: () => scheduleApi.reviewQueue(userId),
    enabled: userId > 0,
  })

  const { data: latestRaw, isLoading: scheduleLoading } = useQuery({
    queryKey: ['schedule', 'latest', userId],
    queryFn: () => scheduleApi.latest(userId),
    enabled: userId > 0,
  })

  const latestSchedule: StudySchedule | null = useMemo(() => {
    if (!latestRaw || 'schedule' in latestRaw) return null
    return latestRaw as StudySchedule
  }, [latestRaw])

  const progress = useMemo(
    () => (latestSchedule ? overallProgress(latestSchedule) : null),
    [latestSchedule],
  )

  // ─── mutations ──────────────
  const generateMutation = useMutation({
    mutationFn: () => {
      const docIds = selectedDocId ? [Number(selectedDocId)] : []
      const cids = scopeMode === 'concepts' && selectedConcepts.size > 0
        ? Array.from(selectedConcepts)
        : undefined
      return scheduleApi.generate(userId, docIds, deadline, Number(hoursPerDay), cids)
    },
    onSuccess: () => {
      toast.success('Plan ready! Your schedule is generated ✅')
      setEditMode(false)
      setEditSchedule(null)
      queryClient.invalidateQueries({ queryKey: ['schedule', 'latest', userId] })
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail
      if (detail) {
        toast.error(detail, { duration: 6000 })
      } else {
        toast.error("Couldn't generate a schedule right now")
      }
    },
  })

  const completeTaskMutation = useMutation({
    mutationFn: ({ dayIndex, taskIndex, completed }: { dayIndex: number; taskIndex: number; completed: boolean }) =>
      scheduleApi.completeTask(latestSchedule!.schedule_id!, dayIndex, taskIndex, completed),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['schedule', 'latest', userId] }),
    onError: () => toast.error("Couldn't update that task"),
  })

  const saveEditMutation = useMutation({
    mutationFn: () =>
      scheduleApi.updateSchedule(editSchedule!.schedule_id!, editSchedule!),
    onSuccess: () => {
      toast.success('Changes saved to your study plan')
      setEditMode(false)
      setEditSchedule(null)
      queryClient.invalidateQueries({ queryKey: ['schedule', 'latest', userId] })
    },
    onError: () => toast.error("Couldn't save those edits"),
  })

  // ─── edit helpers ───────────
  function enterEditMode() {
    if (!latestSchedule) return
    setEditSchedule(JSON.parse(JSON.stringify(latestSchedule)))  // deep copy
    setEditMode(true)
  }

  function cancelEdit() {
    setEditMode(false)
    setEditSchedule(null)
  }

  function handleUpdateDuration(dayIdx: number, taskIdx: number, mins: number) {
    if (!editSchedule) return
    const s = JSON.parse(JSON.stringify(editSchedule)) as StudySchedule
    s.days[dayIdx].tasks[taskIdx].duration_mins = mins
    s.days[dayIdx].total_duration_mins = s.days[dayIdx].tasks.reduce(
      (sum, t) => sum + (t.duration_mins || 0), 0,
    )
    setEditSchedule(s)
  }

  function handleDeleteTask(dayIdx: number, taskIdx: number) {
    if (!editSchedule) return
    const s = JSON.parse(JSON.stringify(editSchedule)) as StudySchedule
    s.days[dayIdx].tasks.splice(taskIdx, 1)
    s.days[dayIdx].total_duration_mins = s.days[dayIdx].tasks.reduce(
      (sum, t) => sum + (t.duration_mins || 0), 0,
    )
    setEditSchedule(s)
  }

  // ─── concept toggle helpers ─
  function toggleConcept(id: number) {
    setSelectedConcepts(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function toggleAllConcepts() {
    if (selectedConcepts.size === conceptList.length) {
      setSelectedConcepts(new Set())
    } else {
      setSelectedConcepts(new Set(conceptList.map(c => c.id)))
    }
  }

  const displaySchedule = editMode ? editSchedule : latestSchedule

  // ─── render ─────────────────
  return (
    <PageWrapper title="Study Schedule">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── Left panel ─────────────────────────────────── */}
        <div className="flex flex-col gap-5">

          {/* Generator card */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-5">
              <Sparkles size={17} className="text-primary" />
              <h2 className="font-semibold text-text-primary">Generate Schedule</h2>
            </div>

            {/* Document selector */}
            <div className="flex flex-col gap-1 mb-4">
              <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Document (optional)
              </label>
              <div className="relative">
                <select
                  value={selectedDocId}
                  onChange={e => {
                    setSelectedDocId(e.target.value)
                    setSelectedConcepts(new Set())
                    setScopeMode('document')
                  }}
                  className="w-full text-sm px-3 py-2 rounded-xl pr-8 appearance-none"
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="">All documents</option>
                  {docs.map(d => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>

            {/* Scope mode — only when a doc is chosen */}
            {selectedDocId && (
              <div className="mb-4">
                <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--text-secondary)' }}>
                  Cover
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['document', 'concepts'] as ScopeMode[]).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setScopeMode(mode)}
                      className="flex flex-col items-center gap-1 py-3 px-2 rounded-xl text-center transition-all"
                      style={{
                        border: `2px solid ${scopeMode === mode ? 'var(--primary)' : 'var(--border)'}`,
                        background: scopeMode === mode ? 'var(--primary-subtle)' : 'var(--bg-elevated)',
                        color: scopeMode === mode ? 'var(--primary)' : 'var(--text-muted)',
                      }}
                    >
                      {mode === 'document'
                        ? <BookOpen size={16} />
                        : <ListChecks size={16} />
                      }
                      <span className="text-xs font-medium">
                        {mode === 'document' ? 'Full Document' : 'Select Concepts'}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Concept checklist */}
                <AnimatePresence>
                  {scopeMode === 'concepts' && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3">
                        {conceptsLoading ? (
                          <Skeleton lines={4} />
                        ) : (
                          <>
                            <button
                              onClick={toggleAllConcepts}
                              className="text-xs mb-2 underline"
                              style={{ color: 'var(--primary)' }}
                            >
                              {selectedConcepts.size === conceptList.length ? 'Deselect all' : 'Select all'}
                            </button>
                            <div
                              className="max-h-44 overflow-y-auto flex flex-col gap-1 pr-1"
                              style={{ scrollbarWidth: 'thin' }}
                            >
                              {conceptList.map(c => (
                                <label
                                  key={c.id}
                                  className="flex items-center gap-2 py-1.5 px-2 rounded-lg cursor-pointer"
                                  style={{
                                    background: selectedConcepts.has(c.id)
                                      ? 'var(--primary-subtle)'
                                      : 'transparent',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedConcepts.has(c.id)}
                                    onChange={() => toggleConcept(c.id)}
                                    className="accent-primary"
                                  />
                                  <span className="text-xs text-text-primary truncate">{c.name}</span>
                                </label>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Deadline + hours */}
            <div className="flex flex-col gap-3 mb-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Target date <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
                </label>
                <input
                  type="date"
                  value={deadline}
                  min={today}
                  onChange={e => setDeadline(e.target.value)}
                  className="text-sm px-3 py-2 rounded-xl"
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)',
                  }}
                />
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Defaults to 14 days from today
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Hours per day
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.5}
                  value={hoursPerDay}
                  onChange={e => setHoursPerDay(e.target.value)}
                  className="text-sm px-3 py-2 rounded-xl"
                  style={{
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>

            <Button
              variant="primary"
              className="w-full"
              onClick={() => {
                if (!activeUser) return toast.error('Select a user first')
                generateMutation.mutate()
              }}
              loading={generateMutation.isPending}
            >
              <Calendar size={14} className="mr-2" />
              {latestSchedule ? 'Regenerate Schedule' : 'Generate Schedule'}
            </Button>
          </div>

          {/* Review queue */}
          <div className="card p-5">
            <h2 className="font-semibold text-text-primary mb-4 flex items-center gap-2">
              <span className="text-primary">⚡</span> Due for Review
              {reviewQueue.length > 0 && (
                <span
                  className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{ background: 'var(--danger-subtle)', color: 'var(--danger)' }}
                >
                  {reviewQueue.length}
                </span>
              )}
            </h2>
            {queueLoading ? (
              <Skeleton lines={4} />
            ) : reviewQueue.length === 0 ? (
              <p className="text-sm text-center py-4" style={{ color: 'var(--text-muted)' }}>
                Great work - nothing is due for review right now.
              </p>
            ) : (
              <ReviewQueue items={reviewQueue} />
            )}
          </div>
        </div>

        {/* ── Right panel ────────────────────────────────── */}
        <div className="xl:col-span-2 card p-5">

          {/* Header row */}
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-text-primary">Your Schedule</h2>

            {latestSchedule && !editMode && (
              <div className="flex items-center gap-2">
                {/* Overall progress */}
                {progress && (
                  <div className="flex items-center gap-3 mr-2">
                    <div className="w-32 h-2 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${progress.pct}%`,
                          background: progress.pct === 100 ? 'var(--success)' : 'var(--primary)',
                        }}
                      />
                    </div>
                    <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      {progress.done}/{progress.total} tasks
                    </span>
                  </div>
                )}
                <Button size="sm" variant="ghost" onClick={enterEditMode}>
                  <Pencil size={13} className="mr-1" /> Edit Plan
                </Button>
              </div>
            )}

            {editMode && (
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={cancelEdit}>
                  <X size={13} className="mr-1" /> Cancel
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => saveEditMutation.mutate()}
                  loading={saveEditMutation.isPending}
                >
                  <Save size={13} className="mr-1" /> Save Changes
                </Button>
              </div>
            )}
          </div>

          {/* Schedule metadata bar */}
          {latestSchedule && !editMode && (
            <div
              className="flex flex-wrap gap-4 text-xs px-4 py-2.5 rounded-xl mb-4"
              style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
            >
              <span>📅 Generated {new Date(latestSchedule.generated_at + 'T12:00:00').toLocaleDateString()}</span>
              <span>🎯 Deadline {new Date(latestSchedule.deadline + 'T12:00:00').toLocaleDateString()}</span>
              <span>⏱ {latestSchedule.daily_hours}h/day</span>
              <span>📆 {latestSchedule.total_days} days</span>
              {progress && progress.pct === 100 && (
                <span className="font-semibold" style={{ color: 'var(--success)' }}>🎉 Complete!</span>
              )}
            </div>
          )}

          {/* Edit mode banner */}
          {editMode && (
            <div
              className="flex items-center gap-2 text-xs px-4 py-2.5 rounded-xl mb-4"
              style={{ background: 'var(--warning-subtle)', color: 'var(--warning)' }}
            >
              <Pencil size={13} />
              <span>Edit mode — adjust durations or remove tasks, then save.</span>
            </div>
          )}

          {/* Content */}
          {scheduleLoading ? (
            <Skeleton lines={10} />
          ) : !displaySchedule ? (
            <EmptyState
              icon={Calendar}
              title="No schedule yet"
              description="Use the generator on the left and I'll build a day-by-day plan from your weak concepts and review queue."
            />
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <StudyScheduleView
                schedule={displaySchedule}
                editMode={editMode}
                onCompleteTask={(dayIdx, taskIdx, completed) => {
                  if (!latestSchedule?.schedule_id) return
                  completeTaskMutation.mutate({ dayIndex: dayIdx, taskIndex: taskIdx, completed })
                }}
                onUpdateTaskDuration={handleUpdateDuration}
                onDeleteTask={handleDeleteTask}
              />
            </motion.div>
          )}
        </div>

      </div>
    </PageWrapper>
  )
}

