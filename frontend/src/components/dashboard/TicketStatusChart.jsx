import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { NumberTicker } from '@/components/ui/number-ticker'

const STATUS_META = [
  { key: 'Open', color: '#0EA5E9' },
  { key: 'In Progress', color: '#1D4ED8' },
  { key: 'Resolved', color: '#059669' },
  { key: 'Closed', color: '#94a3b8' },
]

export function TicketStatusChart({ tickets }) {
  const counts = STATUS_META.map((item) => ({
    name: item.key,
    color: item.color,
    value: tickets.filter((t) => t.status === item.key).length,
  }))

  const activeData = counts.filter((item) => item.value > 0)
  const chartData =
    activeData.length > 0 ? activeData : [{ name: 'Empty', value: 1, color: '#e2e8f0' }]

  return (
    <Card className="border-slate-200">
      <CardHeader className="flex-row items-center justify-between py-3.5">
        <CardTitle>Ticket Pipeline</CardTitle>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {tickets.length} total
        </span>
      </CardHeader>

      <CardContent className="pt-4">
        <div className="grid h-52 grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="relative h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={72}
                  paddingAngle={activeData.length > 1 ? 3 : 0}
                  stroke="none"
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                {activeData.length > 0 && (
                  <Tooltip
                    formatter={(val, name) => [`${val} tickets`, name]}
                    contentStyle={{
                      borderRadius: '8px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                )}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold text-[#0B1E4D] tabular-nums">
                <NumberTicker value={tickets.length} />
              </span>
              <span className="text-[10px] font-medium text-slate-500 uppercase">Tickets</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {counts.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600">
                  <span
                    className="h-2.5 w-2.5 rounded-xs"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-mono font-semibold text-[#0B1E4D] tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
