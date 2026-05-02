import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean
  glow?: boolean
  hover?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ elevated, glow, hover, padding = 'md', className, style, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        elevated ? 'card-elevated' : 'card',
        paddingClasses[padding],
        hover && 'cursor-pointer transition-all duration-200 hover:-translate-y-0.5',
        className,
      )}
      style={{
        ...(glow ? { boxShadow: 'var(--shadow-glow)' } : {}),
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  )
)
Card.displayName = 'Card'

export const CardHeader = ({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex items-center justify-between mb-5', className)} {...props}>
    {children}
  </div>
)

export const CardTitle = ({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) => (
  <h3 className={cn('text-base font-semibold', className)} style={{ color: 'var(--text-primary)' }} {...props}>
    {children}
  </h3>
)

export const CardDescription = ({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) => (
  <p className={cn('text-xs mt-0.5', className)} style={{ color: 'var(--text-muted)' }} {...props}>
    {children}
  </p>
)
