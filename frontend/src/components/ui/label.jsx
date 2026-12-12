import { cn } from '@/lib/utils'

export function Label({ className, ...props }) {
  return (
    <label
      className={cn(
        'inline-block text-xs font-semibold tracking-wide text-[#0B1E4D]',
        className
      )}
      {...props}
    />
  )
}
