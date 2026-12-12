import { useId } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/utils'

export function Tabs({ items, activeTab, onChange, className }) {
  const pillId = useId()
  const reduceMotion = useReducedMotion()

  return (
    <div
      role="tablist"
      className={cn(
        'grid rounded-xl border border-slate-200/80 bg-[#EEF3F9] p-1',
        className
      )}
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => {
        const active = item.value === activeTab
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative z-10 min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7]',
              active ? 'text-[#0B1E4D]' : 'text-slate-500 hover:text-[#0B1E4D]'
            )}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 34 }
                }
                className="absolute inset-0 -z-10 rounded-lg bg-white shadow-xs"
              />
            )}
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
