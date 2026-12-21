import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import BookingDetailModal from '../components/admin/BookingDetailModal'
import { FaqsManager, ReviewsManager, ToursManager, VehiclesManager } from '../components/admin/ContentEditors'
import {
  BlogsTab,
  CustomerDetailPanel,
  DestinationsTab,
  FinanceTab,
  MediaLibraryTab,
  OperationsTab,
  PressTab,
  ReportsTab,
} from '../components/admin/ExtendedTabs'
import PriceDisplay from '../components/PriceDisplay'
import type { DestinationRegion } from '../data/destinations'
import type { FaqItem } from '../data/faqs'
import type { Review } from '../data/reviews'
import type { Tour } from '../data/tours'
import type { Vehicle } from '../data/vehicles'
import {
  addAdminSubscriber,
  adminLogin,
  adminLogout,
  adminMe,
  bookingsExportCsvUrl,
  createAdminBooking,
  createAdminUser,
  createBookingQuotation,
  customersExportCsvUrl,
  deleteAdminBooking,
  deleteAdminCustomer,
  deleteAdminFaq,
  deleteAdminReview,
  deleteAdminSubscriber,
  deleteAdminTour,
  deleteAdminUser,
  deleteAdminVehicle,
  fetchAdminAuditLogs,
  fetchAdminBlogs,
  fetchAdminBookings,
  fetchAdminCustomers,
  fetchAdminDestinations,
  fetchAdminFaqs,
  fetchAdminFinance,
  fetchAdminMedia,
  fetchAdminNewsletter,
  fetchAdminOperations,
  fetchAdminPressMedia,
  fetchAdminPricing,
  fetchAdminReviews,
  fetchAdminSettings,
  fetchAdminTours,
  fetchAdminUsers,
  fetchAdminVehicles,
  fetchDashboard,
  fetchReports,
  revokeAdminUserSessions,
  saveAdminCustomer,
  saveAdminFaq,
  saveAdminPricing,
  saveAdminReview,
  saveAdminSettings,
  saveAdminTour,
  saveAdminVehicle,
  updateAdminBooking,
  updateAdminCustomer,
  updateAdminSubscriber,
  updateAdminUser,
} from '../lib/api'
import { readLocalStore } from '../lib/localStore'
import { PriceMode, PriceUnit, ServicePrice } from '../lib/pricing'
import {
  AdminUser,
  AuditLogRecord,
  BlogPost,
  BOOKING_STATUSES,
  BookingRecord,
  CustomerRecord,
  DashboardMetrics,
  DispatchAssignmentRecord,
  DriverRecord,
  ExpenseRecord,
  FinanceSummary,
  FleetUnitRecord,
  GuideRecord,
  MediaAssetItem,
  NewsletterSubscriber,
  PaymentRecord,
  PressMediaItem,
  QuotationLineItem,
  ReportsData,
  ServiceType,
} from '../lib/types'

interface AdminPageProps {
  onBack: () => void
  onDataChanged: () => void
}

type AdminTab =
  | 'dashboard'
  | 'reports'
  | 'bookings'
  | 'customers'
  | 'operations'
  | 'finance'
  | 'tours'
  | 'vehicles'
  | 'destinations'
  | 'pricing'
  | 'blogs'
  | 'press'
  | 'reviews'
  | 'faqs'
  | 'media'
  | 'newsletter'
  | 'settings'
  | 'staff'
  | 'audit'

const NAV_ITEMS: { id: AdminTab; label: string }[] = [
  { id: 'dashboard', label: 'Tổng quan' },
  { id: 'reports', label: 'Báo cáo' },
  { id: 'bookings', label: 'Booking' },
  { id: 'customers', label: 'Khách hàng (CRM)' },
  { id: 'operations', label: 'Điều phối xe' },
  { id: 'finance', label: 'Tài chính' },
  { id: 'tours', label: 'Tour' },
  { id: 'vehicles', label: 'Loại xe' },
  { id: 'destinations', label: 'Điểm đến' },
  { id: 'pricing', label: 'Bảng giá' },
  { id: 'blogs', label: 'Cẩm nang / Blog' },
  { id: 'press', label: 'Báo chí' },
  { id: 'reviews', label: 'Đánh giá' },
  { id: 'faqs', label: 'Hỏi đáp' },
  { id: 'media', label: 'Thư viện ImageKit' },
  { id: 'newsletter', label: 'Bản tin' },
  { id: 'settings', label: 'Cài đặt' },
  { id: 'staff', label: 'Nhân sự & Quyền' },
  { id: 'audit', label: 'Nhật ký hệ thống' },
]

const fieldCls =
  'mt-1 block min-h-[2.4rem] w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none'

