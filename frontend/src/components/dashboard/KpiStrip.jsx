import { AlertTriangle, Building2, ReceiptText, Wrench } from 'lucide-react'
import { BorderBeam } from '@/components/ui/border-beam'
import { NumberTicker } from '@/components/ui/number-ticker'
import { cn } from '@/lib/utils'

export function KpiStrip({ totalProperties, openTickets, overchargeAlerts, pendingQuotes }) {
  const cells = [
    {
      label: 'Properties',
      tag: 'Managed',
      value: totalProperties,
      icon: Building2,
      iconTone: 'text-[#0B1E4D]',
      alert: false,
    },
    {
      label: 'Open Tickets',
      tag: 'Active',
      value: openTickets,
      icon: Wrench,
      iconTone: 'text-[#0284C7]',
      alert: false,
    },
    {
      label: 'Overcharge Alerts',
      tag: '>20% Variance',
      value: overchargeAlerts,
      icon: AlertTriangle,
      iconTone: overchargeAlerts > 0 ? 'text-red-600' : 'text-slate-400',
      alert: overchargeAlerts > 0,
    },
    {
      label: 'Pending Quotes',
      tag: 'Review',
      value: pendingQuotes,
      icon: ReceiptText,
      iconTone: 'text-[#1D4ED8]',
      alert: false,
    },
  ]

  return (
    <section
      aria-label="Key metrics"
      className="relative grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0"
    >
      {overchargeAlerts > 0 && (
        <BorderBeam size={90} duration={7} colorFrom="#0EA5E9" colorTo="#dc2626" />
      )}

      {cells.map((cell) => {
        const Icon = cell.icon
        return (
          <div
            key={cell.label}
            className={cn('px-4 py-3.5 sm:px-5', cell.alert && 'bg-red-50/40')}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{cell.label}</span>
              <Icon className={cn('h-4 w-4', cell.iconTone)} aria-hidden="true" />
            </div>

            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span
                className={cn(
                  'text-2xl font-semibold tracking-tight tabular-nums',
                  cell.alert ? 'text-red-700' : 'text-[#0B1E4D]'
                )}
              >
                <NumberTicker value={cell.value} />
              </span>
              <span
                className={cn(
                  'rounded px-1.5 py-0.5 text-[10px] font-medium',
                  cell.alert
                    ? 'bg-red-100 text-red-700'
                    : 'bg-[#F4F7FB] text-[#0B1E4D]/75'
                )}
              >
                {cell.tag}
              </span>
            </div>
          </div>
        )
      })}
    </section>
  )
}
