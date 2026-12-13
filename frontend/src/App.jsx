import { useCallback, useEffect, useState } from 'react'
import { Database, Loader2 } from 'lucide-react'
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
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import {
  createProperty,
  createQuote,
  createRentRecord,
  createTicket,
  decideQuote,
  fetchDashboardSnapshot,
  seedDemoPortfolio,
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
  const [isSeeding, setIsSeeding] = useState(false)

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
    } catch {
      applySnapshot(
        {
          profile: null,
          properties: [],
          tickets: [],
          quotes: [],
          baselines: [],
          rentRecords: [],
          tenants: [],
        },
        false
      )
    }
  }, [authUser, applySnapshot])

  useEffect(() => {
    if (!authUser) return
    let active = true
    fetchDashboardSnapshot(authUser)
      .then((snapshot) => {
        if (active) applySnapshot(snapshot, true)
      })
      .catch(() => {
        if (active) {
          applySnapshot(
            {
              profile: null,
              properties: [],
              tickets: [],
              quotes: [],
              baselines: [],
              rentRecords: [],
              tenants: [],
            },
            false
          )
        }
      })
    return () => {
      active = false
    }
  }, [authUser, applySnapshot])

  async function handleRefresh() {
    setIsRefreshing(true)
    await loadDashboard()
    setIsRefreshing(false)
  }

  async function handleSignOut() {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setAuthUser(null)
    applySnapshot({}, false)
  }

  async function handleSeedPortfolio() {
    if (!authUser || !profile) return
    setIsSeeding(true)
    try {
      await seedDemoPortfolio(authUser, profile)
      await loadDashboard()
    } finally {
      setIsSeeding(false)
    }
  }

  async function handleAddProperty(payload) {
    if (!profile) throw new Error('Profile missing')
    const created = await createProperty(payload, profile.user_id)
    setProperties((prev) => [created, ...prev])
  }

  async function handleAddTicket(payload) {
    if (!profile || !authUser) throw new Error('Session missing')
    const created = await createTicket(payload, authUser, profile.user_id)
    setTickets((prev) => [created, ...prev])
    await loadDashboard()
  }

  async function handleTicketStatusChange(ticketId, nextStatus) {
    setTickets((prev) =>
      prev.map((t) => (t.ticket_id === ticketId ? { ...t, status: nextStatus } : t))
    )
    try {
      await updateTicketStatus(ticketId, nextStatus)
    } catch {
      loadDashboard()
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
      await decideQuote(quoteId, decision)
    } catch {
      loadDashboard()
    }
  }

  async function handleRentStatusChange(rentId, nextStatus) {
    setRentRecords((prev) =>
      prev.map((r) => (r.rent_id === rentId ? { ...r, status: nextStatus } : r))
    )
    try {
      await updateRentStatus(rentId, nextStatus)
    } catch {
      loadDashboard()
    }
  }

  async function handleUploadInspection(payload) {
    const created = await uploadRoomInspection(payload)
    setBaselines((prev) => [created, ...prev])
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

          {isLiveDb && properties.length === 0 && activeView === 'overview' && (
            <BlurFade>
              <Card className="border-sky-200 bg-white">
                <CardContent className="flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <span className="rounded-lg bg-sky-50 p-2 text-[#0284C7]">
                      <Database className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-xs font-semibold text-[#0B1E4D]">
                        Your Supabase account is ready
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Add your first property manually or seed realistic Gujrat, Wazirabad and
                        Lahore units, tickets, quotes and rent records in one click.
                      </p>
                    </div>
                  </div>

                  <Button onClick={handleSeedPortfolio} disabled={isSeeding}>
                    {isSeeding ? 'Loading Sample Data...' : 'Load Sample Portfolio'}
                  </Button>
                </CardContent>
              </Card>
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
              />
            </BlurFade>
          )}
        </main>
      </div>
    </div>
  )
}
