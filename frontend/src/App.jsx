import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Loader2 } from 'lucide-react'
import { KpiStrip } from '@/components/dashboard/KpiStrip'
import { LedgerBaselinesView } from '@/components/dashboard/LedgerBaselinesView'
import { LiveMarquee } from '@/components/dashboard/LiveMarquee'
import { LoginPage } from '@/components/auth/LoginPage'
import { PropertiesView } from '@/components/dashboard/PropertiesView'
import { QuoteAuditChart } from '@/components/dashboard/QuoteAuditChart'
import { QuotePanel } from '@/components/dashboard/QuotePanel'
import { Sidebar, TopHeader } from '@/components/dashboard/Sidebar'
import { TicketFeed } from '@/components/dashboard/TicketFeed'
import { UsersRolesTable } from '@/components/dashboard/UsersRolesTable'
import { TicketStatusChart } from '@/components/dashboard/TicketStatusChart'
import { BlurFade } from '@/components/ui/blur-fade'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  createProperty,
  createQuote,
  createRentRecord,
  createTicket,
  deleteRoomInspection,
  decideQuote,
  fetchDashboardSnapshot,
  updateRentStatus,
  updateTicketStatus,
  uploadRoomInspection,
} from '@/services/api'

export default function App() {
  const [authUser, setAuthUser] = useState(null)
  const [authReady, setAuthReady] = useState(() => !isSupabaseConfigured || !supabase)
  const [activeView, setActiveView] = useState('overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profile, setProfile] = useState(null)
  const [properties, setProperties] = useState([])
  const [tickets, setTickets] = useState([])
  const [quotes, setQuotes] = useState([])
  const [baselines, setBaselines] = useState([])
  const [rentRecords, setRentRecords] = useState([])
  const [tenants, setTenants] = useState([])
  const [isLiveDb, setIsLiveDb] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [dashboardError, setDashboardError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setAuthUser(data?.session?.user || null)
      setAuthReady(true)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setAuthUser(session?.user || null)
      setAuthReady(true)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const applySnapshot = useCallback((snapshot, live) => {
    setProfile(snapshot.profile || null)
    setProperties(snapshot.properties || [])
    setTickets(snapshot.tickets || [])
    setQuotes(snapshot.quotes || [])
    setBaselines(snapshot.baselines || [])
    setRentRecords(snapshot.rentRecords || [])
    setTenants(snapshot.tenants || [])
    setIsLiveDb(live)
  }, [])

  const loadDashboard = useCallback(async () => {
    if (!authUser) return
    try {
      const snapshot = await fetchDashboardSnapshot(authUser)
      applySnapshot(snapshot, true)
      setDashboardError('')
    } catch (error) {
      setIsLiveDb(false)
      setDashboardError(error.message || 'Could not load live data from the backend.')
    }
  }, [authUser, applySnapshot])

  useEffect(() => {
    if (!authUser) return
    let active = true
    fetchDashboardSnapshot(authUser)
      .then((snapshot) => {
        if (!active) return
        applySnapshot(snapshot, true)
        setDashboardError('')
      })
      .catch((error) => {
        if (!active) return
        setIsLiveDb(false)
        setDashboardError(error.message || 'Could not load live data from the backend.')
      })
    return () => {
      active = false
    }
  }, [authUser, applySnapshot])

  async function handleRefresh() {
    setIsRefreshing(true)
    try {
      await loadDashboard()
    } finally {
      setIsRefreshing(false)
    }
  }

  async function handleSignOut() {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setAuthUser(null)
    applySnapshot({}, false)
  }

  async function handleAddProperty(payload) {
    if (!profile || profile.role !== 'landlord') {
      throw new Error('Your signed-in email must match a landlord account in the database.')
    }
    const created = await createProperty(payload, profile.user_id)
    setProperties((prev) => [created, ...prev])
  }

  async function handleAddTicket(payload) {
    if (!authUser) throw new Error('Please sign in again to create a ticket.')
    const created = await createTicket(payload)
    setTickets((prev) => [created, ...prev])
    await loadDashboard()
  }

  async function handleTicketStatusChange(ticketId, nextStatus) {
    setTickets((prev) =>
      prev.map((t) => (t.ticket_id === ticketId ? { ...t, status: nextStatus } : t))
    )
    try {
      const updated = await updateTicketStatus(ticketId, nextStatus)
      setTickets((prev) => prev.map((t) => (t.ticket_id === ticketId ? updated : t)))
    } catch (error) {
      await loadDashboard()
      setDashboardError(error.message)
    }
  }

  async function handleAddQuote(payload) {
    const created = await createQuote(payload)
    setQuotes((prev) => [created, ...prev])
  }

  async function handleQuoteDecision(quoteId, decision) {
    setQuotes((prev) =>
      prev.map((q) => (q.quote_id === quoteId ? { ...q, approval_status: decision } : q))
    )
    try {
      const updated = await decideQuote(quoteId, decision)
      setQuotes((prev) => prev.map((q) => (q.quote_id === quoteId ? updated : q)))
    } catch (error) {
      await loadDashboard()
      setDashboardError(error.message)
    }
  }

  async function handleRentStatusChange(rentId, nextStatus) {
    setRentRecords((prev) =>
      prev.map((r) => (r.rent_id === rentId ? { ...r, status: nextStatus } : r))
    )
    try {
      const updated = await updateRentStatus(rentId, nextStatus)
      setRentRecords((prev) => prev.map((r) => (r.rent_id === rentId ? updated : r)))
    } catch (error) {
      await loadDashboard()
      setDashboardError(error.message)
    }
  }

  async function handleUploadInspection(payload) {
    const created = await uploadRoomInspection(payload)
    setBaselines((prev) => [created, ...prev])
  }

  async function handleDeleteInspection(baselineId) {
    try {
      await deleteRoomInspection(baselineId)
      setBaselines((prev) => prev.filter((item) => item.baseline_id !== baselineId))
    } catch (error) {
      await loadDashboard()
      throw error
    }
  }

  async function handleAddRentRecord(payload) {
    const created = await createRentRecord(payload)
    setRentRecords((prev) => [created, ...prev])
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] text-[#0B1E4D]">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#0284C7]" aria-hidden="true" />
          Loading...
        </div>
      </div>
    )
  }

  if (!authUser) {
    return <LoginPage onAuthenticated={setAuthUser} />
  }

  const openTicketsCount = tickets.filter((t) => t.status === 'Open').length
  const overchargeAlertsCount = quotes.filter(
    (q) => q.is_overcharged_alert || Number(q.variance_percent) > 20
  ).length
  const pendingQuotesCount = quotes.filter((q) => q.approval_status === 'Pending').length

  return (
    <div id="top" className="flex min-h-screen bg-[#F4F7FB] text-[#0B1E4D]">
      <Sidebar
        activeView={activeView}
        onViewChange={setActiveView}
        counts={{
          properties: properties.length,
          tickets: tickets.length,
          quotes: quotes.length,
          rentRecords: rentRecords.length,
          overchargeAlerts: overchargeAlertsCount,
        }}
        userEmail={authUser.email}
        isLiveDb={isLiveDb}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onSignOut={handleSignOut}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          activeView={activeView}
          userName={profile?.full_name || authUser.email}
          isLiveDb={isLiveDb}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onSignOut={handleSignOut}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
          <LiveMarquee tickets={tickets} quotes={quotes} />

          {dashboardError && (
            <BlurFade>
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Live backend request failed: {dashboardError}</span>
              </div>
            </BlurFade>
          )}

          <KpiStrip
            totalProperties={properties.length}
            openTickets={openTicketsCount}
            overchargeAlerts={overchargeAlertsCount}
            pendingQuotes={pendingQuotesCount}
          />

          {activeView === 'overview' && (
            <BlurFade className="space-y-5">
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <QuoteAuditChart quotes={quotes} />
                </div>
                <div className="lg:col-span-5">
                  <TicketStatusChart tickets={tickets} />
                </div>
              </div>

              <TicketFeed
                tickets={tickets}
                properties={properties}
                tenants={tenants}
                isLiveDb={isLiveDb}
                onStatusChange={handleTicketStatusChange}
                onAddTicket={handleAddTicket}
              />

              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <QuotePanel
                    quotes={quotes}
                    tickets={tickets}
                    isLiveDb={isLiveDb}
                    onDecision={handleQuoteDecision}
                    onAddQuote={handleAddQuote}
                  />
                </div>
                <div className="lg:col-span-6">
                  <UsersRolesTable users={tenants} />
                </div>
              </div>
            </BlurFade>
          )}

          {activeView === 'tickets' && (
            <BlurFade>
              <TicketFeed
                tickets={tickets}
                properties={properties}
                tenants={tenants}
                isLiveDb={isLiveDb}
                onStatusChange={handleTicketStatusChange}
                onAddTicket={handleAddTicket}
              />
            </BlurFade>
          )}

          {activeView === 'quotes' && (
            <BlurFade>
              <QuotePanel
                quotes={quotes}
                tickets={tickets}
                isLiveDb={isLiveDb}
                onDecision={handleQuoteDecision}
                onAddQuote={handleAddQuote}
              />
            </BlurFade>
          )}

          {activeView === 'properties' && (
            <BlurFade>
              <PropertiesView
                properties={properties}
                isLiveDb={isLiveDb}
                onAddProperty={handleAddProperty}
              />
            </BlurFade>
          )}

          {activeView === 'ledger' && (
            <BlurFade>
              <LedgerBaselinesView
                properties={properties}
                rentRecords={rentRecords}
                baselines={baselines}
                isLiveDb={isLiveDb}
                onRentStatusChange={handleRentStatusChange}
                onAddRentRecord={handleAddRentRecord}
              onUploadInspection={handleUploadInspection}
              onDeleteInspection={handleDeleteInspection}
              />
            </BlurFade>
          )}
        </main>
      </div>
    </div>
  )
}
