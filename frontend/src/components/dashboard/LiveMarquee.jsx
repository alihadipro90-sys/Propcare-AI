import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MessageSquare,
  Radio,
  ShieldCheck,
  TrendingDown,
  Wrench,
  Zap,
} from 'lucide-react'
import { Marquee } from '@/components/ui/marquee'
import { cn } from '@/lib/utils'

const OWNER_BENEFITS = [
  { id: 'b-1', icon: ShieldCheck, label: 'Stop Overbilling · AI Rate Check', tone: 'info' },
  { id: 'b-2', icon: TrendingDown, label: 'Cut Repair Costs by Up to 35%', tone: 'success' },
  { id: 'b-3', icon: MessageSquare, label: 'WhatsApp Tenant Complaints · Zero Calls', tone: 'neutral' },
  { id: 'b-4', icon: CheckCircle2, label: '1-Click Quote Approve or Reject', tone: 'info' },
  { id: 'b-5', icon: Clock, label: '24/7 Live Maintenance Tracking', tone: 'neutral' },
  { id: 'b-6', icon: Zap, label: 'Verified Market Rates in PKR', tone: 'success' },
]

export function LiveMarquee({ tickets, quotes }) {
  const liveItems = [
    ...quotes.map((q) => {
      const variance = Number(q.variance_percent || 0)
      const isOvercharged = Boolean(q.is_overcharged_alert || variance > 20)
      return {
        id: `q-${q.quote_id}`,
        icon: isOvercharged ? AlertTriangle : Radio,
        tone: isOvercharged ? 'danger' : 'info',
        label: `${q.contractor_name} · PKR ${Number(q.quoted_amount_pkr).toLocaleString('en-PK')} (${variance > 0 ? `+${variance.toFixed(0)}%` : `${variance.toFixed(0)}%`})`,
      }
    }),
    ...tickets.map((t) => ({
      id: `t-${t.ticket_id}`,
      icon: Wrench,
      tone: t.urgency_level === 'Critical' || t.urgency_level === 'High' ? 'warning' : 'neutral',
      label: `#${t.ticket_id} · ${t.category} · ${t.status}`,
    })),
  ]

  const items = liveItems.length > 0 ? liveItems : OWNER_BENEFITS

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white px-2 py-1">
      <div className="[mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
        <Marquee pauseOnHover className="[--duration:34s]">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.id}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
                  item.tone === 'danger' && 'border-red-200 bg-red-50 text-red-700',
                  item.tone === 'warning' && 'border-amber-200 bg-amber-50 text-amber-800',
                  item.tone === 'success' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
                  item.tone === 'info' && 'border-sky-200 bg-sky-50/80 text-[#0B1E4D]',
                  item.tone === 'neutral' && 'border-slate-200 bg-[#F4F7FB] text-slate-700'
                )}
              >
                <Icon
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    item.tone === 'info' && 'text-[#0284C7]'
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </div>
            )
          })}
        </Marquee>
      </div>
    </div>
  )
}
