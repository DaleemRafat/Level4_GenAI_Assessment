import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area,
} from 'recharts'
import type { ScoreTrendPoint, ConceptMastery } from '@/types'
import { formatDate } from '@/lib/utils'

// ─── Score trend line chart ────────────────────────────────────────────────

interface ScoreTrendChartProps {
  data: ScoreTrendPoint[]
}

export function ScoreTrendChart({ data }: ScoreTrendChartProps) {
  const chartData = data.map(d => ({
    date: formatDate(d.started_at),
    score: Math.round(d.score * 100),
    document: d.document_title,
  }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
        <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false}
          tickFormatter={v => `${v}%`} />
        <Tooltip
          contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }}
          labelStyle={{ color: 'var(--text-secondary)' }}
          itemStyle={{ color: 'var(--primary)' }}
          formatter={(v: number) => [`${v}%`, 'Score']}
        />
        <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5}
          fill="url(#scoreGrad)" dot={{ fill: '#6366f1', r: 3 }} activeDot={{ r: 5 }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// ─── Mastery distribution bar chart ───────────────────────────────────────

interface MasteryDistChartProps {
  data: ConceptMastery[]
}

const MASTERY_COLORS: Record<string, string> = {
  mastered:  '#10b981',
  improving: '#6366f1',
  learning:  '#f59e0b',
  weak:      '#ef4444',
}

export function MasteryDistChart({ data }: MasteryDistChartProps) {
  const counts: Record<string, number> = { weak: 0, learning: 0, improving: 0, mastered: 0 }
  data.forEach(d => { counts[d.mastery_label] = (counts[d.mastery_label] ?? 0) + 1 })

  const chartData = Object.entries(counts).map(([label, count]) => ({
    label: label.charAt(0).toUpperCase() + label.slice(1),
    count,
    fill: MASTERY_COLORS[label],
  }))

  return (
    <div className="flex items-end gap-3 h-32">
      {chartData.map(item => (
        <div key={item.label} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-xs font-bold tabular-nums" style={{ color: item.fill }}>{item.count}</span>
          <div
            className="w-full rounded-t-md transition-all duration-700"
            style={{
              height: `${Math.max(8, (item.count / Math.max(...Object.values(counts), 1)) * 96)}px`,
              background: item.fill,
              opacity: item.count === 0 ? 0.2 : 1,
            }}
          />
          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{item.label}</span>
        </div>
      ))}
    </div>
  )
}
