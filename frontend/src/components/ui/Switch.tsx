import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '../../utils/cn'

interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string
  description?: string
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, label, description, id, disabled, checked, onChange, ...props }, ref) => {
    const switchId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className={cn('flex items-start gap-3', className)}>
        <div className="relative flex items-center">
          <input
            ref={ref}
            type="checkbox"
            id={switchId}
            role="switch"
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            className={cn(
              'peer h-5 w-5 appearance-none rounded-full border-2 transition-colors duration-150',
              'bg-white/5 border-white/15',
              'checked:bg-er-500 checked:border-er-500',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-er-500 focus-visible:ring-offset-2 focus-visible:ring-offset-er-950',
              'disabled:opacity-40 disabled:cursor-not-allowed',
              'after:content-[""] after:absolute after:top-[2px] after:left-[2px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-transform after:duration-150',
              'checked:after:translate-x-full'
            )}
            aria-checked={checked}
            aria-disabled={disabled}
            {...props}
          />
        </div>
        {(label || description) && (
          <div className="min-w-0 flex-1 pt-1">
            {label && (
              <label htmlFor={switchId} className="font-medium text-body-sm text-ink-50 cursor-pointer select-none">
                {label}
              </label>
            )}
            {description && (
              <p className="text-caption text-ink-400 mt-0.5">{description}</p>
            )}
          </div>
        )}
      </div>
    )
  }
)

Switch.displayName = 'Switch'