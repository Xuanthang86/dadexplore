import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import BookingDetailModal from '../components/admin/BookingDetailModal'
import { FaqsManager, ReviewsManager, ToursManager, VehiclesManager } from '../components/admin/ContentEditors'
import PriceDisplay from '../components/PriceDisplay'
import { FaqItem } from '../data/faqs'
import { Review } from '../data/reviews'
import { Tour } from '../data/tours'
import { Vehicle } from '../data/vehicles'
import {
  adminLogin,
  adminLogout,
  adminMe,
  fetchAdminAuditLogs,
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchAdminSettings,
  fetchDashboard,
  saveAdminPricing,
  saveAdminSettings,
  updateAdminBooking,
  updateAdminCustomer,
} from '../lib/api'
import {
  exportCsv,
  getLocalAdminSession,
  localClearAuditLogs,
  localComputeDashboard,
  localCreateBooking,
  localDeleteBooking,
  localDeleteCustomer,
  localDeleteFaq,
  localDeleteReview,
  localDeleteStaff,
  localDeleteSubscriber,
  localDeleteTour,
  localDeleteVehicle,
  localLoadDemoData,
  localSaveFaq,
  localSavePricing,
  localSaveQuotation,
  localSaveReview,
  localSaveSettings,
  localSaveStaff,
  localSaveTour,
  localSaveVehicle,
  localSubscribeNewsletter,
  localUpdateBooking,
  localUpdateSubscriber,
  localUpsertCustomer,
  readLocalStore,
  setLocalAdminSession,
} from '../lib/localStore'
import { getDiscountPercent, PriceMode, PriceUnit, ServicePrice } from '../lib/pricing'
import {
  AdminUser,
  AuditLogRecord,
  BOOKING_STATUSES,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DashboardMetrics,
  NewsletterSubscriber,
  QuotationLineItem,
  ServiceType,
} from '../lib/types'

interface AdminPageProps {
  onBack: () => void
  onDataChanged: () => void
}

type AdminTab =
  | 'dashboard'
  | 'bookings'
  | 'customers'
  | 'tours'
  | 'vehicles'
  | 'pricing'
  | 'reviews'
  | 'faqs'
  | 'newsletter'
  | 'settings'
  | 'staff'
  | 'audit'

const fieldCls =
  'mt-1 block min-h-[2.4rem] w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none'

