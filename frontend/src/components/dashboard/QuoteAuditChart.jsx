import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

function QuoteTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null
  const row = payload[0].payload
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
      <div className="font-semibold text-[#0B1E4D]">{row.contractor}</div>
      <div className="mt-1 space-y-0.5 tabular-nums text-slate-600">
        <div>Quoted: PKR {Number(row.quoted).toLocaleString('en-PK')}</div>
        <div>AI Benchmark: PKR {Number(row.benchmark).toLocaleString('en-PK')}</div>
        <div className={row.overcharged ? 'font-semibold text-red-600' : 'text-emerald-700'}>
          Variance: {row.variance > 0 ? `+${row.variance.toFixed(0)}%` : `${row.variance.toFixed(0)}%`}
        </div>
      </div>
    </div>
  )
}

export function QuoteAuditChart({ quotes }) {
  const data = quotes.slice(0, 6).map((q) => {
    const variance = Number(q.variance_percent || 0)
    return {
      quoteId: q.quote_id,
      name: `#${q.ticket_id}`,
      contractor: q.contractor_name,
      quoted: Number(q.quoted_amount_pkr || 0),
      benchmark: Number(q.market_benchmark_pkr || 0),
      variance,
      overcharged: Boolean(q.is_overcharged_alert || variance > 20),
    }
  })

  return (
    <Card className="border-slate-200">
      <CardHeader className="flex-row items-center justify-between py-3.5">
        <CardTitle>Quoted vs. AI Market Benchmark (PKR)</CardTitle>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[#0EA5E9]" />
            Benchmark
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-[#0B1E4D]" />
            Fair
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-red-600" />
            Overcharged
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {data.length === 0 ? (
          <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-[#F4F7FB]/70 text-xs text-slate-500">
            <BarChart3 className="mb-2 h-5 w-5 text-[#0284C7]/70" aria-hidden="true" />
            <span>No contractor quotes yet</span>
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barGap={6}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={48}
                />
                <Tooltip content={<QuoteTooltip />} cursor={{ fill: '#f4f7fb' }} />
                <Bar dataKey="benchmark" fill="#0EA5E9" radius={[4, 4, 0, 0]} maxBarSize={26} />
                <Bar dataKey="quoted" radius={[4, 4, 0, 0]} maxBarSize={26}>
                  {data.map((entry) => (
                    <Cell
                      key={entry.quoteId}
                      fill={entry.overcharged ? '#dc2626' : '#0B1E4D'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
