import { cn } from '@/lib/utils'

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xs',
        className
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }) {
  return (
    <div
      className={cn('flex flex-col gap-1 border-b border-slate-100 px-5 py-4', className)}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }) {
  return (
    <h2
      className={cn('text-sm font-semibold tracking-tight text-[#0B1E4D]', className)}
      {...props}
    />
  )
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-5', className)} {...props} />
}
