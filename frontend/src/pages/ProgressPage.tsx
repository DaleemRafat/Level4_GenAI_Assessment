import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { TrendingUp, BookOpen, Target, AlertTriangle, CheckCircle2, Circle, Award } from 'lucide-react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { ScoreTrendChart, MasteryDistChart } from '../components/features/progress/ScoreTrendChart'
import { WeakConceptsPanel } from '../components/features/progress/WeakConceptsPanel'
import { Card, CardHeader, CardTitle } from '../components/ui/Card'
import { Select } from '../components/ui/Select'
import { Skeleton } from '../components/ui/Skeleton'
import { ProgressBar, ProgressRing } from '../components/ui/Progress'
import { progressApi, documentsApi } from '../lib/api'
import { useUserStore } from '../store/userStore'
import { masteryColor, formatScore } from '../lib/utils'
import type { ConceptMastery } from '../types'

interface StatCardProps {
  icon: React.ElementType
  label: string
  value: string | number
  sub?: string
  color?: string
}

function StatCard({ icon: Icon, label, value, sub, color = 'text-primary' }: StatCardProps) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-current/10 ${color}`}>
        <Icon size={22} className="text-inherit" />
      </div>
      <div>
        <p className="text-xs text-text-muted">{label}</p>
        <p className="text-2xl font-bold text-text-primary">{value}</p>
        {sub && <p className="text-xs text-text-muted mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

export default function ProgressPage() {
  const { activeUser } = useUserStore()
  const [selectedDocId, setSelectedDocId] = useState<string>('')

  const userId = activeUser?.id ?? 0

  const { data: documents = [] } = useQuery({
    queryKey: ['documents', userId],
    queryFn: () => documentsApi.list(userId),
    enabled: userId > 0,
  })

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['progress', 'summary', userId],
    queryFn: () => progressApi.summary(userId),
    enabled: userId > 0,
  })

  const { data: scoreTrend = [], isLoading: trendLoading } = useQuery({
    queryKey: ['progress', 'trend', userId],
    queryFn: () => progressApi.scoreTrend(userId),
    enabled: userId > 0,
  })

  const { data: masteryData = [], isLoading: masteryLoading } = useQuery({
    queryKey: ['progress', 'mastery', userId, selectedDocId],
    queryFn: () => progressApi.mastery(userId, selectedDocId ? Number(selectedDocId) : undefined),
    enabled: userId > 0,
  })

  const { data: weakConcepts = [], isLoading: weakLoading } = useQuery({
    queryKey: ['progress', 'weak', userId],
    queryFn: () => progressApi.weakConcepts(userId),
    enabled: userId > 0,
  })

  const docOptions = documents.map((d: { id: number; title: string }) => ({
    value: String(d.id),
    label: d.title,
  }))

  const avgMastery = masteryData.length
    ? masteryData.reduce((sum: number, m: { mastery_score: number }) => sum + m.mastery_score, 0) /
      masteryData.length
    : 0

  return (
    <PageWrapper title="My Progress">
      {/* Filter bar */}
      <div className="flex items-center gap-3 mb-6">
        <span className="text-sm text-text-muted">Filter by document:</span>
        <div className="w-64">
          <Select
            options={[{ value: '', label: 'All documents' }, ...docOptions]}
            value={selectedDocId}
            onChange={setSelectedDocId}
          />
        </div>
      </div>

      {/* Stat cards */}
      {summaryLoading ? (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => <Skeleton key={i} lines={3} className="h-24" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <StatCard
            icon={BookOpen}
            label="Sessions Completed"
            value={summary?.total_sessions ?? 0}
            color="text-primary"
          />
          <StatCard
            icon={TrendingUp}
            label="Average Score"
            value={summary?.avg_score_pct != null ? `${summary.avg_score_pct}%` : '—'}
            sub={summary?.total_sessions ? `over ${summary.total_sessions} sessions` : undefined}
            color="text-success"
          />
          <StatCard
            icon={Target}
            label="Concepts Mastered"
            value={summary?.mastered_count ?? 0}
            sub={summary?.total_concepts ? `of ${summary.total_concepts} concepts` : undefined}
            color="text-warning"
          />
          <StatCard
            icon={AlertTriangle}
            label="Needs Review"
            value={summary?.weak_count ?? 0}
            sub="concepts below 40%"
            color="text-danger"
          />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Score trend + mastery dist + concept table */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          <div className="card p-5">
            <CardHeader className="mb-4 p-0 border-none">
              <CardTitle>Score Trend</CardTitle>
            </CardHeader>
            {trendLoading ? (
              <Skeleton lines={6} className="h-48" />
            ) : (
              <ScoreTrendChart data={scoreTrend} />
            )}
          </div>

          {/* Concept Mastery Table */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <Award size={16} className="text-primary" />
                Concept Mastery
              </h3>
              {masteryData.length > 0 && (
                <span className="text-xs text-text-muted">
                  {masteryData.filter((m: ConceptMastery) => m.mastery_score >= 0.8).length} / {masteryData.length} mastered
                </span>
              )}
            </div>
            {masteryLoading ? (
              <div className="space-y-3">{[...Array(5)].map((_,i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : masteryData.length === 0 ? (
              <p className="text-sm text-text-muted py-6 text-center">No concepts tracked yet. Study a few topics first and your progress will show up here.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {[...masteryData].sort((a: ConceptMastery, b: ConceptMastery) => b.mastery_score - a.mastery_score).map((m: ConceptMastery) => {
                  const pct = Math.round(m.mastery_score * 100)
                  const isMastered = m.mastery_score >= 0.8
                  const labelColors: Record<string, string> = {
                    mastered:  '#10b981',
                    improving: '#6366f1',
                    learning:  '#f59e0b',
                    weak:      '#ef4444',
                  }
                  return (
                    <div key={m.concept_id}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl"
                      style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
                    >
                      {/* Status icon */}
                      {isMastered
                        ? <CheckCircle2 size={16} className="shrink-0" style={{ color: '#10b981' }} />
                        : <Circle size={16} className="shrink-0" style={{ color: 'var(--text-muted)', opacity: 0.4 }} />
                      }

                      {/* Name + bar */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className={`text-sm font-medium truncate ${ isMastered ? 'line-through opacity-60' : '' }`}
                            style={{ color: 'var(--text-primary)' }}>
                            {m.concept_name}
                          </p>
                          <span className="text-xs font-semibold tabular-nums ml-2 shrink-0"
                            style={{ color: labelColors[m.mastery_label] ?? 'var(--text-muted)' }}>
                            {pct}%
                          </span>
                        </div>
                        <ProgressBar value={m.mastery_score} size="sm" />
                      </div>

                      {/* Label badge */}
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0"
                        style={{
                          background: `${labelColors[m.mastery_label] ?? '#6366f1'}22`,
                          color: labelColors[m.mastery_label] ?? '#6366f1',
                        }}>
                        {m.mastery_label}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          {/* Overall mastery ring */}
          <div className="card p-5 flex flex-col items-center gap-3">
            <h3 className="text-sm font-medium text-text-muted self-start">Overall Mastery</h3>
            {masteryLoading ? (
              <Skeleton lines={3} />
            ) : (
              <>
                <ProgressRing
                  value={avgMastery}
                  size={120}
                  strokeWidth={10}
                  color={masteryColor(avgMastery)}
                />
                <p className="text-xs text-text-muted text-center">
                  Across {masteryData.length} concept{masteryData.length !== 1 ? 's' : ''}
                </p>
              </>
            )}
          </div>

          {/* Mastery distribution */}
          <div className="card p-5">
            <h3 className="text-sm font-medium text-text-muted mb-4">Distribution</h3>
            {masteryLoading ? (
              <Skeleton className="h-32" />
            ) : (
              <MasteryDistChart data={masteryData} />
            )}
          </div>

          {/* Weak concepts */}
          <div className="card p-5 flex-1">
            <h3 className="text-sm font-medium text-text-muted mb-3">Needs Attention</h3>
            {weakLoading ? (
              <Skeleton lines={5} />
            ) : (
              <WeakConceptsPanel concepts={weakConcepts} />
            )}
          </div>
        </div>
      </div>
    </PageWrapper>
  )
}
