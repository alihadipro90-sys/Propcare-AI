import { useState } from 'react'
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Menu,
  ReceiptText,
  RefreshCw,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'tickets', label: 'Tickets', icon: Wrench },
  { id: 'quotes', label: 'Quotes', icon: ReceiptText },
  { id: 'properties', label: 'Properties', icon: Building2 },
  { id: 'ledger', label: 'Rent & Baselines', icon: Wallet },
]

export function Sidebar({
  activeView,
  onViewChange,
  counts,
  userEmail,
  isLiveDb,
  isRefreshing,
  onRefresh,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) {
  const [pinnedOpen, setPinnedOpen] = useState(false)
  const [hovered, setHovered] = useState(false)

  const isExpanded = pinnedOpen || hovered

  function selectView(id) {
    onViewChange(id)
    onCloseMobile()
  }

  function renderNavItems(expanded) {
    return (
      <nav aria-label="Primary" className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeView === item.id
          const badgeValue =
            item.id === 'tickets'
              ? counts.tickets
              : item.id === 'quotes'
                ? counts.quotes
                : item.id === 'properties'
                  ? counts.properties
                  : item.id === 'ledger'
                    ? counts.rentRecords
                    : null

          return (
            <button
              key={item.id}
              type="button"
              title={!expanded ? item.label : undefined}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => selectView(item.id)}
              className={cn(
                'relative flex w-full items-center rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600',
                expanded ? 'justify-between px-2.5' : 'justify-center px-0',
                isActive
                  ? 'border-[#0B1E4D] bg-[#0B1E4D] text-white'
                  : 'border-transparent text-slate-600 hover:bg-sky-50/70 hover:text-[#0B1E4D]'
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    isActive ? 'text-sky-400' : 'text-slate-400'
                  )}
                  aria-hidden="true"
                />
                {expanded && <span className="whitespace-nowrap">{item.label}</span>}
              </span>

              {expanded && badgeValue !== null && (
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums',
                    isActive
                      ? 'bg-[#1E3A8A] text-sky-100'
                      : item.id === 'quotes' && counts.overchargeAlerts > 0
                        ? 'bg-red-50 text-red-700'
                        : 'bg-slate-100 text-slate-600'
                  )}
                >
                  {badgeValue}
                </span>
              )}

              {!expanded && item.id === 'quotes' && counts.overchargeAlerts > 0 && (
                <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-red-600" />
              )}
            </button>
          )
        })}
      </nav>
    )
  }

  function renderPanel(expanded, isMobile = false) {
    return (
      <div className="flex h-full flex-col justify-between bg-white px-3 py-4">
        <div className="space-y-6">
          <div className={cn('flex items-center', expanded ? 'justify-between px-1.5' : 'justify-center')}>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault()
                selectView('overview')
              }}
              className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <img
                src="/propcare-icon.png"
                alt="PropCare AI"
                className="h-8 w-8 shrink-0 object-contain"
              />
              {expanded && (
                <div className="flex items-baseline gap-1 whitespace-nowrap">
                  <span className="text-sm font-bold tracking-tight text-[#0B1E4D]">
                    PropCare
                  </span>
                  <span className="text-xs font-bold text-[#0284C7]">AI</span>
                </div>
              )}
            </a>

            {isMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {renderNavItems(expanded)}
        </div>

        {expanded ? (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-[#F4F7FB] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-500">Backend Database</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0B1E4D]">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    isLiveDb ? 'bg-emerald-600' : 'bg-red-500'
                  )}
                />
                {isLiveDb ? 'Connected' : 'Offline'}
              </span>
            </div>
            <div className="truncate font-mono text-[10px] text-slate-500">
              {userEmail || 'Authenticated session'}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-[#0B1E4D] hover:bg-sky-50/60 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={cn('h-3 w-3 text-[#0284C7]', isRefreshing && 'animate-spin')}
                  aria-hidden="true"
                />
                Sync
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <span
              title={isLiveDb ? 'Backend Connected' : 'Backend Offline'}
              className={cn(
                'h-2.5 w-2.5 rounded-full',
                isLiveDb ? 'bg-emerald-600' : 'bg-red-500'
              )}
            />
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Sync Database"
              aria-label="Sync Database"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-[#F4F7FB] text-[#0284C7] hover:bg-sky-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <aside
        className={cn(
          'relative hidden shrink-0 transition-[width] duration-200 ease-out lg:block',
          pinnedOpen ? 'w-56' : 'w-[68px]'
        )}
      >
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className={cn(
            'fixed top-0 left-0 z-30 h-dvh border-r border-slate-200 bg-white transition-[width,box-shadow] duration-200 ease-out',
            isExpanded ? 'w-56' : 'w-[68px]',
            !pinnedOpen && hovered && 'shadow-lg'
          )}
        >
          {renderPanel(isExpanded)}

          <button
            type="button"
            onClick={() => setPinnedOpen((prev) => !prev)}
            aria-expanded={pinnedOpen}
            aria-label={pinnedOpen ? 'Collapse sidebar' : 'Pin sidebar open'}
            title={pinnedOpen ? 'Collapse sidebar' : 'Keep sidebar open'}
            className="absolute top-5 -right-3 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B1E4D] shadow-xs transition-colors hover:border-[#0284C7] hover:bg-sky-50 hover:text-[#0284C7] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            {pinnedOpen ? (
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1E4D]/35"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-60 border-r border-slate-200 bg-white">
            {renderPanel(true, true)}
          </aside>
        </div>
      )}
    </>
  )
}

export function TopHeader({
  activeView,
  userName,
  isLiveDb,
  isRefreshing,
  onRefresh,
  onSignOut,
  onOpenMobile,
}) {
  const titles = {
    overview: 'Operations Overview',
    tickets: 'Maintenance Tickets',
    quotes: 'Contractor Quotes',
    properties: 'Properties',
    ledger: 'Rent Ledger & Room Baselines',
  }

  return (
    <header className="sticky top-0 z-20 flex h-13 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation"
          className="rounded-md border border-slate-200 p-1.5 text-[#0B1E4D] hover:bg-sky-50 lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
        <h1 className="text-sm font-semibold tracking-tight text-[#0B1E4D]">
          {titles[activeView] || 'Operations'}
        </h1>
      </div>

      <div className="flex items-center gap-2">
        {userName && (
          <span className="hidden rounded-md bg-[#F4F7FB] px-2.5 py-1 text-xs font-medium text-[#0B1E4D] sm:inline-block">
            {userName}
          </span>
        )}

        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium',
            isLiveDb
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-red-200 bg-red-50 text-red-700'
          )}
        >
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              isLiveDb ? 'bg-emerald-600' : 'bg-red-500'
            )}
          />
          {isLiveDb ? 'Database Live' : 'DB Offline'}
        </span>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0B1E4D] hover:bg-sky-50/70 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5 text-[#0284C7]', isRefreshing && 'animate-spin')}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Refresh</span>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  )
}
