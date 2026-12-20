import { FormEvent, useCallback, useEffect, useState } from 'react'
import PriceDisplay from '../components/PriceDisplay'
import { Tour } from '../data/tours'
import { Vehicle } from '../data/vehicles'
import {
  adminLogin,
  adminLogout,
  adminMe,
  bookingsExportCsvUrl,
  fetchAdminAuditLogs,
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchAdminPricing,
  fetchAdminSettings,
  fetchDashboard,
  saveAdminPricing,
  saveAdminSettings,
  updateAdminBooking,
  updateAdminCustomer,
} from '../lib/api'
import type { PriceMode, PriceUnit, ServicePrice } from '../lib/pricing'
import {
  AdminUser,
  AuditLogRecord,
  BOOKING_STATUSES,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DashboardMetrics,
} from '../lib/types'

interface AdminPageProps {
  tours: Tour[]
  vehicles: Vehicle[]
  onBack: () => void
  onPricingSaved: () => void
}

type AdminTab = 'dashboard' | 'bookings' | 'customers' | 'pricing' | 'settings' | 'audit'

export default function AdminPage({ tours, vehicles, onBack, onPricingSaved }: AdminPageProps) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [backendOffline, setBackendOffline] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTab] = useState<AdminTab>('dashboard')
  const [dashboard, setDashboard] = useState<DashboardMetrics | null>(null)
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [pricingMap, setPricingMap] = useState<Record<string, ServicePrice>>({})
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([])
  const [notice, setNotice] = useState('')

  const loadData = useCallback(async (activeTab: AdminTab, filter = statusFilter) => {
    setNotice('')
    if (activeTab === 'dashboard') {
      const res = await fetchDashboard()
      if (res.ok && res.data) setDashboard(res.data)
    } else if (activeTab === 'bookings') {
      const res = await fetchAdminBookings(filter)
      if (res.ok && res.data) setBookings(res.data.bookings)
    } else if (activeTab === 'customers') {
      const res = await fetchAdminCustomers()
      if (res.ok && res.data) setCustomers(res.data.customers)
    } else if (activeTab === 'pricing') {
      const next: Record<string, ServicePrice> = {}
      tours.forEach(t => { next[`tour:${t.id}`] = { ...t.pricing } })
      vehicles.forEach(v => { next[`vehicle:${v.id}`] = { ...v.pricing } })
      const res = await fetchAdminPricing()
      if (res.ok && res.data) {
        res.data.items.forEach(item => {
          next[`${item.entityType}:${item.entityId}`] = item.pricing
        })
      }
      setPricingMap(next)
    } else if (activeTab === 'settings') {
      const res = await fetchAdminSettings()
      if (res.ok && res.data) setSettings(res.data.settings)
    } else if (activeTab === 'audit') {
      const res = await fetchAdminAuditLogs()
      if (res.ok && res.data) setAuditLogs(res.data.logs)
    }
  }, [statusFilter, tours, vehicles])

  useEffect(() => {
    let active = true
    adminMe().then(res => {
      if (!active) return
      if (res.backendUnavailable) setBackendOffline(true)
      if (res.ok && res.data) setUser(res.data.user)
      setCheckingAuth(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (user) {
      loadData(tab, statusFilter)
    }
  }, [user, tab, statusFilter, loadData])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setLoggingIn(true)
    const res = await adminLogin(email.trim(), password)
    setLoggingIn(false)
    if (res.backendUnavailable) {
      setBackendOffline(true)
      setAuthError('Cloudflare Worker API & D1 database are not attached in this static preview environment.')
      return
    }
    if (!res.ok || !res.data) {
      setAuthError(res.error || 'Login failed.')
      return
    }
    setPassword('')
    setUser(res.data.user)
  }

  const handleLogout = async () => {
    await adminLogout()
    setUser(null)
    setEmail('')
    setPassword('')
  }

  const handleSavePricing = async (entityType: 'tour' | 'vehicle', entityId: string) => {
    const key = `${entityType}:${entityId}`
    const pricing = pricingMap[key]
    if (!pricing) return
    const res = await saveAdminPricing(entityType, entityId, pricing)
    if (res.ok) {
      setNotice(`Saved pricing for ${entityId}.`)
      onPricingSaved()
    } else {
      setNotice(res.error || 'Failed to save pricing.')
    }
  }

  const updateLocalPrice = (key: string, patch: Partial<ServicePrice>) => {
    setPricingMap(prev => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }))
  }

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault()
    const res = await saveAdminSettings(settings)
    setNotice(res.ok ? 'Settings saved.' : res.error || 'Failed to save settings.')
  }

  if (checkingAuth) {
    return <div className="mx-auto max-w-4xl px-4 py-16 text-sm text-ink/70">Checking session…</div>
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-md px-4 py-16">
        <button type="button" onClick={onBack} className="mb-6 text-sm font-semibold text-teal hover:underline">
          ← Back to Website
        </button>
        <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm">
          <h1 className="font-serif text-3xl font-bold text-teal-dark">Admin CMS &amp; CRM</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink/70">
            Authenticated via Cloudflare Worker HttpOnly sessions + D1 PBKDF2-SHA256 users. No default passwords exist in source code.
          </p>

          {backendOffline && (
            <div className="mt-4 rounded-xl border border-amber bg-amber-soft/50 p-3 text-xs leading-relaxed text-ink">
              <strong>Static preview detected:</strong> To sign in and manage bookings, CRM, pricing, and CMS data, deploy this project with Cloudflare Workers + D1 (`wrangler.jsonc`) and bootstrap your first admin account with <code>scripts/bootstrap-admin.mjs</code>.
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <label className="block text-sm font-medium">
              Email
              <input
                type="email"
                required
                autoComplete="username"
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-sm"
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-sm"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>
            {authError && <p role="alert" className="text-xs font-medium text-red-700">{authError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-teal py-2.5 text-sm font-bold text-white hover:bg-teal-dark disabled:opacity-60"
            >
              {loggingIn ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    )
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'bookings', label: 'Bookings' },
    { id: 'customers', label: 'CRM Customers' },
    { id: 'pricing', label: 'Pricing Manager' },
    { id: 'settings', label: 'Settings' },
    { id: 'audit', label: 'Audit Logs' },
  ]

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand pb-5">
        <div>
          <h1 className="font-serif text-3xl font-bold text-teal-dark">DAD Explore Admin</h1>
          <p className="text-xs text-ink/70">
            Signed in as <strong>{user.email}</strong> ({user.role})
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onBack} className="rounded-full border border-sand bg-white px-4 py-1.5 text-xs font-semibold hover:border-teal">
            View Site
          </button>
          <button type="button" onClick={handleLogout} className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-ivory">
            Sign Out
          </button>
        </div>
      </div>

      <nav className="mt-5 flex flex-wrap gap-2" aria-label="Admin sections">
        {tabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === t.id ? 'bg-teal text-white' : 'border border-sand bg-white text-ink hover:border-teal'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {notice && (
        <div role="status" className="mt-4 rounded-xl border border-teal/40 bg-teal/5 px-4 py-2.5 text-xs font-medium text-teal-dark">
          {notice}
        </div>
      )}

      {tab === 'dashboard' && dashboard && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Total Bookings', value: dashboard.totalBookings },
              { label: 'New Inquiries', value: dashboard.newInquiries },
              { label: 'Confirmed', value: dashboard.confirmedBookings },
              { label: 'Completed Tours', value: dashboard.completedTours },
              { label: 'Cancelled', value: dashboard.cancelledBookings },
              { label: 'Confirmed Revenue (USD)', value: `$${dashboard.revenueUsd.toFixed(2)}` },
            ].map(stat => (
              <div key={stat.label} className="rounded-2xl border border-sand bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/60">{stat.label}</p>
                <p className="mt-1 font-serif text-3xl font-bold text-teal-dark">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-sand bg-white p-5">
              <h2 className="font-serif text-lg font-bold text-ink">Popular Tours</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {dashboard.popularTours.map(p => (
                  <li key={p.tourName} className="flex justify-between border-b border-sand pb-1.5">
                    <span>{p.tourName}</span>
                    <span className="font-bold text-teal-dark">{p.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5">
              <h2 className="font-serif text-lg font-bold text-ink">Recent Activities</h2>
              <ul className="mt-3 space-y-2 text-xs">
                {dashboard.recentActivities.map(a => (
                  <li key={a.id} className="border-b border-sand pb-1.5">
                    <span className="font-bold text-teal-dark">{a.action}</span> · {a.entityType} {a.entityId ?? ''}{' '}
                    <span className="text-ink/55">({a.createdAt})</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              className="rounded-lg border border-sand bg-white px-3 py-2 text-xs font-medium"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              {BOOKING_STATUSES.map(s => (
                <option key={s.value} value={s.value}>{s.labelEn}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-full border border-teal px-4 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
              >
                Print / PDF
              </button>
              <a
                href={bookingsExportCsvUrl()}
                className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink"
              >
                Export CSV / Excel
              </a>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-sand bg-sand/40 text-ink/70">
                <tr>
                  <th className="p-3">Ref</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Service &amp; Date</th>
                  <th className="p-3">Quote (USD)</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {bookings.map(b => (
                  <tr key={b.id}>
                    <td className="p-3 font-bold text-teal-dark">{b.bookingCode}</td>
                    <td className="p-3">
                      <p className="font-semibold">{b.customerName}</p>
                      <p className="text-ink/60">{b.customerPhone}</p>
                    </td>
                    <td className="p-3">
                      <p className="font-medium">{b.tourName}</p>
                      <p className="text-ink/60">{b.travelDate || 'Flexible'} · {b.vehicleType} · {b.adults}A/{b.children}C</p>
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        defaultValue={b.quotedTotalUsd ?? b.estimatedTotalUsd ?? ''}
                        placeholder={b.priceMode === 'contact' ? 'Contact' : ''}
                        className="w-24 rounded border border-sand px-2 py-1"
                        onBlur={async e => {
                          const val = e.target.value.trim() ? Number(e.target.value) : null
                          await updateAdminBooking(b.id, { quotedTotalUsd: val })
                          setNotice(`Updated quote for ${b.bookingCode}`)
                        }}
                      />
                    </td>
                    <td className="p-3">
                      <select
                        value={b.status}
                        className="rounded border border-sand bg-white px-2 py-1"
                        onChange={async e => {
                          const nextStatus = e.target.value as BookingStatus
                          await updateAdminBooking(b.id, { status: nextStatus })
                          setNotice(`Updated status of ${b.bookingCode} → ${nextStatus}`)
                          loadData('bookings', statusFilter)
                        }}
                      >
                        {BOOKING_STATUSES.map(s => (
                          <option key={s.value} value={s.value}>{s.labelEn}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-ink/60">No bookings recorded yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-sand bg-white">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-sand bg-sand/40 text-ink/70">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Bookings</th>
                <th className="p-3">Segment</th>
                <th className="p-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {customers.map(c => (
                <tr key={c.id}>
                  <td className="p-3 font-semibold">{c.name}</td>
                  <td className="p-3">
                    <p>{c.phone}</p>
                    <p className="text-ink/60">{c.email ?? '-'}</p>
                  </td>
                  <td className="p-3 font-bold text-teal-dark">{c.bookingCount}</td>
                  <td className="p-3">
                    <select
                      defaultValue={c.segment}
                      className="rounded border border-sand px-2 py-1"
                      onChange={async e => {
                        await updateAdminCustomer(c.id, { segment: e.target.value })
                        setNotice(`Updated segment for ${c.name}`)
                      }}
                    >
                      <option value="lead">Lead</option>
                      <option value="repeat">Repeat</option>
                      <option value="vip">VIP</option>
                      <option value="group">Group</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <input
                      defaultValue={c.notes ?? ''}
                      placeholder="Add CRM note..."
                      className="w-full rounded border border-sand px-2 py-1"
                      onBlur={async e => {
                        await updateAdminCustomer(c.id, { notes: e.target.value })
                        setNotice(`Saved note for ${c.name}`)
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'pricing' && (
        <div className="mt-6 space-y-5">
          <p className="text-xs text-ink/75">
            Choose either <strong>Specific Price</strong> (optionally with an Original crossed-out price and Discounted selling price) or <strong>Contact</strong> (no numeric price displayed).
          </p>
          {[
            ...tours.map(t => ({ entityType: 'tour' as const, entityId: t.id, title: t.name })),
            ...vehicles.map(v => ({ entityType: 'vehicle' as const, entityId: v.id, title: v.nameEn })),
          ].map(item => {
            const key = `${item.entityType}:${item.entityId}`
            const p = pricingMap[key] ?? { mode: 'contact' as PriceMode, unit: 'per_person' as PriceUnit }
            return (
              <div key={key} className="rounded-2xl border border-sand bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-bold uppercase text-ink/70">
                      {item.entityType}
                    </span>
                    <h3 className="mt-1 font-serif text-lg font-bold text-ink">{item.title}</h3>
                  </div>
                  <PriceDisplay price={p} variant="inline" />
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <label className="text-xs font-medium">
                    Pricing Mode
                    <select
                      className="mt-1 w-full rounded border border-sand bg-ivory px-2 py-1.5"
                      value={p.mode}
                      onChange={e => updateLocalPrice(key, { mode: e.target.value as PriceMode })}
                    >
                      <option value="fixed">Specific price</option>
                      <option value="contact">Contact (no price)</option>
                    </select>
                  </label>

                  <label className="text-xs font-medium">
                    Unit
                    <select
                      className="mt-1 w-full rounded border border-sand bg-ivory px-2 py-1.5"
                      value={p.unit}
                      onChange={e => updateLocalPrice(key, { unit: e.target.value as PriceUnit })}
                    >
                      <option value="per_person">Per person (/pax)</option>
                      <option value="per_vehicle">Per vehicle (/car)</option>
                      <option value="package">Package</option>
                    </select>
                  </label>

                  {p.mode === 'fixed' && (
                    <>
                      <label className="text-xs font-medium">
                        Original Price (USD, optional)
                        <input
                          type="number"
                          min={0}
                          className="mt-1 w-full rounded border border-sand bg-ivory px-2 py-1.5"
                          value={p.originalAmountUsd ?? ''}
                          onChange={e =>
                            updateLocalPrice(key, {
                              originalAmountUsd: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                        />
                      </label>
                      <label className="text-xs font-medium">
                        Current / Sale Price (USD)
                        <input
                          type="number"
                          min={0}
                          className="mt-1 w-full rounded border border-sand bg-ivory px-2 py-1.5"
                          value={p.amountUsd ?? ''}
                          onChange={e =>
                            updateLocalPrice(key, {
                              amountUsd: e.target.value ? Number(e.target.value) : undefined,
                            })
                          }
                        />
                      </label>
                    </>
                  )}

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => handleSavePricing(item.entityType, item.entityId)}
                      className="w-full rounded-full bg-teal px-4 py-2 text-xs font-bold text-white hover:bg-teal-dark"
                    >
                      Save Price
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="mt-6 max-w-xl space-y-4 rounded-2xl border border-sand bg-white p-6">
          {['usd_to_vnd', 'subscribers_label', 'whatsapp_number', 'contact_email'].map(k => (
            <label key={k} className="block text-sm font-medium">
              {k}
              <input
                className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-sm"
                value={settings[k] ?? ''}
                onChange={e => setSettings(prev => ({ ...prev, [k]: e.target.value }))}
              />
            </label>
          ))}
          <button type="submit" className="rounded-full bg-teal px-6 py-2.5 text-sm font-bold text-white hover:bg-teal-dark">
            Save Settings
          </button>
        </form>
      )}

      {tab === 'audit' && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-sand bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sand bg-sand/40 text-ink/70">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">User</th>
                <th className="p-3">Action</th>
                <th className="p-3">Entity</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {auditLogs.map(log => (
                <tr key={log.id}>
                  <td className="p-3 text-ink/65">{log.createdAt}</td>
                  <td className="p-3">{log.userEmail ?? '-'}</td>
                  <td className="p-3 font-bold text-teal-dark">{log.action}</td>
                  <td className="p-3">{log.entityType} {log.entityId ?? ''}</td>
                  <td className="p-3 font-mono text-[11px]">{log.details ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
