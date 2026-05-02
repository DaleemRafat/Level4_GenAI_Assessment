import { motion } from 'framer-motion'
import { Clock, Lightbulb, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import type { StudySchedule, ScheduleTask } from '@/types'
import { taskTypeIcon } from '@/lib/utils'

const TASK_COLORS: Record<string, string> = {
  learn:    '#6366f1',
  review:   '#f59e0b',
  quiz:     '#10b981',
  practice: '#8b5cf6',
}

interface TaskRowProps {
  task: ScheduleTask
  dayIndex: number
  taskIndex: number
  editMode?: boolean
  onComplete?: (dayIndex: number, taskIndex: number, completed: boolean) => void
  onUpdateDuration?: (dayIndex: number, taskIndex: number, mins: number) => void
  onDelete?: (dayIndex: number, taskIndex: number) => void
}

function TaskRow({ task, dayIndex, taskIndex, editMode, onComplete, onUpdateDuration, onDelete }: TaskRowProps) {
  const color = TASK_COLORS[task.type] ?? '#6366f1'
  return (
    <div
      className="flex items-start gap-3 py-2.5"
      style={{ opacity: task.completed ? 0.55 : 1, transition: 'opacity 0.2s' }}
    >
      {/* Completion checkbox */}
      {!editMode && (
        <button
          className="mt-0.5 shrink-0 w-5 h-5 rounded flex items-center justify-center border-2 transition-colors"
          style={{
            borderColor: task.completed ? 'var(--success)' : 'var(--border)',
            background: task.completed ? 'var(--success)' : 'transparent',
          }}
          onClick={() => onComplete?.(dayIndex, taskIndex, !task.completed)}
          title={task.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {task.completed && (
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M1.5 5L4 7.5L8.5 2.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>
      )}

      <span className="text-base shrink-0 mt-0.5">{taskTypeIcon(task.type)}</span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold" style={{ color }}>
            {task.type.toUpperCase()}
          </span>
          <span
            className="text-sm font-medium truncate"
            style={{
              color: 'var(--text-primary)',
              textDecoration: task.completed ? 'line-through' : 'none',
            }}
          >
            {task.concept}
          </span>
          {editMode ? (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={5}
                max={240}
                step={5}
                value={task.duration_mins}
                onChange={e => onUpdateDuration?.(dayIndex, taskIndex, Number(e.target.value))}
                className="w-16 text-xs px-2 py-0.5 rounded border"
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                }}
              />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>min</span>
            </div>
          ) : (
            <Badge variant="muted">
              <Clock size={9} className="mr-0.5" />
              {task.duration_mins} min
            </Badge>
          )}
        </div>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{task.description}</p>
      </div>

      {editMode && (
        <button
          onClick={() => onDelete?.(dayIndex, taskIndex)}
          className="shrink-0 p-1 rounded hover:bg-red-500/10 transition-colors"
          style={{ color: 'var(--danger)' }}
          title="Remove task"
        >
          <Trash2 size={14} />
        </button>
      )}
    </div>
  )
}

interface StudyScheduleViewProps {
  schedule: StudySchedule
  editMode?: boolean
  onCompleteTask?: (dayIndex: number, taskIndex: number, completed: boolean) => void
  onUpdateTaskDuration?: (dayIndex: number, taskIndex: number, mins: number) => void
  onDeleteTask?: (dayIndex: number, taskIndex: number) => void
}

export function StudyScheduleView({
  schedule,
  editMode = false,
  onCompleteTask,
  onUpdateTaskDuration,
  onDeleteTask,
}: StudyScheduleViewProps) {
  return (
    <div className="space-y-3">
      {schedule.days.map((day, dayIdx) => {
        const total = day.tasks.length
        const done = day.tasks.filter(t => t.completed).length
        const pct = total > 0 ? Math.round((done / total) * 100) : 0

        return (
          <motion.div
            key={day.day}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: dayIdx * 0.05 }}
            className="rounded-2xl overflow-hidden"
            style={{ border: '1px solid var(--border)' }}
          >
            {/* Day header */}
            <div
              className="flex items-center justify-between px-5 py-3"
              style={{ background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border)' }}
            >
              <div>
                <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>DAY {day.day}</span>
                <span className="text-xs ml-2" style={{ color: 'var(--text-muted)' }}>
                  {new Date(day.date + 'T12:00:00').toLocaleDateString('en-US', {
                    weekday: 'short', month: 'short', day: 'numeric',
                  })}
                </span>
                <p className="text-sm font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {day.focus_area}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="muted">
                    <Clock size={10} />
                    {day.total_duration_mins} min
                  </Badge>
                  <Badge variant={done === total && total > 0 ? 'success' : 'muted'}>
                    {done}/{total}
                  </Badge>
                </div>
                {/* Progress bar */}
                <div className="w-28 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      background: pct === 100 ? 'var(--success)' : 'var(--primary)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Tasks */}
            <div
              className="px-5 divide-y"
              style={{ background: 'var(--bg-card)' } as React.CSSProperties}
            >
              {day.tasks.map((task, taskIdx) => (
                <TaskRow
                  key={taskIdx}
                  task={task}
                  dayIndex={dayIdx}
                  taskIndex={taskIdx}
                  editMode={editMode}
                  onComplete={onCompleteTask}
                  onUpdateDuration={onUpdateTaskDuration}
                  onDelete={onDeleteTask}
                />
              ))}
            </div>

            {/* Tip */}
            {day.tip && (
              <div
                className="flex gap-2 px-5 py-3"
                style={{ background: 'var(--primary-subtle)', borderTop: '1px solid var(--border)' }}
              >
                <Lightbulb size={14} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: 2 }} />
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{day.tip}</p>
              </div>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}

