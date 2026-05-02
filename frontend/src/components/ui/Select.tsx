import { forwardRef, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className, id, ...props }, ref) => {
    const fieldId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={fieldId} className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={fieldId}
            className={cn(
              'input-base appearance-none pr-10 cursor-pointer',
              error && 'border-danger-500',
              className,
            )}
            {...props}
          >
            {options.map(o => (
              <option key={o.value} value={o.value}
                style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            size={16}
            style={{ color: 'var(--text-muted)' }}
          />
        </div>
        {error && <p className="text-xs mt-1.5 text-danger-500">{error}</p>}
      </div>
    )
  }
)
Select.displayName = 'Select'