export default function AdminPage({ onBack, onDataChanged }: AdminPageProps) {
  const [user, setUser] = useState<AdminUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [apiOffline, setApiOffline] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTab] = useState<AdminTab>('dashboard')
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null)

  // Data state strictly from Cloudflare D1 API
  const [dashboard, setDashboard] = useState<DashboardMetrics | null>(null)
  const [reports, setReports] = useState<ReportsData | null>(null)
  const [bookings, setBookings] = useState<BookingRecord[]>([])
  const [bookingsTotal, setBookingsTotal] = useState(0)
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [tours, setTours] = useState<Tour[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [destinations, setDestinations] = useState<(DestinationRegion & { published?: boolean; sortOrder?: number })[]>([])
  const [pricingMap, setPricingMap] = useState<Record<string, ServicePrice>>({})
  const [blogs, setBlogs] = useState<BlogPost[]>([])
  const [pressItems, setPressItems] = useState<PressMediaItem[]>([])
  const [reviews, setReviews] = useState<(Review & { published?: boolean })[]>([])
  const [faqs, setFaqs] = useState<(FaqItem & { published?: boolean })[]>([])
  const [mediaItems, setMediaItems] = useState<MediaAssetItem[]>([])
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([])
  const [settings, setSettings] = useState<Record<string, string>>({})
  const [staff, setStaff] = useState<AdminUser[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([])
  const [drivers, setDrivers] = useState<DriverRecord[]>([])
  const [guides, setGuides] = useState<GuideRecord[]>([])
  const [fleetUnits, setFleetUnits] = useState<FleetUnitRecord[]>([])
  const [assignments, setAssignments] = useState<DispatchAssignmentRecord[]>([])
  const [financeSummary, setFinanceSummary] = useState<FinanceSummary | null>(null)
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])

  // Filters & modals
  const [bookingSearch, setBookingSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [serviceFilter, setServiceFilter] = useState('all')
  const [includeArchived, setIncludeArchived] = useState(false)
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null)
  const [showNewBooking, setShowNewBooking] = useState(false)
  const [newBk, setNewBk] = useState({
    serviceType: 'tour' as ServiceType,
    tourName: 'Tour nội thành Đà Nẵng',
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
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null)
  const [showNewCustomer, setShowNewCustomer] = useState(false)
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', country: '', segment: 'lead', notes: '' })

  const [subEmail, setSubEmail] = useState('')
  const [newStaff, setNewStaff] = useState({ name: '', email: '', role: 'staff' as AdminUser['role'], password: '' })

  const flash = useCallback((text: string, isError = false) => {
    setNotice({ text, isError })
    window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4500)
  }, [])

  const loadBookings = useCallback(async () => {
    const res = await fetchAdminBookings({
      status: statusFilter,
      serviceType: serviceFilter,
      q: bookingSearch.trim() || undefined,
      includeArchived,
      page: 1,
      pageSize: 100,
    })
    if (res.ok && res.data) {
      setBookings(res.data.bookings)
      setBookingsTotal(res.data.total ?? res.data.bookings.length)
    }
  }, [statusFilter, serviceFilter, bookingSearch, includeArchived])

  const loadTabData = useCallback(
    async (activeTab: AdminTab) => {
      if (activeTab === 'dashboard') {
        const res = await fetchDashboard()
        if (res.ok && res.data) setDashboard(res.data)
      } else if (activeTab === 'reports') {
        const res = await fetchReports()
        if (res.ok && res.data) setReports(res.data)
      } else if (activeTab === 'bookings') {
        await loadBookings()
        const uRes = await fetchAdminUsers()
        if (uRes.ok && uRes.data) setStaff(uRes.data.users)
      } else if (activeTab === 'customers') {
        const res = await fetchAdminCustomers()
        if (res.ok && res.data) setCustomers(res.data.customers)
      } else if (activeTab === 'operations') {
        const [opRes, bRes] = await Promise.all([fetchAdminOperations(), fetchAdminBookings({ pageSize: 100 })])
        if (opRes.ok && opRes.data) {
          setDrivers(opRes.data.drivers)
          setGuides(opRes.data.guides)
          setFleetUnits(opRes.data.fleetUnits)
          setAssignments(opRes.data.assignments)
        }
        if (bRes.ok && bRes.data) setBookings(bRes.data.bookings)
      } else if (activeTab === 'finance') {
        const [fRes, bRes] = await Promise.all([fetchAdminFinance(), fetchAdminBookings({ pageSize: 100 })])
        if (fRes.ok && fRes.data) {
          setFinanceSummary(fRes.data.summary)
          setPayments(fRes.data.payments)
          setExpenses(fRes.data.expenses)
        }
        if (bRes.ok && bRes.data) setBookings(bRes.data.bookings)
      } else if (activeTab === 'tours') {
        const res = await fetchAdminTours()
        if (res.ok && res.data) setTours(res.data.tours)
      } else if (activeTab === 'vehicles') {
        const res = await fetchAdminVehicles()
        if (res.ok && res.data) setVehicles(res.data.vehicles)
      } else if (activeTab === 'destinations') {
        const res = await fetchAdminDestinations()
        if (res.ok && res.data) setDestinations(res.data.destinations)
      } else if (activeTab === 'pricing') {
        const [tRes, vRes, pRes] = await Promise.all([fetchAdminTours(), fetchAdminVehicles(), fetchAdminPricing()])
        const nextTours = tRes.ok && tRes.data ? tRes.data.tours : tours
        const nextVehicles = vRes.ok && vRes.data ? vRes.data.vehicles : vehicles
        if (tRes.ok && tRes.data) setTours(nextTours)
        if (vRes.ok && vRes.data) setVehicles(nextVehicles)
        const map: Record<string, ServicePrice> = {}
        nextTours.forEach(t => {
          map[`tour:${t.id}`] = { ...t.pricing }
        })
        nextVehicles.forEach(v => {
          map[`vehicle:${v.id}`] = { ...v.pricing }
        })
        if (pRes.ok && pRes.data) {
          pRes.data.items.forEach(it => {
            map[`${it.entityType}:${it.entityId}`] = it.pricing
          })
        }
        setPricingMap(map)
      } else if (activeTab === 'blogs') {
        const res = await fetchAdminBlogs()
        if (res.ok && res.data) setBlogs(res.data.blogs)
      } else if (activeTab === 'press') {
        const res = await fetchAdminPressMedia()
        if (res.ok && res.data) setPressItems(res.data.items)
      } else if (activeTab === 'reviews') {
        const res = await fetchAdminReviews()
        if (res.ok && res.data) setReviews(res.data.reviews)
      } else if (activeTab === 'faqs') {
        const res = await fetchAdminFaqs()
        if (res.ok && res.data) setFaqs(res.data.faqs)
      } else if (activeTab === 'media') {
        const res = await fetchAdminMedia()
        if (res.ok && res.data) setMediaItems(res.data.items)
      } else if (activeTab === 'newsletter') {
        const res = await fetchAdminNewsletter()
        if (res.ok && res.data) setSubscribers(res.data.subscribers)
      } else if (activeTab === 'settings') {
        const res = await fetchAdminSettings()
        if (res.ok && res.data) setSettings(res.data.settings)
      } else if (activeTab === 'staff') {
        const res = await fetchAdminUsers()
        if (res.ok && res.data) setStaff(res.data.users)
      } else if (activeTab === 'audit') {
        const res = await fetchAdminAuditLogs()
        if (res.ok && res.data) setAuditLogs(res.data.logs)
      }
    },
    [loadBookings, tours, vehicles]
  )

  useEffect(() => {
    let active = true
    adminMe().then(res => {
      if (!active) return
      if (res.backendUnavailable) {
        setApiOffline(true)
      } else if (res.ok && res.data) {
        setUser(res.data.user)
      }
      setCheckingAuth(false)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (user) {
      loadTabData(tab)
    }
  }, [user, tab, loadTabData])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setLoggingIn(true)
    const res = await adminLogin(email.trim(), password)
    setLoggingIn(false)
    if (res.backendUnavailable) {
      setApiOffline(true)
      setAuthError('Máy chủ Cloudflare Worker / D1 chưa kết nối trong môi trường xem trước này. Không thể bỏ qua bước đăng nhập.')
      return
    }
    if (!res.ok || !res.data) {
      setAuthError(res.error || 'Sai email hoặc mật khẩu.')
      return
    }
    setPassword('')
    setApiOffline(false)
    setUser(res.data.user)
  }

  const handleLogout = async () => {
    await adminLogout()
    setUser(null)
    setTab('dashboard')
  }

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    )
  }, [customers, customerSearch])

  const exportLegacyLocalJson = () => {
    const legacy = readLocalStore()
    const blob = new Blob([JSON.stringify(legacy, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dadexplore-legacy-localstore-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    flash('Đã xuất dữ liệu legacy localStorage thành tệp JSON để sao lưu.')
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-ink/70">
        Đang kiểm tra phiên đăng nhập Quản trị...
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand/60 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-sand bg-ivory p-7 shadow-lg">
          <button
            type="button"
            onClick={onBack}
            className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-white px-4 py-1.5 text-xs font-semibold text-teal-dark shadow-sm transition hover:border-teal hover:bg-teal hover:text-white"
          >
            <span aria-hidden="true">←</span>
            <span>Về trang chủ</span>
          </button>
          <h1 className="font-serif text-3xl font-bold text-teal-dark">Quản trị DAD Explore</h1>

          {apiOffline && (
            <>
              <p className="mt-1.5 text-justify text-xs leading-relaxed text-ink/75">
                Hệ thống quản trị CMS &amp; CRM yêu cầu xác thực trực tiếp qua Cloudflare Worker + D1.
              </p>
              <div className="mt-4 rounded-xl border border-amber bg-amber/15 p-3.5 text-xs leading-relaxed text-ink">
                <strong>Máy chủ API chưa kết nối:</strong> Môi trường xem trước tĩnh hiện không gắn Cloudflare D1 / ImageKit nên không thể đăng nhập giả hay lưu dữ liệu cục bộ. Khi triển khai lên Cloudflare Workers, đăng nhập bằng tài khoản admin đã khởi tạo qua <code className="font-mono">bootstrap-admin.mjs</code>.
              </div>
            </>
          )}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold">
              Email quản trị
              <input
                type="email"
                required
                className={fieldCls}
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@dadexplore.com"
              />
            </label>
            <label className="block text-xs font-semibold">
              Mật khẩu
              <input
                type="password"
                required
                className={fieldCls}
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </label>
            {authError && (
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">
                {authError}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-dark disabled:opacity-60"
            >
              {loggingIn ? 'Đang đăng nhập...' : 'Đăng nhập Quản trị'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-ivory lg:flex">
      {/* Responsive Sidebar / Mobile Top Bar */}
      <aside className="border-b border-sand bg-teal-dark text-ivory lg:min-h-screen lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-2 px-4 py-3 lg:block lg:p-5">
          <div>
            <p className="font-serif text-lg font-bold">DAD Explore CMS</p>
            <p className="text-[11px] text-ivory/70">
              {user.name} - {user.role}
            </p>
          </div>
          <div className="flex gap-2 lg:mt-3">
            <button
              type="button"
              onClick={onBack}
              className="rounded-full border border-ivory/30 px-3 py-1 text-[11px] font-medium hover:bg-ivory/10"
            >
              Website
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-full bg-amber px-3 py-1 text-[11px] font-bold text-ink hover:brightness-95"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-0.5 lg:px-3 lg:pb-6">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                tab === item.id ? 'bg-ivory text-teal-dark font-bold' : 'text-ivory/85 hover:bg-ivory/10'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="min-w-0 flex-1 p-4 sm:p-6">
        {notice && (
          <div
            role="status"
            className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.isError
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-teal/30 bg-teal/10 text-teal-dark'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-5">
            <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">Tổng quan vận hành</h1>
            {dashboard ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Tổng booking', val: dashboard.totalBookings },
                    { label: 'Yêu cầu mới', val: dashboard.newInquiries },
                    { label: 'Đã xác nhận', val: dashboard.confirmedBookings },
                    { label: 'Hoàn tất', val: dashboard.completedTours },
                    { label: 'Doanh thu (USD)', val: `$${dashboard.revenueUsd.toLocaleString()}` },
                    { label: 'Tỷ lệ chuyển đổi', val: `${dashboard.conversionRate ?? 0}%` },
                    { label: 'Khách hàng CRM', val: dashboard.customerCount ?? 0 },
                    { label: 'Đăng ký bản tin', val: dashboard.subscriberCount ?? 0 },
                  ].map(card => (
                    <div key={card.label} className="rounded-2xl border border-sand bg-white p-4 shadow-sm">
                      <p className="text-xs text-ink/60">{card.label}</p>
                      <p className="mt-1 font-serif text-2xl font-bold text-teal-dark">{card.val}</p>
                    </div>
                  ))}
                </div>

                {(dashboard.alerts?.length ?? 0) > 0 && (
                  <div className="rounded-2xl border border-amber bg-amber/10 p-5">
                    <h2 className="font-serif text-lg font-bold text-ink">Cảnh báo cần xử lý ngay</h2>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {dashboard.alerts!.map(al => (
                        <li key={al.bookingCode}>
                          <strong>{al.bookingCode}</strong> - {al.tourName} - {al.status} - Ngày đi:{' '}
                          {al.travelDate || 'Linh hoạt'}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-sand bg-white p-5">
                    <h2 className="font-serif text-lg font-bold text-ink">Tour phổ biến</h2>
                    <ul className="mt-3 divide-y divide-sand text-xs">
                      {dashboard.popularTours.map(pt => (
                        <li key={pt.tourName} className="flex justify-between py-2">
                          <span>{pt.tourName}</span>
                          <span className="font-bold text-teal-dark">{pt.count}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-sand bg-white p-5">
                    <h2 className="font-serif text-lg font-bold text-ink">Hoạt động gần đây</h2>
                    <ul className="mt-3 divide-y divide-sand text-xs">
                      {dashboard.recentActivities.slice(0, 8).map(act => (
                        <li key={act.id} className="py-2">
                          <strong>{act.action}</strong> - {act.entityType} ({act.userEmail || 'hệ thống'})
                          <span className="block text-[11px] text-ink/55">{act.createdAt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-sm text-ink/65">Đang tải dữ liệu tổng quan từ D1...</p>
            )}
          </div>
        )}

        {/* REPORTS */}
        {tab === 'reports' && <ReportsTab reports={reports} />}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-serif text-2xl font-bold text-ink">Quản lý Booking ({bookingsTotal})</h1>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewBooking(v => !v)}
                  className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white hover:bg-teal-dark"
                >
                  + Tạo booking thủ công
                </button>
                <a
                  href={bookingsExportCsvUrl()}
                  className="rounded-full border border-teal px-4 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
                >
                  Xuất CSV
                </a>
              </div>
            </div>

            {showNewBooking && (
              <form
                onSubmit={async e => {
                  e.preventDefault()
                  const res = await createAdminBooking({
                    ...newBk,
                    optionalServices: [],
                    currency: 'VND',
                    priceMode: 'contact',
                    lang: 'vi',
                  })
                  if (!res.ok) return flash(`Lỗi tạo booking: ${res.error}`, true)
                  setShowNewBooking(false)
                  setNewBk({ ...newBk, customerName: '', customerPhone: '', customerEmail: '', notes: '' })
                  flash('Đã tạo booking mới vào D1.')
                  loadBookings()
                }}
                className="grid gap-3 rounded-2xl border border-teal/40 bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
              >
                <input required placeholder="Họ tên khách *" className={fieldCls} value={newBk.customerName} onChange={e => setNewBk({ ...newBk, customerName: e.target.value })} />
                <input required placeholder="Số điện thoại / WhatsApp *" className={fieldCls} value={newBk.customerPhone} onChange={e => setNewBk({ ...newBk, customerPhone: e.target.value })} />
                <input placeholder="Email" className={fieldCls} value={newBk.customerEmail} onChange={e => setNewBk({ ...newBk, customerEmail: e.target.value })} />
                <input placeholder="Tên dịch vụ / tour" className={fieldCls} value={newBk.tourName} onChange={e => setNewBk({ ...newBk, tourName: e.target.value })} />
                <input type="date" className={fieldCls} value={newBk.travelDate} onChange={e => setNewBk({ ...newBk, travelDate: e.target.value })} />
                <button type="submit" className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white">Lưu booking</button>
              </form>
            )}

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <input
                placeholder="Tìm mã, tên, SĐT..."
                className={fieldCls}
                value={bookingSearch}
                onChange={e => setBookingSearch(e.target.value)}
              />
              <select className={fieldCls} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="all">Tất cả trạng thái</option>
                {BOOKING_STATUSES.map(s => (
                  <option key={s.value} value={s.value}>{s.labelVi}</option>
                ))}
              </select>
              <select className={fieldCls} value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}>
                <option value="all">Tất cả dịch vụ</option>
                <option value="tour">Tour</option>
                <option value="private_car">Thuê xe riêng</option>
                <option value="airport_transfer">Đón sân bay</option>
                <option value="custom">Thiết kế riêng</option>
              </select>
              <div className="flex items-center gap-3 pt-1">
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={includeArchived} onChange={e => setIncludeArchived(e.target.checked)} />
                  Gồm lưu trữ
                </label>
                <button type="button" onClick={loadBookings} className="rounded-full bg-sand px-3 py-1.5 text-xs font-bold">
                  Lọc
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-sand bg-ivory text-ink/65">
                  <tr>
                    <th className="px-4 py-3">Mã</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Dịch vụ</th>
                    <th className="px-4 py-3">Ngày đi</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Tổng</th>
                    <th className="px-4 py-3 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {bookings.map(bk => {
                    const meta = BOOKING_STATUSES.find(s => s.value === bk.status)
                    return (
                      <tr key={bk.id} className="hover:bg-ivory/60">
                        <td className="px-4 py-3 font-bold text-teal-dark">{bk.bookingCode}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{bk.customerName}</div>
                          <div className="text-[11px] text-ink/60">{bk.customerPhone}</div>
                        </td>
                        <td className="px-4 py-3">{bk.tourName}</td>
                        <td className="px-4 py-3">{bk.travelDate || 'Linh hoạt'}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${meta?.tone ?? 'bg-sand'}`}>
                            {meta?.labelVi ?? bk.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {bk.quotedTotalUsd ?? bk.estimatedTotalUsd ? `$${bk.quotedTotalUsd ?? bk.estimatedTotalUsd}` : 'Liên hệ'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(bk)}
                            className="font-semibold text-teal hover:underline"
                          >
                            Mở
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {bookings.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-6 text-center text-ink/60">Chưa có booking phù hợp.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CRM CUSTOMERS */}
        {tab === 'customers' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-serif text-2xl font-bold text-ink">Khách hàng CRM ({customers.length})</h1>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewCustomer(v => !v)}
                  className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white"
                >
                  + Thêm khách
                </button>
                <a
                  href={customersExportCsvUrl()}
                  className="rounded-full border border-teal px-4 py-2 text-xs font-semibold text-teal"
                >
                  Xuất CSV
                </a>
              </div>
            </div>

            {showNewCustomer && (
              <form
                onSubmit={async e => {
                  e.preventDefault()
                  const res = await saveAdminCustomer(newCust)
                  if (!res.ok) return flash(`Lỗi lưu khách: ${res.error}`, true)
                  setShowNewCustomer(false)
                  setNewCust({ name: '', phone: '', email: '', country: '', segment: 'lead', notes: '' })
                  flash('Đã lưu khách hàng vào CRM.')
                  loadTabData('customers')
                }}
                className="grid gap-3 rounded-2xl border border-teal/40 bg-white p-5 sm:grid-cols-2"
              >
                <input required placeholder="Họ tên *" className={fieldCls} value={newCust.name} onChange={e => setNewCust({ ...newCust, name: e.target.value })} />
                <input required placeholder="Số điện thoại *" className={fieldCls} value={newCust.phone} onChange={e => setNewCust({ ...newCust, phone: e.target.value })} />
                <input placeholder="Email" className={fieldCls} value={newCust.email} onChange={e => setNewCust({ ...newCust, email: e.target.value })} />
                <input placeholder="Quốc gia" className={fieldCls} value={newCust.country} onChange={e => setNewCust({ ...newCust, country: e.target.value })} />
                <button type="submit" className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white sm:col-span-2">Lưu khách hàng</button>
              </form>
            )}

            <input
              placeholder="Tìm tên, email hoặc số điện thoại..."
              className={`${fieldCls} max-w-md`}
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
            />

            <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-sand bg-ivory text-ink/65">
                  <tr>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Liên hệ</th>
                    <th className="px-4 py-3">Nhóm</th>
                    <th className="px-4 py-3 text-right">Booking</th>
                    <th className="px-4 py-3 text-right">Chi tiêu (USD)</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {filteredCustomers.map(c => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-semibold">{c.name}</td>
                      <td className="px-4 py-3">
                        <div>{c.phone}</div>
                        <div className="text-[11px] text-ink/60">{c.email || '-'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className="rounded border border-sand bg-ivory px-2 py-1 text-[11px]"
                          value={c.segment}
                          onChange={async e => {
                            const res = await updateAdminCustomer(c.id, { segment: e.target.value })
                            if (!res.ok) return flash(`Lỗi: ${res.error}`, true)
                            loadTabData('customers')
                          }}
                        >
                          <option value="lead">Lead</option>
                          <option value="repeat">Khách quay lại</option>
                          <option value="vip">VIP</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right font-bold">{c.bookingCount}</td>
                      <td className="px-4 py-3 text-right font-semibold text-teal-dark">${(c.totalSpentUsd ?? 0).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right space-x-3">
                        <button type="button" onClick={() => setSelectedCustomer(c)} className="font-semibold text-teal hover:underline">Chi tiết / Gộp</button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Xóa khách "${c.name}"?`)) return
                            const res = await deleteAdminCustomer(c.id)
                            if (!res.ok) return flash(`Lỗi xóa: ${res.error}`, true)
                            loadTabData('customers')
                          }}
                          className="font-semibold text-red-700 hover:underline"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* OPERATIONS & DISPATCH */}
        {tab === 'operations' && (
          <OperationsTab
            drivers={drivers}
            guides={guides}
            fleetUnits={fleetUnits}
            assignments={assignments}
            bookings={bookings}
            onReload={() => loadTabData('operations')}
            flash={msg => flash(msg)}
          />
        )}

        {/* FINANCE */}
        {tab === 'finance' && (
          <FinanceTab
            summary={financeSummary}
            payments={payments}
            expenses={expenses}
            bookings={bookings}
            onReload={() => loadTabData('finance')}
            flash={msg => flash(msg)}
          />
        )}

        {/* TOURS */}
        {tab === 'tours' && (
          <ToursManager
            tours={tours}
            onSave={async tour => {
              const res = await saveAdminTour(tour)
              if (!res.ok) return flash(`Lỗi lưu tour: ${res.error}`, true)
              flash('Đã lưu tour vào D1.')
              onDataChanged()
              loadTabData('tours')
            }}
            onDelete={async id => {
              const res = await deleteAdminTour(id)
              if (!res.ok) return flash(`Lỗi xóa tour: ${res.error}`, true)
              flash('Đã cập nhật/lưu trữ tour.')
              onDataChanged()
              loadTabData('tours')
            }}
          />
        )}

        {/* VEHICLES */}
        {tab === 'vehicles' && (
          <VehiclesManager
            vehicles={vehicles}
            onSave={async vehicle => {
              const res = await saveAdminVehicle(vehicle)
              if (!res.ok) return flash(`Lỗi lưu xe: ${res.error}`, true)
              flash('Đã lưu loại xe vào D1.')
              onDataChanged()
              loadTabData('vehicles')
            }}
            onDelete={async id => {
              const res = await deleteAdminVehicle(id)
              if (!res.ok) return flash(`Lỗi xóa xe: ${res.error}`, true)
              flash('Đã xóa loại xe.')
              onDataChanged()
              loadTabData('vehicles')
            }}
          />
        )}

        {/* DESTINATIONS */}
        {tab === 'destinations' && (
          <DestinationsTab items={destinations} onReload={() => { loadTabData('destinations'); onDataChanged() }} flash={m => flash(m)} />
        )}

        {/* PRICING */}
        {tab === 'pricing' && (
          <div className="space-y-4">
            <h1 className="font-serif text-2xl font-bold text-ink">Bảng giá linh hoạt (Fixed / Liên hệ)</h1>
            <div className="grid gap-4 lg:grid-cols-2">
              {Object.entries(pricingMap).map(([key, price]) => {
                const [entityType, entityId] = key.split(':') as ['tour' | 'vehicle', string]
                return (
                  <div key={key} className="rounded-2xl border border-sand bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-serif text-base font-bold text-ink">{key}</p>
                      <PriceDisplay price={price} variant="inline" />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3 text-xs">
                      <select
                        className={fieldCls}
                        value={price.mode}
                        onChange={e =>
                          setPricingMap(prev => ({
                            ...prev,
                            [key]: { ...price, mode: e.target.value as PriceMode },
                          }))
                        }
                      >
                        <option value="fixed">Giá cố định</option>
                        <option value="contact">Liên hệ</option>
                      </select>
                      <select
                        className={fieldCls}
                        value={price.unit}
                        onChange={e =>
                          setPricingMap(prev => ({
                            ...prev,
                            [key]: { ...price, unit: e.target.value as PriceUnit },
                          }))
                        }
                      >
                        <option value="per_person">/ khách</option>
                        <option value="per_vehicle">/ xe</option>
                        <option value="package">/ gói</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        disabled={price.mode === 'contact'}
                        className={fieldCls}
                        placeholder="USD"
                        value={price.amountUsd ?? ''}
                        onChange={e =>
                          setPricingMap(prev => ({
                            ...prev,
                            [key]: { ...price, amountUsd: e.target.value ? Number(e.target.value) : undefined },
                          }))
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await saveAdminPricing(entityType, entityId, price)
                        if (!res.ok) return flash(`Lỗi lưu giá: ${res.error}`, true)
                        flash(`Đã lưu bảng giá cho ${key}.`)
                        onDataChanged()
                      }}
                      className="rounded-full bg-teal px-4 py-1.5 text-xs font-bold text-white"
                    >
                      Lưu giá vào D1
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* BLOGS */}
        {tab === 'blogs' && (
          <BlogsTab items={blogs} onReload={() => { loadTabData('blogs'); onDataChanged() }} flash={m => flash(m)} />
        )}

        {/* PRESS */}
        {tab === 'press' && (
          <PressTab items={pressItems} onReload={() => { loadTabData('press'); onDataChanged() }} flash={m => flash(m)} />
        )}

        {/* REVIEWS */}
        {tab === 'reviews' && (
          <ReviewsManager
            reviews={reviews}
            onSave={async review => {
              const res = await saveAdminReview(review)
              if (!res.ok) return flash(`Lỗi lưu đánh giá: ${res.error}`, true)
              flash('Đã lưu đánh giá.')
              onDataChanged()
              loadTabData('reviews')
            }}
            onDelete={async id => {
              const res = await deleteAdminReview(id)
              if (!res.ok) return flash(`Lỗi xóa: ${res.error}`, true)
              onDataChanged()
              loadTabData('reviews')
            }}
          />
        )}

        {/* FAQS */}
        {tab === 'faqs' && (
          <FaqsManager
            faqs={faqs}
            onSave={async faq => {
              const res = await saveAdminFaq(faq)
              if (!res.ok) return flash(`Lỗi lưu FAQ: ${res.error}`, true)
              flash('Đã lưu câu hỏi thường gặp.')
              onDataChanged()
              loadTabData('faqs')
            }}
            onDelete={async id => {
              const res = await deleteAdminFaq(id)
              if (!res.ok) return flash(`Lỗi xóa: ${res.error}`, true)
              onDataChanged()
              loadTabData('faqs')
            }}
          />
        )}

        {/* MEDIA IMAGEKIT */}
        {tab === 'media' && (
          <MediaLibraryTab items={mediaItems} onReload={() => loadTabData('media')} flash={m => flash(m)} />
        )}

        {/* NEWSLETTER */}
        {tab === 'newsletter' && (
          <div className="space-y-4">
            <h1 className="font-serif text-2xl font-bold text-ink">Danh sách bản tin ({subscribers.length})</h1>
            <form
              onSubmit={async e => {
                e.preventDefault()
                const res = await addAdminSubscriber(subEmail.trim(), 'vi', 'admin')
                if (!res.ok) return flash(`Lỗi: ${res.error}`, true)
                setSubEmail('')
                loadTabData('newsletter')
              }}
              className="flex max-w-md gap-2"
            >
              <input type="email" required placeholder="email@example.com" className={fieldCls} value={subEmail} onChange={e => setSubEmail(e.target.value)} />
              <button type="submit" className="shrink-0 rounded-full bg-teal px-4 py-2 text-xs font-bold text-white">+ Thêm</button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="border-b border-sand bg-ivory text-ink/65">
                  <tr>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Ngôn ngữ</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {subscribers.map(s => (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 font-medium">{s.email}</td>
                      <td className="px-4 py-2.5">{s.lang.toUpperCase()}</td>
                      <td className="px-4 py-2.5">{s.status}</td>
                      <td className="px-4 py-2.5 text-right space-x-3">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateAdminSubscriber(s.id, s.status === 'active' ? 'unsubscribed' : 'active')
                            loadTabData('newsletter')
                          }}
                          className="font-semibold text-teal hover:underline"
                        >
                          Đổi trạng thái
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAdminSubscriber(s.id)
                            loadTabData('newsletter')
                          }}
                          className="font-semibold text-red-700 hover:underline"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div className="space-y-5">
            <h1 className="font-serif text-2xl font-bold text-ink">Cài đặt website</h1>
            <form
              onSubmit={async e => {
                e.preventDefault()
                const res = await saveAdminSettings(settings)
                if (!res.ok) return flash(`Lỗi lưu cài đặt: ${res.error}`, true)
                flash('Đã lưu cài đặt vào D1.')
                onDataChanged()
              }}
              className="grid gap-3 rounded-2xl border border-sand bg-white p-5 sm:grid-cols-2"
            >
              {[
                ['site_name', 'Tên doanh nghiệp'],
                ['usd_to_vnd', 'Tỷ giá USD → VND'],
                ['whatsapp_number', 'Số WhatsApp (chỉ số, VD: 84905...)'],
                ['whatsapp_display', 'Số WhatsApp hiển thị'],
                ['contact_email', 'Email liên hệ'],
                ['subscribers_label', 'Số người đăng ký bản tin'],
                ['promo_bar_vi', 'Thanh thông báo tiếng Việt'],
                ['promo_bar_en', 'Thanh thông báo tiếng Anh'],
                ['social_facebook', 'Facebook URL'],
                ['social_instagram', 'Instagram URL'],
                ['social_tiktok', 'TikTok URL'],
                ['ga4_id', 'GA4 Measurement ID'],
                ['meta_pixel_id', 'Meta Pixel ID'],
                ['gsc_verification', 'Google Search Console Meta'],
              ].map(([key, label]) => (
                <label key={key} className="text-xs font-medium">
                  {label}
                  <input
                    className={fieldCls}
                    value={settings[key] ?? ''}
                    onChange={e => setSettings(prev => ({ ...prev, [key]: e.target.value }))}
                  />
                </label>
              ))}
              <div className="flex flex-wrap gap-3 sm:col-span-2 pt-2">
                <button type="submit" className="rounded-full bg-teal px-6 py-2.5 text-xs font-bold text-white">
                  Lưu cài đặt
                </button>
                <button
                  type="button"
                  onClick={exportLegacyLocalJson}
                  className="rounded-full border border-ink/20 bg-white px-5 py-2.5 text-xs font-semibold text-ink hover:border-teal"
                >
                  Xuất JSON dữ liệu cũ (localStorage)
                </button>
              </div>
            </form>
          </div>
        )}

        {/* STAFF & RBAC */}
        {tab === 'staff' && (
          <div className="space-y-4">
            <h1 className="font-serif text-2xl font-bold text-ink">Nhân sự &amp; Phân quyền RBAC</h1>
            <form
              onSubmit={async e => {
                e.preventDefault()
                const res = await createAdminUser(newStaff)
                if (!res.ok) return flash(`Lỗi tạo nhân viên: ${res.error}`, true)
                setNewStaff({ name: '', email: '', role: 'staff', password: '' })
                flash('Đã tạo tài khoản nhân viên mới.')
                loadTabData('staff')
              }}
              className="grid gap-3 rounded-2xl border border-sand bg-white p-5 sm:grid-cols-2 lg:grid-cols-5"
            >
              <input required placeholder="Họ tên" className={fieldCls} value={newStaff.name} onChange={e => setNewStaff({ ...newStaff, name: e.target.value })} />
              <input type="email" required placeholder="Email" className={fieldCls} value={newStaff.email} onChange={e => setNewStaff({ ...newStaff, email: e.target.value })} />
              <input type="password" required minLength={8} placeholder="Mật khẩu (>=8 ký tự)" className={fieldCls} value={newStaff.password} onChange={e => setNewStaff({ ...newStaff, password: e.target.value })} />
              <select className={fieldCls} value={newStaff.role} onChange={e => setNewStaff({ ...newStaff, role: e.target.value as AdminUser['role'] })}>
                <option value="staff">staff</option>
                <option value="editor">editor</option>
                <option value="manager">manager</option>
                <option value="super_admin">super_admin</option>
              </select>
              <button type="submit" className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white">+ Thêm nhân sự</button>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-sand bg-ivory text-ink/65">
                  <tr>
                    <th className="px-4 py-3">Nhân viên</th>
                    <th className="px-4 py-3">Vai trò</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {staff.map(u => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{u.name}</div>
                        <div className="text-[11px] text-ink/60">{u.email}</div>
                      </td>
                      <td className="px-4 py-3 font-medium">{u.role}</td>
                      <td className="px-4 py-3">{u.active ? 'Hoạt động' : 'Đã khóa'}</td>
                      <td className="px-4 py-3 text-right space-x-3">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await updateAdminUser(u.id, { active: u.active ? 0 : 1 })
                            if (!res.ok) return flash(`Lỗi: ${res.error}`, true)
                            loadTabData('staff')
                          }}
                          className="font-semibold text-teal hover:underline"
                        >
                          {u.active ? 'Khóa' : 'Mở khóa'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await revokeAdminUserSessions(u.id)
                            if (!res.ok) return flash(`Lỗi: ${res.error}`, true)
                            flash('Đã thu hồi tất cả phiên đăng nhập.')
                          }}
                          className="font-semibold text-ink/70 hover:underline"
                        >
                          Thu hồi phiên
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Xóa tài khoản ${u.email}?`)) return
                            const res = await deleteAdminUser(u.id)
                            if (!res.ok) return flash(`Lỗi: ${res.error}`, true)
                            loadTabData('staff')
                          }}
                          className="font-semibold text-red-700 hover:underline"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* AUDIT LOGS */}
        {tab === 'audit' && (
          <div className="space-y-4">
            <h1 className="font-serif text-2xl font-bold text-ink">Nhật ký hệ thống ({auditLogs.length})</h1>
            <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-sand bg-ivory text-ink/65">
                  <tr>
                    <th className="px-4 py-3">Thời gian</th>
                    <th className="px-4 py-3">Người thực hiện</th>
                    <th className="px-4 py-3">Hành động</th>
                    <th className="px-4 py-3">Đối tượng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {auditLogs.map(log => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 text-ink/65">{log.createdAt}</td>
                      <td className="px-4 py-2.5 font-medium">{log.userEmail || '-'}</td>
                      <td className="px-4 py-2.5 font-bold text-teal-dark">{log.action}</td>
                      <td className="px-4 py-2.5">{log.entityType} {log.entityId || ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          staffEmails={staff.map(s => s.email)}
          whatsappNumber={settings.whatsapp_number}
          onClose={() => setSelectedBooking(null)}
          onUpdate={async (id, patch) => {
            const res = await updateAdminBooking(id, patch)
            if (!res.ok) return flash(`Lỗi cập nhật booking: ${res.error}`, true)
            flash('Đã cập nhật booking.')
            loadBookings()
            setSelectedBooking(null)
          }}
          onSaveQuote={async (bookingId, quote: { items: QuotationLineItem[]; discountUsd: number; totalUsd: number; validUntil?: string; notes?: string }) => {
            const res = await createBookingQuotation(bookingId, {
              items: quote.items,
              discountUsd: quote.discountUsd,
              validUntil: quote.validUntil,
              notes: quote.notes,
              status: 'sent',
            })
            if (!res.ok) return flash(`Lỗi lưu báo giá: ${res.error}`, true)
            flash('Đã lưu phiên bản báo giá mới.')
            loadBookings()
          }}
          onDelete={async id => {
            const res = await deleteAdminBooking(id)
            if (!res.ok) return flash(`Lỗi lưu trữ booking: ${res.error}`, true)
            flash('Đã lưu trữ booking.')
            loadBookings()
          }}
        />
      )}

      {selectedCustomer && (
        <CustomerDetailPanel
          customer={selectedCustomer}
          allCustomers={customers}
          onClose={() => setSelectedCustomer(null)}
          onReload={() => loadTabData('customers')}
          flash={m => flash(m)}
        />
      )}
    </div>
  )
}
