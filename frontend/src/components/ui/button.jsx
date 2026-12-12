import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600',
  {
    variants: {
      variant: {
        default: 'bg-[#0B1E4D] text-white hover:bg-[#1E3A8A]',
        outline: 'border border-slate-200 bg-white text-slate-700 hover:bg-sky-50/60 hover:text-[#0B1E4D]',
        approve: 'bg-emerald-600 text-white hover:bg-emerald-700',
        reject: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
        ghost: 'text-slate-600 hover:bg-sky-50 hover:text-[#0B1E4D]',
      },
      size: {
        sm: 'h-8 px-3',
        md: 'h-9 px-3.5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'sm',
    },
  }
)

export function Button({ className, variant, size, type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
