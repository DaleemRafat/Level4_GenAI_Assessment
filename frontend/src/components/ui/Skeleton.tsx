import { cn } from '@/lib/utils'

interface SkeletonProps {
  className?: string
  lines?: number
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-xl', className)} />
}

export function SkeletonCard({ lines = 3 }: SkeletonProps) {
  return (
    <div className="card animate-pulse">
      <Skeleton className="h-5 w-2/3 mb-4" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-3 mb-2', i === lines - 1 ? 'w-1/2' : 'w-full')} />
      ))}
    </div>
  )
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}

export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      width={size} height={size}
      viewBox="0 0 24 24" fill="none"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}

/** Full-panel spinner shown while an AI explanation is generating. */
export function StudySpinner({ label = 'Generating explanation…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 py-16">
      {/* Brain SVG with orbiting ring */}
      <div className="relative w-20 h-20">
        {/* Outer spinning ring */}
        <svg
          className="absolute inset-0 animate-spin"
          style={{ animationDuration: '2s' }}
          viewBox="0 0 80 80" fill="none"
        >
          <circle cx="40" cy="40" r="36" stroke="var(--primary)" strokeWidth="4"
            strokeLinecap="round" strokeDasharray="56 170" />
        </svg>
        {/* Brain icon centred */}
        <svg
          className="absolute inset-0 m-auto"
          style={{ top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 38, height: 38 }}
          viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round"
        >
          {/* Left hemisphere */}
          <path d="M9.5 2a4.5 4.5 0 0 0-4.47 4.98A4.5 4.5 0 0 0 2 11a4.5 4.5 0 0 0 2.68 4.1A4 4 0 0 0 8 19h1v3" />
          {/* Right hemisphere */}
          <path d="M14.5 2a4.5 4.5 0 0 1 4.47 4.98A4.5 4.5 0 0 1 22 11a4.5 4.5 0 0 1-2.68 4.1A4 4 0 0 1 16 19h-1v3" />
          {/* Centre divide */}
          <path d="M12 2v20" />
          {/* Folds left */}
          <path d="M9 7q-2 1-2 4" />
          {/* Folds right */}
          <path d="M15 7q2 1 2 4" />
        </svg>
      </div>

      {/* Pulsing dots */}
      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="block w-2 h-2 rounded-full"
            style={{
              background: 'var(--primary)',
              animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
            }}
          />
        ))}
      </div>

      <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>{label}</p>
    </div>
  )
}
