import { useState } from 'react'
import { MessageSquare, Phone, Search, Sparkles, WifiOff } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_FILTERS = ['All', 'Open', 'In Progress', 'Resolved']
const URGENCY_VARIANTS = { Critical: 'danger', High: 'warning', Medium: 'info', Low: 'default' }
const STATUS_STYLES = {
  Open: 'border-sky-200 bg-sky-50 text-sky-700',
  'In Progress': 'border-blue-200 bg-blue-50 text-[#1D4ED8]',
  Resolved: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Closed: 'border-slate-200 bg-slate-100 text-slate-600',
}

// Quick sample tenant messages for live demo testing
const QUICK_SAMPLES = [
  'Kitchen tap pipe leaking badly',
  'Main breaker sparking urgent',
  'AC cooling gas low',
  'QUOTE #4 PKR 9500',
]

export function TicketFeed({ tickets, properties, isLiveDb, onStatusChange, onAddTicket }) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [form, setForm] = useState({ sender_phone: '+923004445566', property_id: '', raw_text: '' })

  const propertyMap = new Map(properties.map((p) => [p.property_id, p]))
  const filteredTickets = tickets.filter((ticket) => {
    if (filter !== 'All' && ticket.status !== filter) return false
    if (!query.trim()) return true
    const prop = propertyMap.get(ticket.property_id)
    const haystack = [String(ticket.ticket_id), ticket.sender_phone || '', ticket.category, ticket.raw_text, prop?.title || '', prop?.unit_number || ''].join(' ').toLowerCase()
    return haystack.includes(query.trim().toLowerCase())
  })

  async function handleSubmit(e) {
    e.preventDefault()
    const targetPropertyId = form.property_id || properties[0]?.property_id
    if (!targetPropertyId || !form.raw_text.trim() || !form.sender_phone.trim()) return
    setErrorText('')
    setSubmitting(true)
    try {
      await onAddTicket({
        sender_phone: form.sender_phone.trim(),
        property_id: targetPropertyId,
        raw_text: form.raw_text.trim(),
      })
      setForm((prev) => ({ ...prev, raw_text: '' }))
    } catch {
      setErrorText('Could not create ticket. Check FastAPI backend connection.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className='grid grid-cols-1 items-start gap-5 lg:grid-cols-12'>
      {/* Left side: Maintenance Requests table */}
      <Card className='flex flex-col overflow-hidden border-slate-200 lg:col-span-8'>
        <CardHeader className='gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-2'>
            <CardTitle id='tickets-table-title'>Maintenance Requests</CardTitle>
            <Badge variant='default'>{filteredTickets.length} logged</Badge>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='relative'>
              <Search className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400' />
              <input type='search' value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search phone, unit, issue...' className='h-8 w-40 rounded-md border border-slate-200 bg-white pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none' />
            </div>
            <div className='flex items-center gap-0.5 rounded-md border border-slate-200 bg-[#F4F7FB] p-0.5'>
              {STATUS_FILTERS.map((status) => (
                <button key={status} type='button' onClick={() => setFilter(status)} className={cn('rounded px-2 py-1 text-xs font-medium cursor-pointer', filter === status ? 'bg-white text-[#0B1E4D] shadow-xs' : 'text-slate-600 hover:text-[#0B1E4D]')}>{status}</button>
              ))}
            </div>
          </div>
        </CardHeader>
        <div className='table-scroll-region'>
          <table className='ops-table text-left text-xs'>
            <thead>
              <tr className='border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase'>
                <th className='px-4 py-2.5'>ID</th>
                <th className='px-4 py-2.5'>Sender Number</th>
                <th className='px-4 py-2.5'>Unit</th>
                <th className='px-4 py-2.5'>Category</th>
                <th className='px-4 py-2.5'>Criticality</th>
                <th className='px-4 py-2.5'>Complaint Message</th>
                <th className='px-4 py-2.5'>Status</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-slate-100'>
              {filteredTickets.length === 0 ? (
                <tr><td colSpan={7} className='px-4 py-10 text-center text-xs text-slate-500'>{!isLiveDb ? <span className='inline-flex items-center gap-1.5'><WifiOff className='h-3.5 w-3.5' />Database offline</span> : 'No tickets in database'}</td></tr>
              ) : filteredTickets.map((ticket) => {
                const prop = propertyMap.get(ticket.property_id)
                const unitLabel = prop ? `${prop.unit_number} · ${prop.title}` : `Property #${ticket.property_id ?? 'N/A'}`
                const cleanPhone = String(ticket.sender_phone || '923001234567').replace(/^\+/, '')
                return (
                  <tr key={ticket.ticket_id} className='hover:bg-[#F4F7FB]/60'>
                    <td className='px-4 py-3 font-mono font-medium text-[#0B1E4D] tabular-nums whitespace-nowrap'>#{ticket.ticket_id}</td>
                    <td className='px-4 py-3 font-mono text-[#0284C7] whitespace-nowrap'>+{cleanPhone}</td>
                    <td className='px-4 py-3 font-medium text-slate-900 whitespace-nowrap'>{unitLabel}</td>
                    <td className='px-4 py-3 text-slate-700 whitespace-nowrap'>{ticket.category}</td>
                    <td className='px-4 py-3 whitespace-nowrap'><Badge variant={URGENCY_VARIANTS[ticket.urgency_level] || 'default'}>{ticket.urgency_level}</Badge></td>
                    <td className='max-w-xs px-4 py-3 text-slate-600'><span className='line-clamp-2' title={ticket.raw_text}>{ticket.raw_text}</span></td>
                    <td className='px-4 py-3 whitespace-nowrap'>
                      <select value={ticket.status} onChange={(e) => onStatusChange(ticket.ticket_id, e.target.value)} className={cn('rounded-md border px-2 py-1 text-xs font-medium cursor-pointer', STATUS_STYLES[ticket.status] || 'border-slate-200 bg-white text-slate-700')}>
                        <option value='Open'>Open</option>
                        <option value='In Progress'>In Progress</option>
                        <option value='Resolved'>Resolved</option>
                        <option value='Closed'>Closed</option>
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Right side: Dedicated WhatsApp Intake Card */}
      {onAddTicket && (
        <Card className='border-slate-200 lg:col-span-4'>
          <CardHeader className='pb-2 pt-4'>
            <div className='flex items-center gap-2'>
              <MessageSquare className='h-4 w-4 text-emerald-600' />
              <CardTitle>WhatsApp Intake</CardTitle>
            </div>
            <p className='mt-1 text-xs leading-relaxed text-slate-500'>
              Test live NLP ticket triage by sending a tenant message from Gujrat or Wazirabad.
            </p>
          </CardHeader>
          <CardContent className='space-y-3 pt-2'>
            <div className='flex flex-wrap gap-1.5'>
              {QUICK_SAMPLES.map((sample) => (
                <button key={sample} type='button' onClick={() => setForm((prev) => ({ ...prev, raw_text: sample }))} className='rounded-full border border-slate-200 bg-[#F4F7FB] px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200/70 cursor-pointer'>
                  + {sample}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className='space-y-2.5'>
              <div className='relative'>
                <Phone className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400' />
                <input type='text' required placeholder='+923004445566' value={form.sender_phone} onChange={(e) => setForm({ ...form, sender_phone: e.target.value })} className='h-9 w-full rounded-md border border-slate-200 bg-white pr-2.5 pl-8 font-mono text-xs text-slate-900 focus:border-sky-600 focus:outline-none' />
              </div>
              <select value={form.property_id || properties[0]?.property_id || ''} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className='h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-sky-600 focus:outline-none'>
                {properties.map((p) => (<option key={p.property_id} value={p.property_id}>{p.unit_number} - {p.title}</option>))}
              </select>
              <textarea rows={3} required placeholder='Describe maintenance issue (e.g. AC problem or leakage)...' value={form.raw_text} onChange={(e) => setForm({ ...form, raw_text: e.target.value })} className='w-full rounded-md border border-slate-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none' />
              <Button type='submit' size='md' disabled={!isLiveDb || submitting || properties.length === 0} className='w-full'>
                <Sparkles className='h-3.5 w-3.5' />
                {submitting ? 'AI Triaging & Saving...' : 'Send & Save Ticket'}
              </Button>
            </form>
            {errorText && <p className='text-xs text-red-600'>{errorText}</p>}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