export default function AdminPage({ onBack, onDataChanged }: AdminPageProps) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [localMode, setLocalMode] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTab] = useState<AdminTab>('dashboard')
  const [notice, setNotice] = useState('')

  // Data state
  const [dashboard, setDashboard] = useState<DashboardMetrics | null>(null)
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [tours, setTours] = useState<Tour[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [pricingMap, setPricingMap] = useState<Record<string, ServicePrice>>({})
  const [reviews, setReviews] = useState<(Review & { published?: boolean })[]>([])
  const [faqs, setFaqs] = useState<(FaqItem & { published?: boolean })[]>([])
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([])
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [staff, setStaff] = useState<AdminUser[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([])

  // Filters & modals
  const [bookingSearch, setBookingSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null)
  const [showNewBooking, setShowNewBooking] = useState(false)
  const [newBk, setNewBk] = useState({
    serviceType: 'tour' as ServiceType,
    tourName: 'Da Nang City Tour',
    travelDate: '',
    adults: 2,
    children: 0,
    vehicleType: '4 seats',
    pickupLocation: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    notes: '',
  })

  const [customerSearch, setCustomerSearch] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('all')
  const [showNewCustomer, setShowNewCustomer] = useState(false)
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', country: '', segment: 'lead', notes: '' })

  const [subEmail, setSubEmail] = useState('')
  const [subSearch, setSubSearch] = useState('')
  const [auditSearch, setAuditSearch] = useState('')
  const [newStaff, setNewStaff] = useState({ name: '', email: '', role: 'staff' as AdminUser['role'] })

  const flash = useCallback((msg: string) => {
    setNotice(msg)
    window.setTimeout(() => setNotice(prev => (prev === msg ? '' : prev)), 3500)
  }, [])

  const reloadLocal = useCallback(() => {
    const store = readLocalStore()
    setDashboard(localComputeDashboard())
    setBookings(store.bookings)
    setCustomers(store.customers)
    setTours(store.tours)
    setVehicles(store.vehicles)
    const pMap: Record<string, ServicePrice> = {}
    store.tours.forEach(t => {
      pMap[`tour:${t.id}`] = store.pricingOverrides[`tour:${t.id}`] ?? { ...t.pricing }
    })
    store.vehicles.forEach(v => {
      pMap[`vehicle:${v.id}`] = store.pricingOverrides[`vehicle:${v.id}`] ?? { ...v.pricing }
    })
    setPricingMap(pMap)
    setReviews(store.reviews)
    setFaqs(store.faqs)
    setSubscribers(store.subscribers)
    setSettings(store.settings)
    setStaff(store.staff)
    setAuditLogs(store.auditLogs)
  }, [])

  const loadRemoteOrLocal = useCallback(async () => {
    if (localMode) {
      reloadLocal()
      return
    }
    reloadLocal()
    const [dRes, bRes, cRes, sRes, aRes] = await Promise.all([
      fetchDashboard(),
      fetchAdminBookings(statusFilter),
      fetchAdminCustomers(),
      fetchAdminSettings(),
      fetchAdminAuditLogs(),
    ])
    if (dRes.ok && dRes.data) setDashboard(dRes.data)
    if (bRes.ok && bRes.data) setBookings(bRes.data.bookings)
    if (cRes.ok && cRes.data) setCustomers(cRes.data.customers)
    if (sRes.ok && sRes.data) setSettings(prev => ({ ...prev, ...sRes.data!.settings }))
    if (aRes.ok && aRes.data) setAuditLogs(aRes.data.logs)
  }, [localMode, reloadLocal, statusFilter])

  useEffect(() => {
    let active = true
    adminMe().then(res => {
      if (!active) return
      if (res.ok && res.data) {
        setUser(res.data.user)
        setLocalMode(false)
      } else {
        setLocalMode(true)
        const saved = getLocalAdminSession()
        if (saved) setUser(saved)
      }
      setCheckingAuth(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (user) loadRemoteOrLocal()
  }, [user, tab, loadRemoteOrLocal])

  const enterLocalWorkspace = () => {
    const owner: AdminUser = {
      id: 'owner-local',
      email: email.trim().toLowerCase() || 'owner@dadexplore.local',
      name: 'DAD Explore Owner',
      role: 'super_admin',
      active: 1,
    }
    setLocalAdminSession(owner)
    setLocalMode(true)
    setUser(owner)
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setLoggingIn(true)
    const res = await adminLogin(email.trim(), password)
    setLoggingIn(false)
    if (res.backendUnavailable) {
      enterLocalWorkspace()
      return
    }
    if (!res.ok || !res.data) {
      setAuthError(res.error || 'Dang nhap that bai.')
      return
    }
    setPassword('')
    setLocalMode(false)
    setUser(res.data.user)
  }

  const handleLogout = async () => {
    if (localMode) {
      setLocalAdminSession(null)
    } else {
      await adminLogout()
    }
    setUser(null)
    setEmail('')
    setPassword('')
  }

  const notifyAndSync = (msg: string) => {
    reloadLocal()
    onDataChanged()
    flash(msg)
  }

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase()
    return bookings.filter(b => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false
      if (serviceFilter !== 'all' && b.serviceType !== serviceFilter) return false
      if (!q) return true
      return (
        b.bookingCode.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.tourName.toLowerCase().includes(q)
      )
    })
  }, [bookings, statusFilter, serviceFilter, bookingSearch])

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    return customers.filter(c => {
      if (segmentFilter !== 'all' && c.segment !== segmentFilter) return false
      if (!q) return true
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.country ?? '').toLowerCase().includes(q)
      )
    })
  }, [customers, segmentFilter, customerSearch])

  const filteredSubscribers = useMemo(() => {
    const q = subSearch.trim().toLowerCase()
    return subscribers.filter(s => !q || s.email.toLowerCase().includes(q))
  }, [subscribers, subSearch])

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase()
    return auditLogs.filter(
      l =>
        !q ||
        l.action.toLowerCase().includes(q) ||
        (l.userEmail ?? '').toLowerCase().includes(q) ||
        (l.entityId ?? '').toLowerCase().includes(q) ||
        (l.details ?? '').toLowerCase().includes(q)
    )
  }, [auditLogs, auditSearch])

  if (checkingAuth) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-ink/70">Đang kiểm tra phiên Admin...</div>
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-md px-4 py-16">
        <button type="button" onClick={onBack} className="mb-6 text-sm font-semibold text-teal hover:underline">
          ← Quay lại Website
        </button>
        <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal text-xs font-bold text-ivory">
            DAD
          </div>
          <h1 className="mt-3 font-serif text-3xl font-bold text-teal-dark">Admin CMS &amp; CRM</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink/75">
            Quản trị toàn diện đơn đặt dịch vụ, báo giá, khách hàng CRM, tour, xe riêng, bảng giá, đánh giá, FAQ, bản tin, SEO và mã theo dõi quảng cáo.
          </p>

          <div className="mt-5 rounded-xl border border-teal/30 bg-teal/5 p-4 text-xs leading-relaxed text-ink">
            <p className="font-bold text-teal-dark">Chế độ Workspace Nội bộ sẵn sàng</p>
            <p className="mt-1">
              Mọi thay đổi được lưu trực tiếp trong trình duyệt (localStorage) và đồng bộ ngay ra website chính. Không có mật khẩu cứng trong mã nguồn.
            </p>
            <button
              type="button"
              onClick={enterLocalWorkspace}
              className="mt-3 w-full rounded-full bg-teal px-5 py-2.5 text-center text-sm font-bold text-white shadow-sm hover:bg-teal-dark"
            >
              Mở Admin Workspace ngay
            </button>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-3 border-t border-sand pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/55">
              Hoặc đăng nhập API máy chủ (Cloudflare Worker / D1)
            </p>
            <label className="block text-xs font-medium">
              Email
              <input
                type="email"
                required
                autoComplete="username"
                className={fieldCls}
                value={email}
                onChange={e => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-xs font-medium">
              Mật khẩu
              <input
                type="password"
                required
                autoComplete="current-password"
                className={fieldCls}
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>
            {authError && <p role="alert" className="text-xs font-medium text-red-700">{authError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full border border-teal px-5 py-2 text-xs font-bold text-teal hover:bg-teal hover:text-white disabled:opacity-60"
            >
              {loggingIn ? 'Đang đăng nhập...' : 'Đăng nhập API Server'}
            </button>
          </form>
        </div>
      </section>
    )
  }

  const tabs: { id: AdminTab; label: string; count?: number }[] = [
    { id: 'dashboard', label: 'Tổng quan' },
    { id: 'bookings', label: 'Đặt dịch vụ', count: bookings.length },
    { id: 'customers', label: 'Khách CRM', count: customers.length },
    { id: 'tours', label: 'Quản lý Tour', count: tours.length },
    { id: 'vehicles', label: 'Đội xe', count: vehicles.length },
    { id: 'pricing', label: 'Bảng giá' },
    { id: 'reviews', label: 'Đánh giá', count: reviews.length },
    { id: 'faqs', label: 'FAQ', count: faqs.length },
    { id: 'newsletter', label: 'Bản tin', count: subscribers.length },
    { id: 'settings', label: 'Cài đặt & SEO/Ads' },
    { id: 'staff', label: 'Nhân sự', count: staff.length },
    { id: 'audit', label: 'Nhật ký' },
  ]

  const usdToVnd = Number(settings.usd_to_vnd) || 25000

  const handleUpdateBooking = async (id: string, patch: Partial<BookingRecord> & { statusNote?: string }) => {
    if (!localMode) {
      await updateAdminBooking(id, {
        status: patch.status,
        assignedTo: patch.assignedTo ?? undefined,
        internalNotes: patch.internalNotes ?? undefined,
        quotedTotalUsd: patch.quotedTotalUsd,
      })
    }
    const updated = localUpdateBooking(id, patch)
    if (updated) setSelectedBooking(updated)
    notifyAndSync(`Đã cập nhật đơn ${updated?.bookingCode ?? id}.`)
  }

  const handleCreateManualBooking = (e: FormEvent) => {
    e.preventDefault()
    if (!newBk.customerName.trim() || !newBk.customerPhone.trim()) return
    localCreateBooking(
      {
        serviceType: newBk.serviceType,
        tourName: newBk.tourName,
        travelDate: newBk.travelDate || undefined,
        adults: newBk.adults,
        children: newBk.children,
        vehicleType: newBk.vehicleType,
        pickupLocation: newBk.pickupLocation || undefined,
        optionalServices: [],
        customerName: newBk.customerName.trim(),
        customerPhone: newBk.customerPhone.trim(),
        customerEmail: newBk.customerEmail.trim() || undefined,
        notes: newBk.notes.trim() || undefined,
        currency: 'USD',
        priceMode: 'contact',
        estimatedTotalUsd: null,
        lang: 'vi',
        attribution: { utm_source: 'admin_manual' },
      },
      user
    )
    setShowNewBooking(false)
    setNewBk({
      serviceType: 'tour',
      tourName: tours[0]?.name ?? 'Da Nang City Tour',
      travelDate: '',
      adults: 2,
      children: 0,
      vehicleType: '4 seats',
      pickupLocation: '',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      notes: '',
    })
    notifyAndSync('Đã tạo đơn đặt dịch vụ mới.')
  }

  const handleSavePricing = async (entityType: 'tour' | 'vehicle', entityId: string) => {
    const key = `${entityType}:${entityId}`
    const pricing = pricingMap[key]
    if (!pricing) return
    if (!localMode) {
      await saveAdminPricing(entityType, entityId, pricing)
    }
    localSavePricing(entityType, entityId, pricing)
    notifyAndSync(`Đã lưu giá cho ${entityId} và đồng bộ ra website.`)
  }

  const updateLocalPrice = (key: string, patch: Partial<ServicePrice>) => {
    setPricingMap(prev => ({
      ...prev,
      [key]: { ...prev[key], ...patch },
    }))
  }

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault()
    if (!localMode) {
      await saveAdminSettings(settings)
    }
    localSaveSettings(settings)
    notifyAndSync('Đã lưu cài đặt website, SEO & mã quảng cáo.')
  }

  const exportBookings = () => {
    exportCsv(
      'dad-explore-bookings.csv',
      ['Ref', 'Status', 'Service', 'Tour', 'Date', 'Adults', 'Children', 'Vehicle', 'Customer', 'Phone', 'Email', 'QuoteUSD', 'Source', 'CreatedAt'],
      filteredBookings.map(b => [
        b.bookingCode,
        b.status,
        b.serviceType,
        b.tourName,
        b.travelDate ?? '',
        b.adults,
        b.children,
        b.vehicleType,
        b.customerName,
        b.customerPhone,
        b.customerEmail ?? '',
        b.quotedTotalUsd ?? b.estimatedTotalUsd ?? '',
        b.attribution?.utm_source ?? (b.attribution?.fbclid ? 'facebook' : b.attribution?.gclid ? 'google' : 'direct'),
        b.createdAt,
      ])
    )
  }

  const exportCustomers = () => {
    exportCsv(
      'dad-explore-customers.csv',
      ['Name', 'Phone', 'Email', 'Country', 'Segment', 'Bookings', 'SpentUSD', 'Notes', 'CreatedAt'],
      filteredCustomers.map(c => [c.name, c.phone, c.email ?? '', c.country ?? '', c.segment, c.bookingCount, c.totalSpentUsd ?? 0, c.notes ?? '', c.createdAt])
    )
  }

  const exportSubscribers = () => {
    exportCsv(
      'dad-explore-subscribers.csv',
      ['Email', 'Lang', 'Status', 'Source', 'CreatedAt'],
      filteredSubscribers.map(s => [s.email, s.lang, s.status, s.source ?? '', s.createdAt])
    )
  }

  return (
    <div className="min-h-screen bg-ivory">
      {/* Admin Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-sand bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal text-xs font-bold text-ivory">
              DAD
            </span>
            <div>
              <h1 className="font-serif text-lg font-bold leading-tight text-teal-dark">DAD Explore Admin</h1>
              <p className="text-[11px] text-ink/65">
                {user.name} ({user.role}) - {localMode ? 'Local Workspace (đồng bộ trực tiếp)' : 'Cloud API'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="rounded-full border border-teal px-4 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
            >
              Xem Website
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-ivory hover:opacity-90"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 lg:grid lg:grid-cols-12 lg:gap-6">
        {/* Sidebar / Mobile tabs */}
        <aside className="no-print lg:col-span-2">
          <nav className="flex gap-1.5 overflow-x-auto pb-2 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible" aria-label="Menu Admin">
            {tabs.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-teal text-white shadow-sm'
                    : 'border border-sand bg-white text-ink hover:border-teal lg:border-transparent lg:bg-transparent lg:hover:bg-white'
                }`}
              >
                <span className="whitespace-nowrap">{t.label}</span>
                {typeof t.count === 'number' && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === t.id ? 'bg-white/20 text-white' : 'bg-sand text-ink/70'}`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="mt-4 min-w-0 lg:col-span-10 lg:mt-0">
          {notice && (
            <div role="status" className="no-print mb-4 rounded-xl border border-teal/40 bg-teal/10 px-4 py-2.5 text-xs font-semibold text-teal-dark">
              {notice}
            </div>
          )}

          {/* 1. DASHBOARD */}
          {tab === 'dashboard' && dashboard && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-ink">Tổng quan kinh doanh</h2>
                  <p className="text-xs text-ink/65">Theo dõi đơn hàng, doanh thu, nguồn quảng cáo và hoạt động hệ thống.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewBooking(true)}
                    className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white hover:bg-teal-dark"
                  >
                    + Tạo đơn mới
                  </button>
                  {bookings.length === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        localLoadDemoData()
                        notifyAndSync('Đã nạp dữ liệu mẫu để kiểm thử bảng điều khiển.')
                      }}
                      className="rounded-full border border-amber bg-amber-soft/60 px-4 py-2 text-xs font-bold text-ink hover:bg-amber-soft"
                    >
                      Nạp dữ liệu mẫu demo
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Tổng đơn đặt', value: dashboard.totalBookings, sub: `${dashboard.newInquiries} yêu cầu mới` },
                  { label: 'Đã xác nhận / Hoàn thành', value: dashboard.confirmedBookings + dashboard.completedTours, sub: `Tỷ lệ chốt: ${dashboard.conversionRate ?? 0}%` },
                  { label: 'Doanh thu đã chốt', value: `$${dashboard.revenueUsd.toFixed(0)}`, sub: `${Math.round(dashboard.revenueUsd * usdToVnd).toLocaleString('vi-VN')}₫` },
                  { label: 'Doanh thu tiềm năng', value: `$${(dashboard.pipelineUsd ?? 0).toFixed(0)}`, sub: `${dashboard.customerCount ?? 0} khách CRM · ${dashboard.subscriberCount ?? 0} email` },
                ].map(card => (
                  <div key={card.label} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/60">{card.label}</p>
                    <p className="mt-1 font-serif text-3xl font-bold text-teal-dark">{card.value}</p>
                    <p className="mt-1 text-xs text-ink/65">{card.sub}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-2xl border border-sand bg-white p-5">
                  <h3 className="font-serif text-lg font-bold text-ink">Nguồn khách hàng &amp; Quảng cáo</h3>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {(dashboard.sourceBreakdown ?? []).map(src => {
                      const pct = dashboard.totalBookings > 0 ? Math.round((src.count / dashboard.totalBookings) * 100) : 0
                      return (
                        <div key={src.source}>
                          <div className="flex justify-between font-medium">
                            <span className="capitalize">{src.source}</span>
                            <span>{src.count} đơn ({pct}%)</span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand">
                            <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                    {(!dashboard.sourceBreakdown || dashboard.sourceBreakdown.length === 0) && (
                      <p className="text-ink/60">Chưa có dữ liệu nguồn khách hàng.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-sand bg-white p-5">
                  <h3 className="font-serif text-lg font-bold text-ink">Tour / Dịch vụ được đặt nhiều</h3>
                  <ul className="mt-3 space-y-2 text-xs">
                    {dashboard.popularTours.map(p => (
                      <li key={p.tourName} className="flex justify-between border-b border-sand pb-1.5">
                        <span className="font-medium">{p.tourName}</span>
                        <span className="font-bold text-teal-dark">{p.count} đơn</span>
                      </li>
                    ))}
                    {dashboard.popularTours.length === 0 && (
                      <li className="text-ink/60">Chưa có đơn đặt nào.</li>
                    )}
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl border border-sand bg-white p-5">
                <h3 className="font-serif text-lg font-bold text-ink">Hoạt động gần đây</h3>
                <ul className="mt-3 divide-y divide-sand text-xs">
                  {dashboard.recentActivities.slice(0, 8).map(a => (
                    <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span>
                        <strong className="text-teal-dark">{a.action}</strong> - {a.entityType} {a.entityId ?? ''}
                      </span>
                      <span className="text-ink/55">{a.createdAt}</span>
                    </li>
                  ))}
                  {dashboard.recentActivities.length === 0 && (
                    <li className="py-2 text-ink/60">Chưa có hoạt động nào.</li>
                  )}
                </ul>
              </div>
            </div>
          )}

          {/* 2. BOOKINGS */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    className="min-h-[2.25rem] rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                    placeholder="Tìm mã đơn, tên, SĐT, tour..."
                    value={bookingSearch}
                    onChange={e => setBookingSearch(e.target.value)}
                  />
                  <select
                    className="rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                  >
                    <option value="all">Tất cả trạng thái</option>
                    {BOOKING_STATUSES.map(s => (
                      <option key={s.value} value={s.value}>{s.labelVi}</option>
                    ))}
                  </select>
                  <select
                    className="rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                    value={serviceFilter}
                    onChange={e => setServiceFilter(e.target.value)}
                  >
                    <option value="all">Tất cả dịch vụ</option>
                    <option value="tour">Tour</option>
                    <option value="private_car">Thuê xe riêng</option>
                    <option value="airport_transfer">Sân bay DAD</option>
                    <option value="custom">Thiết kế riêng</option>
                  </select>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setShowNewBooking(true)} className="rounded-full bg-teal px-4 py-1.5 text-xs font-bold text-white">
                    + Tạo đơn
                  </button>
                  <button type="button" onClick={() => window.print()} className="rounded-full border border-teal px-4 py-1.5 text-xs font-semibold text-teal">
                    In / PDF
                  </button>
                  <button type="button" onClick={exportBookings} className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink">
                    Xuất CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-sand bg-sand/40 text-ink/70">
                    <tr>
                      <th className="p-3">Mã đơn</th>
                      <th className="p-3">Khách hàng</th>
                      <th className="p-3">Dịch vụ &amp; Ngày</th>
                      <th className="p-3">Nguồn</th>
                      <th className="p-3">Báo giá (USD)</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand">
                    {filteredBookings.map(b => {
                      const src =
                        b.attribution?.utm_source ||
                        (b.attribution?.fbclid ? 'facebook' : b.attribution?.gclid ? 'google' : 'direct')
                      return (
                        <tr key={b.id} className="hover:bg-ivory/60">
                          <td className="p-3 font-bold text-teal-dark">{b.bookingCode}</td>
                          <td className="p-3">
                            <p className="font-semibold">{b.customerName}</p>
                            <p className="text-ink/60">{b.customerPhone}</p>
                          </td>
                          <td className="p-3">
                            <p className="font-medium">{b.tourName}</p>
                            <p className="text-ink/60">{b.travelDate || 'Linh hoạt'} · {b.vehicleType} · {b.adults}A/{b.children}C</p>
                          </td>
                          <td className="p-3 capitalize text-ink/70">{src}</td>
                          <td className="p-3 font-semibold">
                            {b.quotedTotalUsd ?? b.estimatedTotalUsd ? `$${b.quotedTotalUsd ?? b.estimatedTotalUsd}` : 'Liên hệ'}
                          </td>
                          <td className="p-3">
                            <select
                              value={b.status}
                              className="rounded border border-sand bg-white px-2 py-1 text-xs"
                              onChange={e => handleUpdateBooking(b.id, { status: e.target.value as BookingStatus })}
                            >
                              {BOOKING_STATUSES.map(s => (
                                <option key={s.value} value={s.value}>{s.labelVi}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              className="rounded-full border border-teal px-3 py-1 font-semibold text-teal hover:bg-teal hover:text-white"
                            >
                              Chi tiết / Báo giá
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                    {filteredBookings.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-ink/60">
                          Chưa có đơn đặt dịch vụ nào khớp bộ lọc.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. CRM CUSTOMERS */}
          {tab === 'customers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <input
                    className="min-h-[2.25rem] rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                    placeholder="Tìm tên, SĐT, email, quốc gia..."
                    value={customerSearch}
                    onChange={e => setCustomerSearch(e.target.value)}
                  />
                  <select
                    className="rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                    value={segmentFilter}
                    onChange={e => setSegmentFilter(e.target.value)}
                  >
                    <option value="all">Tất cả phân loại</option>
                    <option value="lead">Lead</option>
                    <option value="repeat">Khách quay lại</option>
                    <option value="vip">VIP</option>
                    <option value="group">Đoàn / Group</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowNewCustomer(true)} className="rounded-full bg-teal px-4 py-1.5 text-xs font-bold text-white">
                    + Thêm khách
                  </button>
                  <button type="button" onClick={exportCustomers} className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink">
                    Xuất CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-sand bg-sand/40 text-ink/70">
                    <tr>
                      <th className="p-3">Khách hàng</th>
                      <th className="p-3">Liên hệ</th>
                      <th className="p-3">Số đơn / Chi tiêu</th>
                      <th className="p-3">Phân loại</th>
                      <th className="p-3">Ghi chú CRM</th>
                      <th className="p-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand">
                    {filteredCustomers.map(c => (
                      <tr key={c.id}>
                        <td className="p-3">
                          <p className="font-semibold">{c.name}</p>
                          <p className="text-ink/55">{c.country || '-'}</p>
                        </td>
                        <td className="p-3">
                          <p>{c.phone}</p>
                          <p className="text-ink/60">{c.email || '-'}</p>
                        </td>
                        <td className="p-3">
                          <span className="font-bold text-teal-dark">{c.bookingCount} đơn</span>
                          <span className="text-ink/60"> - ${(c.totalSpentUsd ?? 0).toFixed(0)}</span>
                        </td>
                        <td className="p-3">
                          <select
                            value={c.segment}
                            className="rounded border border-sand bg-white px-2 py-1"
                            onChange={async e => {
                              if (!localMode) await updateAdminCustomer(c.id, { segment: e.target.value })
                              localUpsertCustomer({ ...c, segment: e.target.value })
                              notifyAndSync(`Đã cập nhật phân loại cho ${c.name}.`)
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
                            placeholder="Thêm ghi chú..."
                            className="w-full rounded border border-sand px-2 py-1"
                            onBlur={async e => {
                              if (!localMode) await updateAdminCustomer(c.id, { notes: e.target.value })
                              localUpsertCustomer({ ...c, notes: e.target.value })
                              flash(`Đã lưu ghi chú cho ${c.name}.`)
                            }}
                          />
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1.5">
                            <a
                              href={`https://wa.me/${c.phone.replace(/[^\d]/g, '')}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-full bg-teal px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              WA
                            </a>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Xóa khách hàng "${c.name}"?`)) {
                                  localDeleteCustomer(c.id)
                                  notifyAndSync(`Đã xóa khách hàng ${c.name}.`)
                                }
                              }}
                              className="rounded-full border border-red-200 px-2.5 py-1 text-[11px] text-red-700"
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <tr><td colSpan={6} className="p-8 text-center text-ink/60">Chưa có khách hàng nào.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. TOURS CMS */}
          {tab === 'tours' && (
            <ToursManager
              tours={tours}
              onSave={tour => {
                localSaveTour(tour)
                notifyAndSync(`Đã lưu tour "${tour.nameVi}" và cập nhật ra website.`)
              }}
              onDelete={id => {
                localDeleteTour(id)
                notifyAndSync('Đã xóa tour.')
              }}
            />
          )}

          {/* 5. VEHICLES CMS */}
          {tab === 'vehicles' && (
            <VehiclesManager
              vehicles={vehicles}
              onSave={vehicle => {
                localSaveVehicle(vehicle)
                notifyAndSync(`Đã lưu xe "${vehicle.nameVi}".`)
              }}
              onDelete={id => {
                localDeleteVehicle(id)
                notifyAndSync('Đã xóa xe.')
              }}
            />
          )}

          {/* 6. PRICING MANAGER */}
          {tab === 'pricing' && (
            <div className="space-y-4">
              <p className="text-xs text-ink/75">
                Cấu hình <strong>Giá cụ thể</strong> (kèm giá gốc gạch ngang, % giảm giá tự tính, phụ thu cuối tuần/lễ, tỷ lệ trẻ em) hoặc chế độ <strong>Liên hệ</strong>. Lưu sẽ đồng bộ trực tiếp ra website.
              </p>
              {[
                ...tours.map(t => ({ entityType: 'tour' as const, entityId: t.id, title: `${t.nameVi} (${t.name})` })),
                ...vehicles.map(v => ({ entityType: 'vehicle' as const, entityId: v.id, title: `${v.nameVi} (${v.nameEn})` })),
              ].map(item => {
                const key = `${item.entityType}:${item.entityId}`
                const p = pricingMap[key] ?? { mode: 'contact' as PriceMode, unit: 'per_person' as PriceUnit }
                const discountPct = getDiscountPercent(p)
                return (
                  <div key={key} className="rounded-2xl border border-sand bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-bold uppercase text-ink/70">
                          {item.entityType === 'tour' ? 'Tour' : 'Xe riêng'}
                        </span>
                        <h3 className="mt-1 font-serif text-lg font-bold text-ink">{item.title}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        {discountPct > 0 && (
                          <span className="rounded bg-amber px-2 py-0.5 text-xs font-bold text-ink">-{discountPct}%</span>
                        )}
                        <PriceDisplay price={p} variant="inline" />
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="text-xs font-medium">
                        Chế độ giá
                        <select
                          className={fieldCls}
                          value={p.mode}
                          onChange={e => updateLocalPrice(key, { mode: e.target.value as PriceMode })}
                        >
                          <option value="fixed">Giá cụ thể</option>
                          <option value="contact">Liên hệ (ẩn giá số)</option>
                        </select>
                      </label>

                      <label className="text-xs font-medium">
                        Đơn vị tính
                        <select
                          className={fieldCls}
                          value={p.unit}
                          onChange={e => updateLocalPrice(key, { unit: e.target.value as PriceUnit })}
                        >
                          <option value="per_person">Mỗi khách (/pax)</option>
                          <option value="per_vehicle">Mỗi xe (/car)</option>
                          <option value="package">Trọn gói</option>
                        </select>
                      </label>

                      {p.mode === 'fixed' && (
                        <>
                          <label className="text-xs font-medium">
                            Giá gốc gạch ngang (USD)
                            <input
                              type="number"
                              min={0}
                              className={fieldCls}
                              value={p.originalAmountUsd ?? ''}
                              onChange={e => updateLocalPrice(key, { originalAmountUsd: e.target.value ? Number(e.target.value) : undefined })}
                            />
                          </label>
                          <label className="text-xs font-medium">
                            Giá bán hiện tại (USD)
                            <input
                              type="number"
                              min={0}
                              className={fieldCls}
                              value={p.amountUsd ?? ''}
                              onChange={e => updateLocalPrice(key, { amountUsd: e.target.value ? Number(e.target.value) : undefined })}
                            />
                          </label>
                          <label className="text-xs font-medium">
                            Hệ số giá trẻ em (0.5-1)
                            <input
                              type="number"
                              min={0}
                              max={1}
                              step="0.1"
                              className={fieldCls}
                              value={p.childMultiplier ?? 1}
                              onChange={e => updateLocalPrice(key, { childMultiplier: Number(e.target.value) })}
                            />
                          </label>
                          <label className="text-xs font-medium">
                            Phụ thu cuối tuần (%)
                            <input
                              type="number"
                              min={0}
                              max={100}
                              className={fieldCls}
                              value={p.weekendSurchargePct ?? 0}
                              onChange={e => updateLocalPrice(key, { weekendSurchargePct: Number(e.target.value) || 0 })}
                            />
                          </label>
                          <label className="text-xs font-medium">
                            Phụ thu lễ / Tết (%)
                            <input
                              type="number"
                              min={0}
                              max={100}
                              className={fieldCls}
                              value={p.holidaySurchargePct ?? 0}
                              onChange={e => updateLocalPrice(key, { holidaySurchargePct: Number(e.target.value) || 0 })}
                            />
                          </label>
                        </>
                      )}

                      <label className="flex items-end gap-2 pb-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={Boolean(p.needsConfirmation)}
                          onChange={e => updateLocalPrice(key, { needsConfirmation: e.target.checked })}
                        />
                        Ghi chú "giá tham khảo"
                      </label>
                    </div>

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-medium">
                        Ghi chú giá (VI)
                        <input className={fieldCls} value={p.noteVi ?? ''} onChange={e => updateLocalPrice(key, { noteVi: e.target.value })} />
                      </label>
                      <label className="text-xs font-medium">
                        Pricing note (EN)
                        <input className={fieldCls} value={p.noteEn ?? ''} onChange={e => updateLocalPrice(key, { noteEn: e.target.value })} />
                      </label>
                    </div>

                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSavePricing(item.entityType, item.entityId)}
                        className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white hover:bg-teal-dark"
                      >
                        Lưu bảng giá
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* 7. REVIEWS CMS */}
          {tab === 'reviews' && (
            <ReviewsManager
              reviews={reviews}
              onSave={rev => {
                localSaveReview(rev)
                notifyAndSync('Đã lưu đánh giá khách hàng.')
              }}
              onDelete={id => {
                localDeleteReview(id)
                notifyAndSync('Đã xóa đánh giá.')
              }}
            />
          )}

          {/* 8. FAQS CMS */}
          {tab === 'faqs' && (
            <FaqsManager
              faqs={faqs}
              onSave={faq => {
                localSaveFaq(faq)
                notifyAndSync('Đã lưu FAQ và cập nhật Schema.org.')
              }}
              onDelete={id => {
                localDeleteFaq(id)
                notifyAndSync('Đã xóa FAQ.')
              }}
            />
          )}

          {/* 9. NEWSLETTER */}
          {tab === 'newsletter' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  className="min-h-[2.25rem] rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                  placeholder="Tìm email đăng ký..."
                  value={subSearch}
                  onChange={e => setSubSearch(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <form
                    className="flex gap-2"
                    onSubmit={e => {
                      e.preventDefault()
                      if (!subEmail.trim()) return
                      localSubscribeNewsletter(subEmail.trim(), 'vi', 'admin')
                      setSubEmail('')
                      notifyAndSync('Đã thêm email bản tin.')
                    }}
                  >
                    <input
                      type="email"
                      required
                      placeholder="them@email.com"
                      className="rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                      value={subEmail}
                      onChange={e => setSubEmail(e.target.value)}
                    />
                    <button type="submit" className="rounded-full bg-teal px-4 py-1.5 text-xs font-bold text-white">Thêm</button>
                  </form>
                  <button type="button" onClick={exportSubscribers} className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink">
                    Xuất CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-sand bg-sand/40 text-ink/70">
                    <tr>
                      <th className="p-3">Email</th>
                      <th className="p-3">Ngôn ngữ</th>
                      <th className="p-3">Nguồn</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Ngày đăng ký</th>
                      <th className="p-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand">
                    {filteredSubscribers.map(s => (
                      <tr key={s.id}>
                        <td className="p-3 font-medium">{s.email}</td>
                        <td className="p-3 uppercase">{s.lang}</td>
                        <td className="p-3">{s.source || 'footer'}</td>
                        <td className="p-3">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.status === 'active' ? 'bg-teal/15 text-teal-dark' : 'bg-sand text-ink/60'}`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="p-3 text-ink/60">{s.createdAt}</td>
                        <td className="p-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              localUpdateSubscriber(s.id, s.status === 'active' ? 'unsubscribed' : 'active')
                              notifyAndSync('Đã cập nhật trạng thái email.')
                            }}
                            className="rounded-full border border-sand px-3 py-1"
                          >
                            {s.status === 'active' ? 'Hủy đăng ký' : 'Kích hoạt'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              localDeleteSubscriber(s.id)
                              notifyAndSync('Đã xóa email.')
                            }}
                            className="rounded-full border border-red-200 px-3 py-1 text-red-700"
                          >
                            Xóa
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredSubscribers.length === 0 && (
                      <tr><td colSpan={6} className="p-8 text-center text-ink/60">Chưa có người đăng ký bản tin.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 10. SETTINGS & SEO / ADS */}
          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="rounded-2xl border border-sand bg-white p-6">
                <h2 className="font-serif text-xl font-bold text-teal-dark">Thông tin thương hiệu &amp; Liên hệ</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    { key: 'site_name', label: 'Tên thương hiệu đầy đủ' },
                    { key: 'short_name', label: 'Tên ngắn' },
                    { key: 'whatsapp_number', label: 'Số WhatsApp (quốc tế, không +)' },
                    { key: 'contact_email', label: 'Email liên hệ' },
                    { key: 'usd_to_vnd', label: 'Tỷ giá quy đổi USD sang VND' },
                    { key: 'subscribers_label', label: 'Nhãn số người theo dõi (VD: 900+)' },
                    { key: 'social_facebook', label: 'Link Facebook' },
                    { key: 'social_instagram', label: 'Link Instagram' },
                    { key: 'social_tiktok', label: 'Link TikTok' },
                    { key: 'site_url', label: 'Domain chính thức (https://...)' },
                  ].map(f => (
                    <label key={f.key} className="text-xs font-medium">
                      {f.label}
                      <input
                        className={fieldCls}
                        value={settings[f.key] ?? ''}
                        onChange={e => setSettings(prev => ({ ...prev, [f.key]: e.target.value }))}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-sand bg-white p-6">
                <h2 className="font-serif text-xl font-bold text-teal-dark">SEO mặc định &amp; Thanh thông báo khuyến mãi</h2>
                <div className="mt-4 grid gap-4">
                  <label className="text-xs font-medium">
                    SEO Title mặc định (30-60 ký tự)
                    <input
                      className={fieldCls}
                      value={settings.default_seo_title ?? ''}
                      onChange={e => setSettings(prev => ({ ...prev, default_seo_title: e.target.value }))}
                    />
                  </label>
                  <label className="text-xs font-medium">
                    Meta Description mặc định (120-160 ký tự)
                    <textarea
                      rows={2}
                      className={fieldCls}
                      value={settings.default_seo_description ?? ''}
                      onChange={e => setSettings(prev => ({ ...prev, default_seo_description: e.target.value }))}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={settings.promo_bar_enabled === 'true'}
                      onChange={e => setSettings(prev => ({ ...prev, promo_bar_enabled: e.target.checked ? 'true' : 'false' }))}
                    />
                    Bật thanh thông báo trên cùng website (tăng chuyển đổi quảng cáo)
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-xs font-medium">
                      Nội dung thanh thông báo (VI)
                      <input
                        className={fieldCls}
                        value={settings.promo_bar_vi ?? ''}
                        onChange={e => setSettings(prev => ({ ...prev, promo_bar_vi: e.target.value }))}
                      />
                    </label>
                    <label className="text-xs font-medium">
                      Top promo bar text (EN)
                      <input
                        className={fieldCls}
                        value={settings.promo_bar_en ?? ''}
                        onChange={e => setSettings(prev => ({ ...prev, promo_bar_en: e.target.value }))}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-sand bg-white p-6">
                <h2 className="font-serif text-xl font-bold text-teal-dark">Mã đo lường Quảng cáo (Google / Meta)</h2>
                <p className="mt-1 text-xs text-ink/65">
                  Tự động kích hoạt khi khách đồng ý trên banner consent. Hỗ trợ sự kiện Lead, ViewContent, Contact, CompleteRegistration.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    { key: 'ga4_id', label: 'Google Analytics 4 ID (G-XXXXXXX)' },
                    { key: 'meta_pixel_id', label: 'Meta / Facebook Pixel ID' },
                    { key: 'gtm_id', label: 'Google Tag Manager ID (GTM-XXXX)' },
                    { key: 'gsc_verification', label: 'Google Search Console Meta Code' },
                  ].map(f => (
                    <label key={f.key} className="text-xs font-medium">
                      {f.label}
                      <input
                        className={fieldCls}
                        value={settings[f.key] ?? ''}
                        onChange={e => setSettings(prev => ({ ...prev, [f.key]: e.target.value }))}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="rounded-full bg-teal px-8 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-dark">
                Lưu toàn bộ cài đặt &amp; SEO
              </button>
            </form>
          )}

          {/* 11. STAFF & RBAC */}
          {tab === 'staff' && (
            <div className="space-y-5">
              <form
                onSubmit={e => {
                  e.preventDefault()
                  if (!newStaff.name.trim() || !newStaff.email.trim()) return
                  localSaveStaff({
                    id: `st-${Date.now().toString(36)}`,
                    name: newStaff.name.trim(),
                    email: newStaff.email.trim().toLowerCase(),
                    role: newStaff.role,
                    active: 1,
                    createdAt: new Date().toISOString().slice(0, 10),
                  })
                  setNewStaff({ name: '', email: '', role: 'staff' })
                  notifyAndSync('Đã thêm nhân sự mới.')
                }}
                className="rounded-2xl border border-sand bg-white p-5"
              >
                <h2 className="font-serif text-lg font-bold text-ink">Thêm nhân sự &amp; Phân quyền</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-4">
                  <input required placeholder="Họ tên" className={fieldCls} value={newStaff.name} onChange={e => setNewStaff({ ...newStaff, name: e.target.value })} />
                  <input required type="email" placeholder="email@domain.com" className={fieldCls} value={newStaff.email} onChange={e => setNewStaff({ ...newStaff, email: e.target.value })} />
                  <select className={fieldCls} value={newStaff.role} onChange={e => setNewStaff({ ...newStaff, role: e.target.value as AdminUser['role'] })}>
                    <option value="super_admin">super_admin</option>
                    <option value="manager">manager</option>
                    <option value="staff">staff</option>
                    <option value="editor">editor</option>
                  </select>
                  <button type="submit" className="mt-1 rounded-full bg-teal px-5 py-2 text-xs font-bold text-white hover:bg-teal-dark">
                    + Thêm nhân sự
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-sand bg-sand/40 text-ink/70">
                    <tr>
                      <th className="p-3">Tên</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Vai trò</th>
                      <th className="p-3">Trạng thái</th>
                      <th className="p-3">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand">
                    {staff.map(s => (
                      <tr key={s.id}>
                        <td className="p-3 font-semibold">{s.name}</td>
                        <td className="p-3">{s.email}</td>
                        <td className="p-3">
                          <select
                            value={s.role}
                            className="rounded border border-sand bg-white px-2 py-1"
                            onChange={e => {
                              localSaveStaff({ ...s, role: e.target.value as AdminUser['role'] })
                              notifyAndSync(`Đã đổi quyền cho ${s.email}.`)
                            }}
                          >
                            <option value="super_admin">super_admin</option>
                            <option value="manager">manager</option>
                            <option value="staff">staff</option>
                            <option value="editor">editor</option>
                          </select>
                        </td>
                        <td className="p-3">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.active ? 'bg-teal/15 text-teal-dark' : 'bg-red-100 text-red-700'}`}>
                            {s.active ? 'Hoạt động' : 'Tạm khóa'}
                          </span>
                        </td>
                        <td className="p-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              localSaveStaff({ ...s, active: s.active ? 0 : 1 })
                              notifyAndSync('Đã cập nhật trạng thái tài khoản.')
                            }}
                            className="rounded-full border border-sand px-3 py-1"
                          >
                            {s.active ? 'Khóa' : 'Mở'}
                          </button>
                          {staff.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                localDeleteStaff(s.id)
                                notifyAndSync('Đã xóa nhân sự.')
                              }}
                              className="rounded-full border border-red-200 px-3 py-1 text-red-700"
                            >
                              Xóa
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 12. AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  className="min-h-[2.25rem] rounded-lg border border-sand bg-white px-3 py-1.5 text-xs"
                  placeholder="Tìm hành động, email, mã đơn..."
                  value={auditSearch}
                  onChange={e => setAuditSearch(e.target.value)}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'dad-explore-audit-logs.csv',
                        ['Time', 'User', 'Action', 'Entity', 'EntityId', 'Details'],
                        filteredLogs.map(l => [l.createdAt, l.userEmail, l.action, l.entityType, l.entityId, l.details])
                      )
                    }
                    className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink"
                  >
                    Xuất CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm('Xóa toàn bộ nhật ký cục bộ?')) {
                        localClearAuditLogs()
                        notifyAndSync('Đã dọn nhật ký.')
                      }
                    }}
                    className="rounded-full border border-red-200 px-4 py-1.5 text-xs font-semibold text-red-700"
                  >
                    Dọn log
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-sand bg-sand/40 text-ink/70">
                    <tr>
                      <th className="p-3">Thời gian</th>
                      <th className="p-3">Người thực hiện</th>
                      <th className="p-3">Hành động</th>
                      <th className="p-3">Đối tượng</th>
                      <th className="p-3">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand">
                    {filteredLogs.map(log => (
                      <tr key={log.id}>
                        <td className="p-3 text-ink/65">{log.createdAt}</td>
                        <td className="p-3">{log.userEmail ?? '-'}</td>
                        <td className="p-3 font-bold text-teal-dark">{log.action}</td>
                        <td className="p-3">{log.entityType} {log.entityId ?? ''}</td>
                        <td className="p-3 font-mono text-[11px]">{log.details ?? ''}</td>
                      </tr>
                    ))}
                    {filteredLogs.length === 0 && (
                      <tr><td colSpan={5} className="p-8 text-center text-ink/60">Chưa có nhật ký nào.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Booking Detail Modal */}
      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          staffEmails={staff.map(s => s.email)}
          whatsappNumber={settings.whatsapp_number}
          onClose={() => setSelectedBooking(null)}
          onUpdate={handleUpdateBooking}
          onSaveQuote={(bookingId, quote: { items: QuotationLineItem[]; discountUsd: number; totalUsd: number; validUntil?: string; notes?: string }) => {
            const updated = localSaveQuotation(bookingId, quote)
            if (updated) setSelectedBooking(updated)
            notifyAndSync(`Đã lưu báo giá cho ${updated?.bookingCode ?? bookingId}.`)
          }}
          onDelete={id => {
            localDeleteBooking(id)
            notifyAndSync('Đã xóa đơn đặt dịch vụ.')
          }}
        />
      )}

      {/* Manual Booking Modal */}
      {showNewBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onClick={() => setShowNewBooking(false)}>
          <form onSubmit={handleCreateManualBooking} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">Tạo đơn đặt dịch vụ thủ công</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">
                Loại dịch vụ
                <select className={fieldCls} value={newBk.serviceType} onChange={e => setNewBk({ ...newBk, serviceType: e.target.value as ServiceType })}>
                  <option value="tour">Tour</option>
                  <option value="private_car">Thuê xe riêng</option>
                  <option value="airport_transfer">Đón tiễn sân bay DAD</option>
                  <option value="custom">Thiết kế riêng</option>
                </select>
              </label>
              <label className="text-xs font-medium">
                Loại xe
                <select className={fieldCls} value={newBk.vehicleType} onChange={e => setNewBk({ ...newBk, vehicleType: e.target.value })}>
                  <option value="4 seats">4 seats</option>
                  <option value="7 seats">7 seats</option>
                  <option value="9 seats">9 seats</option>
                  <option value="16 seats">16 seats</option>
                </select>
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Tên tour / hành trình
                <input required className={fieldCls} value={newBk.tourName} onChange={e => setNewBk({ ...newBk, tourName: e.target.value })} />
              </label>
              <label className="block min-w-0 text-xs font-medium">
                Ngày đi
                <input type="date" className={fieldCls} value={newBk.travelDate} onChange={e => setNewBk({ ...newBk, travelDate: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Điểm đón
                <input className={fieldCls} value={newBk.pickupLocation} onChange={e => setNewBk({ ...newBk, pickupLocation: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Người lớn
                <input type="number" min={1} className={fieldCls} value={newBk.adults} onChange={e => setNewBk({ ...newBk, adults: Number(e.target.value) || 1 })} />
              </label>
              <label className="text-xs font-medium">
                Trẻ em
                <input type="number" min={0} className={fieldCls} value={newBk.children} onChange={e => setNewBk({ ...newBk, children: Number(e.target.value) || 0 })} />
              </label>
              <label className="text-xs font-medium">
                Tên khách *
                <input required className={fieldCls} value={newBk.customerName} onChange={e => setNewBk({ ...newBk, customerName: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                SĐT / WhatsApp *
                <input required className={fieldCls} value={newBk.customerPhone} onChange={e => setNewBk({ ...newBk, customerPhone: e.target.value })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Email
                <input type="email" className={fieldCls} value={newBk.customerEmail} onChange={e => setNewBk({ ...newBk, customerEmail: e.target.value })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Ghi chú
                <textarea rows={2} className={fieldCls} value={newBk.notes} onChange={e => setNewBk({ ...newBk, notes: e.target.value })} />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setShowNewBooking(false)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Hủy</button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white">Tạo đơn</button>
            </div>
          </form>
        </div>
      )}

      {/* Add Customer Modal */}
      {showNewCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onClick={() => setShowNewCustomer(false)}>
          <form
            onSubmit={e => {
              e.preventDefault()
              if (!newCust.name.trim() || !newCust.phone.trim()) return
              localUpsertCustomer({
                name: newCust.name.trim(),
                phone: newCust.phone.trim(),
                email: newCust.email.trim() || null,
                country: newCust.country.trim() || null,
                segment: newCust.segment,
                notes: newCust.notes.trim(),
              })
              setShowNewCustomer(false)
              setNewCust({ name: '', phone: '', email: '', country: '', segment: 'lead', notes: '' })
              notifyAndSync('Đã thêm khách hàng CRM mới.')
            }}
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="font-serif text-xl font-bold text-teal-dark">Thêm khách hàng CRM</h3>
            <label className="block text-xs font-medium">
              Họ tên *
              <input required className={fieldCls} value={newCust.name} onChange={e => setNewCust({ ...newCust, name: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              SĐT / WhatsApp *
              <input required className={fieldCls} value={newCust.phone} onChange={e => setNewCust({ ...newCust, phone: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              Email
              <input type="email" className={fieldCls} value={newCust.email} onChange={e => setNewCust({ ...newCust, email: e.target.value })} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">
                Quốc gia
                <input className={fieldCls} value={newCust.country} onChange={e => setNewCust({ ...newCust, country: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Phân loại
                <select className={fieldCls} value={newCust.segment} onChange={e => setNewCust({ ...newCust, segment: e.target.value })}>
                  <option value="lead">Lead</option>
                  <option value="repeat">Repeat</option>
                  <option value="vip">VIP</option>
                  <option value="group">Group</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-medium">
              Ghi chú
              <textarea rows={2} className={fieldCls} value={newCust.notes} onChange={e => setNewCust({ ...newCust, notes: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setShowNewCustomer(false)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Hủy</button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white">Lưu khách hàng</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
