import { useState } from 'react'
import { MessageSquare, Phone, Plus, Search, WifiOff } from 'lucide-react'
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

export function TicketFeed({ tickets, properties, isLiveDb, onStatusChange, onAddTicket }) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [showForm, setShowForm] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [form, setForm] = useState({ sender_phone: '923001234567', property_id: '', raw_text: '' })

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
    <Card className='flex flex-col overflow-hidden border-slate-200'>
      <CardHeader className='gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex items-center gap-2'>
          <CardTitle id='tickets-table-title'>Maintenance Tickets &amp; WhatsApp Simulator</CardTitle>
          <Badge variant='default'>{filteredTickets.length}</Badge>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <div className='relative'>
            <Search className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400' />
            <input type='search' value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search phone, unit, issue...' className='h-8 w-44 rounded-md border border-slate-200 bg-white pr-2.5 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none' />
          </div>
          <div className='flex items-center gap-0.5 rounded-md border border-slate-200 bg-[#F4F7FB] p-0.5'>
            {STATUS_FILTERS.map((status) => (
              <button key={status} type='button' onClick={() => setFilter(status)} className={cn('rounded px-2 py-1 text-xs font-medium cursor-pointer', filter === status ? 'bg-white text-[#0B1E4D] shadow-xs' : 'text-slate-600 hover:text-[#0B1E4D]')}>{status}</button>
            ))}
          </div>
          {onAddTicket && (
            <Button size='sm' disabled={!isLiveDb || properties.length === 0} onClick={() => setShowForm((prev) => !prev)}>
              <Plus className='h-3.5 w-3.5' />
              {showForm ? 'Hide Box' : 'WhatsApp Msg'}
            </Button>
          )}
        </div>
      </CardHeader>
      {showForm && (
        <CardContent className='border-b border-slate-100 bg-emerald-50/45 p-4'>
          <div className='mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#0B1E4D]'>
            <MessageSquare className='h-3.5 w-3.5 text-emerald-600' />
            Manual WhatsApp Complaint Box (Enter Sender Number + Message — Auto-Saves Ticket &amp; AI Triage)
          </div>
          <form onSubmit={handleSubmit} className='grid grid-cols-1 gap-2.5 sm:grid-cols-12'>
            <div className='relative sm:col-span-3'>
              <Phone className='pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400' />
              <input type='text' required placeholder='WhatsApp Number (e.g. 923001234567)' value={form.sender_phone} onChange={(e) => setForm({ ...form, sender_phone: e.target.value })} className='h-9 w-full rounded-md border border-slate-200 bg-white pr-2.5 pl-8 font-mono text-xs focus:border-sky-600 focus:outline-none' />
            </div>
            <select value={form.property_id || properties[0]?.property_id || ''} onChange={(e) => setForm({ ...form, property_id: e.target.value })} className='h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs sm:col-span-3'>
              {properties.map((p) => (<option key={p.property_id} value={p.property_id}>{p.unit_number} - {p.title}</option>))}
            </select>
            <input type='text' required placeholder='Write WhatsApp message (e.g. AC cooling stopped or kitchen pipe leaking)...' value={form.raw_text} onChange={(e) => setForm({ ...form, raw_text: e.target.value })} className='h-9 rounded-md border border-slate-200 bg-white px-3 text-xs sm:col-span-4' />
            <Button type='submit' size='md' disabled={submitting} className='sm:col-span-2'>{submitting ? 'Saving...' : 'Send & Save'}</Button>
          </form>
          {errorText && <p className='mt-2 text-xs text-red-600'>{errorText}</p>}
        </CardContent>
      )}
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
              return (
                <tr key={ticket.ticket_id} className='hover:bg-[#F4F7FB]/60'>
                  <td className='px-4 py-3 font-mono font-medium text-[#0B1E4D] tabular-nums whitespace-nowrap'>#{ticket.ticket_id}</td>
                  <td className='px-4 py-3 font-mono text-slate-700 whitespace-nowrap'>+{ticket.sender_phone || '923001234567'}</td>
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
  )
}
