const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1'

function normalizeTicketStatus(status) {
  const s = String(status || 'open').toLowerCase()
  if (s === 'open') return 'Open'
  if (s === 'quoted' || s === 'in_progress' || s === 'in progress') return 'In Progress'
  if (s === 'approved' || s === 'resolved') return 'Resolved'
  if (s === 'closed') return 'Closed'
  return 'Open'
}

function toBackendTicketStatus(status) {
  const s = String(status || 'Open').toLowerCase()
  if (s === 'open') return 'open'
  if (s === 'in progress') return 'quoted'
  if (s === 'resolved') return 'resolved'
  if (s === 'closed') return 'closed'
  return 'open'
}

function normalizeUrgency(urgency) {
  const u = String(urgency || 'medium').toLowerCase()
  if (u === 'emergency' || u === 'critical') return 'Critical'
  if (u === 'high') return 'High'
  if (u === 'low') return 'Low'
  return 'Medium'
}

function normalizeQuoteStatus(status) {
  const s = String(status || 'pending').toLowerCase()
  if (s === 'approved') return 'Approved'
  if (s === 'rejected') return 'Rejected'
  return 'Pending'
}

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`)
  return res.json()
}

export async function fetchDashboardSnapshot(authUser) {
  const [rawProps, rawTickets, rawQuotes, rawInspections, rawUsers] = await Promise.all([
    apiRequest('/properties'),
    apiRequest('/tickets'),
    apiRequest('/quotes'),
    apiRequest('/inspections').catch(() => []),
    apiRequest('/users').catch(() => []),
  ])
  const properties = Array.isArray(rawProps) ? rawProps : []
  const tickets = (Array.isArray(rawTickets) ? rawTickets : []).map((t) => ({
    ...t,
    sender_phone: t.sender_phone || '923001234567',
    category: String(t.category || 'OTHER').toUpperCase(),
    urgency_level: normalizeUrgency(t.urgency_level),
    status: normalizeTicketStatus(t.status),
    raw_text: t.transcribed_text || t.raw_text || '',
  }))
  const quotes = (Array.isArray(rawQuotes) ? rawQuotes : []).map((q) => ({
    ...q,
    approval_status: normalizeQuoteStatus(q.approval_status),
  }))
  const baselines = Array.isArray(rawInspections) ? rawInspections : []
  const users = Array.isArray(rawUsers) ? rawUsers : []
  const rentRecords = properties.map((p, idx) => ({
    rent_id: p.property_id,
    property_id: p.property_id,
    billing_month: 'December 2026',
    tenant_name: idx === 0 ? 'Bilal Ahmed' : 'Usman Tariq',
    amount_pkr: p.monthly_rent_pkr,
    status: idx === 0 ? 'PAID' : 'PENDING',
  }))
  return {
    profile: { user_id: 1, full_name: authUser?.user_metadata?.full_name || 'Ayan Habib', email: authUser?.email || 'ayan@propcare.ai', role: 'landlord' },
    properties,
    tickets,
    quotes,
    baselines,
    rentRecords,
    tenants: users,
  }
}

export async function uploadRoomInspection(payload) {
  return apiRequest('/inspections', {
    method: 'POST',
    body: JSON.stringify({
      property_id: Number(payload.property_id),
      inspection_type: payload.inspection_type,
      filename: payload.filename,
      image_base64: payload.image_base64,
    }),
  })
}

export async function createProperty(payload) {
  return apiRequest('/properties', {
    method: 'POST',
    body: JSON.stringify({ landlord_id: 1, ...payload }),
  })
}

export async function createTicket(payload) {
  const cleanPhone = String(payload.sender_phone || '923001234567').replace(/[^0-9]/g, '') || '923001234567'
  const res = await apiRequest('/webhook/whatsapp', {
    method: 'POST',
    body: JSON.stringify({
      property_id: Number(payload.property_id || 1),
      entry: [{ changes: [{ value: { messages: [{ from: cleanPhone, type: 'text', text: { body: payload.raw_text } }] } }] }],
    }),
  })
  return {
    ticket_id: res.ticket_id || Date.now(),
    property_id: Number(payload.property_id || 1),
    tenant_id: 2,
    sender_phone: cleanPhone,
    category: String(res.category || 'OTHER').toUpperCase(),
    urgency_level: normalizeUrgency(res.urgency_level || 'medium'),
    raw_text: payload.raw_text,
    status: 'Open',
  }
}

export async function updateTicketStatus(ticketId, nextStatus) {
  const updated = await apiRequest(`/tickets/${ticketId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: toBackendTicketStatus(nextStatus) }),
  })
  return { ...updated, status: normalizeTicketStatus(updated.status) }
}

export async function createQuote(payload) {
  const created = await apiRequest('/quotes', {
    method: 'POST',
    body: JSON.stringify({
      ticket_id: Number(payload.ticket_id),
      contractor_name: payload.contractor_name.trim(),
      quoted_amount_pkr: Number(payload.quoted_amount_pkr),
    }),
  })
  return { ...created, approval_status: normalizeQuoteStatus(created.approval_status) }
}

export async function decideQuote(quoteId, decision) {
  const updated = await apiRequest(`/quotes/${quoteId}/decision`, {
    method: 'PATCH',
    body: JSON.stringify({ approval_status: decision.toLowerCase() }),
  })
  return { ...updated, approval_status: normalizeQuoteStatus(updated.approval_status) }
}

export async function updateRentStatus(rentId, status) {
  return { rent_id: rentId, status }
}

export async function createRentRecord(payload) {
  return { rent_id: Date.now(), ...payload }
}

export async function seedDemoPortfolio() {
  return true
}
