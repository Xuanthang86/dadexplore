import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BookingDetailModal from '../components/admin/BookingDetailModal'
import { AnalyticsRange, AnalyticsTab } from '../components/admin/AnalyticsTab'
import { FaqsManager, ReviewsManager, ToursManager, VehiclesManager } from '../components/admin/ContentEditors'
import { DashboardTab } from '../components/admin/DashboardTab'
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
import { ConfirmModal } from '../components/admin/ConfirmModal'
import { HeroBannersEditor } from '../components/admin/HeroBannersEditor'
import { MediaPickerModal } from '../components/admin/MediaPickerModal'
import { Pagination, usePagination } from '../components/admin/Pagination'
import { PoliciesEditor } from '../components/admin/PoliciesEditor'
import { DateField } from '../components/DateField'
import { SelectField } from '../components/DropdownIcon'
import { PasswordField } from '../components/LoginModal'
import PriceDisplay from '../components/PriceDisplay'
import { ComboboxOption, SearchableCombobox } from '../components/SearchableCombobox'
import { getCountryOptions, getLocationOptions } from '../data/suggestions'
import type { DestinationRegion } from '../data/destinations'
import type { FaqItem } from '../data/faqs'
import type { Review } from '../data/reviews'
import type { Tour } from '../data/tours'
import type { Vehicle } from '../data/vehicles'
import { formatApiError } from '../lib/adminFormatters'
import { getPhoneValidationMessage, hasImmediatePhoneError, isValidPhone } from '../lib/phone'
import {
  ADMIN_NAV_LABELS,
  auditActionLabel,
  customerSegmentLabel,
  formatPricingEntityName,
  newsletterStatusLabel,
  roleBadgeClass,
  roleLabel,
  todayIsoLocal,
} from '../lib/adminI18n'
import {
  clearAdminSessionExpired,
  clearLastActivity,
  consumeAdminSessionExpired,
  getBrowserCredential,
  IDLE_TIMEOUT_MS,
  isAdminSessionExpired,
  markAdminSessionExpired,
  readLastActivity,
  readRememberedAccount,
  saveRememberedAccount,
  storeBrowserCredential,
  writeLastActivity,
} from '../lib/adminSession'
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
  fetchAdminAnalytics,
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
  localizeAuthError,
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
  updateAdminSelfProfile,
  updateAdminSubscriber,
  updateAdminUser,
} from '../lib/api'
import { DEFAULT_LOGO_URL } from '../config'
import { useI18n } from '../lib/i18n'
import { getDefaultSettings, readLocalStore } from '../lib/localStore'
import { PriceMode, PriceUnit, ServicePrice } from '../lib/pricing'
import { assignableRoles, canAccessTab, canManageRole, hasPermission } from '../lib/rbac'
import {
  AdminUser,
  AuditLogRecord,
  BlogPost,
  BOOKING_STATUSES,
  BookingRecord,
  BookingStatus,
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
  SiteAnalyticsData,
} from '../lib/types'

interface AdminPageProps {
  initialUser?: AdminUser | null
  logoUrl?: string
  onBack: () => void
  onDataChanged: () => void
  onLoggedOut?: () => void
}

type AdminTab =
  | 'dashboard'
  | 'analytics'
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
  | 'policies'
  | 'media'
  | 'newsletter'
  | 'settings'
  | 'staff'
  | 'audit'

const NAV_IDS: AdminTab[] = [
  'dashboard',
  'analytics',
  'reports',
  'bookings',
  'customers',
  'operations',
  'finance',
  'tours',
  'vehicles',
  'destinations',
  'pricing',
  'blogs',
  'press',
  'reviews',
  'faqs',
  'policies',
  'media',
  'newsletter',
  'settings',
  'staff',
  'audit',
]

const fieldCls =
  'mt-1.5 block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory px-3.5 py-2 text-sm text-ink focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/15'

const btnPrimary =
  'inline-flex items-center justify-center rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-50'

const btnSecondary =
  'inline-flex items-center justify-center rounded-full border border-teal/40 bg-white px-4 py-2 text-sm font-semibold text-teal-dark transition hover:border-teal hover:bg-teal/5'

const ADMIN_TAB_KEY = 'dad_admin_active_tab'

function parseTabFromLocation(): AdminTab | null {
  try {
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/'
    if (pathname.startsWith('/admin/')) {
      const seg = pathname.slice('/admin/'.length).split('/')[0] as AdminTab
      if (NAV_IDS.includes(seg)) return seg
    }
    const hash = window.location.hash.replace(/^#/, '') as AdminTab
    if (NAV_IDS.includes(hash)) return hash
  } catch {
    // ignore location errors
  }
  return null
}

function adminTabToPath(next: AdminTab): string {
  return next === 'dashboard' ? '/admin' : `/admin/${next}`
}

function readInitialAdminTab(): AdminTab {
  try {
    const fromUrl = parseTabFromLocation()
    if (fromUrl) return fromUrl
    const saved = window.sessionStorage.getItem(ADMIN_TAB_KEY) as AdminTab | null
    if (saved && NAV_IDS.includes(saved)) return saved
  } catch {
    // ignore storage errors
  }
  return 'dashboard'
}

export default function AdminPage({ initialUser = null, logoUrl, onBack, onDataChanged, onLoggedOut }: AdminPageProps) {
  const { lang, setLang } = useI18n()
  const vi = lang === 'vi'
  const minDate = todayIsoLocal()

  const [user, setUser] = useState<AdminUser | null>(initialUser)
  const [checkingAuth, setCheckingAuth] = useState(!initialUser)
  const [apiOffline, setApiOffline] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(() => readRememberedAccount().remember)
  const [authError, setAuthError] = useState('')
  const [authErrorStatus, setAuthErrorStatus] = useState<number | undefined>(undefined)
  const [loggingIn, setLoggingIn] = useState(false)

  const [tab, setTabState] = useState<AdminTab>(() => readInitialAdminTab())
  const setTab = useCallback((next: AdminTab) => {
    setTabState(next)
    try {
      window.sessionStorage.setItem(ADMIN_TAB_KEY, next)
      const nextPath = adminTabToPath(next)
      if (window.location.pathname !== nextPath || window.location.hash) {
        window.history.replaceState(null, '', `${nextPath}${window.location.search}`)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    const syncUrlTab = () => {
      const parsed = parseTabFromLocation()
      if (parsed) {
        const cleanPath = adminTabToPath(parsed)
        if (window.location.pathname !== cleanPath || window.location.hash) {
          window.history.replaceState(null, '', `${cleanPath}${window.location.search}`)
        }
        setTabState(parsed)
      }
    }
    syncUrlTab()
    window.addEventListener('popstate', syncUrlTab)
    return () => window.removeEventListener('popstate', syncUrlTab)
  }, [])
  const [showLogoPicker, setShowLogoPicker] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{
    title: string
    message: string
    onConfirm: () => Promise<void> | void
  } | null>(null)
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null)
  const noticeTimerRef = useRef<number | null>(null)

  // Data state strictly from Cloudflare D1 API
  const [dashboard, setDashboard] = useState<DashboardMetrics | null>(null)
  const [analyticsData, setAnalyticsData] = useState<SiteAnalyticsData | null>(null)
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('30d')
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [reports, setReports] = useState<ReportsData | null>(null)
  const [reportsLoading, setReportsLoading] = useState(false)
  const [reportsError, setReportsError] = useState<string | null>(null)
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
    tourName: '',
    travelDate: '',
    adults: 2,
    children: 0,
    vehicleType: '4 seats',
    pickupLocation: '',
    dropoffLocation: '',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerCountry: '',
    status: 'new_inquiry' as BookingStatus,
    quotedTotalUsd: '',
    notes: '',
  })

  const [customerSearch, setCustomerSearch] = useState('')
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null)
  const [showNewCustomer, setShowNewCustomer] = useState(false)
  const [newCust, setNewCust] = useState({ name: '', phone: '', email: '', country: '', segment: 'lead', notes: '' })

  const [subEmail, setSubEmail] = useState('')
  const [newStaff, setNewStaff] = useState({ name: '', email: '', role: 'staff' as AdminUser['role'], password: '' })
  const [editingStaff, setEditingStaff] = useState<{
    id: string
    name: string
    email: string
    role: AdminUser['role']
    newPassword: string
  } | null>(null)
  const [editingSelf, setEditingSelf] = useState<{
    name: string
    email: string
    newPassword: string
  } | null>(null)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement | null>(null)

  const lastWriteRef = useRef(0)

  useEffect(() => {
    if (!accountMenuOpen) return
    const onPointerDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [accountMenuOpen])

  const flash = useCallback((text: string, isError = false) => {
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current)
      noticeTimerRef.current = null
    }
    setNotice({ text, isError })
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(prev => (prev?.text === text ? null : prev))
      noticeTimerRef.current = null
    }, isError ? 5500 : 3200)
  }, [])

  const forceIdleLogout = useCallback(async () => {
    clearLastActivity()
    markAdminSessionExpired()
    await adminLogout().catch(() => undefined)
    setUser(null)
    setEmail('')
    setPassword('')
    setAuthError('session_expired')
    setAuthErrorStatus(401)
    onLoggedOut?.()
    setTab('dashboard')
  }, [onLoggedOut, setTab])

  // Track user activity & auto-logout ONLY after 30 minutes of inactivity
  useEffect(() => {
    if (!user) return
    const last = readLastActivity()
    if (last > 0 && Date.now() - last > IDLE_TIMEOUT_MS) {
      forceIdleLogout()
      return
    }
    if (last === 0) writeLastActivity()

    const bump = () => {
      const now = Date.now()
      if (now - lastWriteRef.current > 15_000) {
        lastWriteRef.current = now
        writeLastActivity(now)
      }
    }

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'] as const
    events.forEach(ev => window.addEventListener(ev, bump, { passive: true }))

    const timer = window.setInterval(() => {
      const prev = readLastActivity()
      if (prev > 0 && Date.now() - prev > IDLE_TIMEOUT_MS) {
        forceIdleLogout()
      }
    }, 30_000)

    return () => {
      events.forEach(ev => window.removeEventListener(ev, bump))
      window.clearInterval(timer)
    }
  }, [user, forceIdleLogout])

  const loadBookings = useCallback(async () => {
    const res = await fetchAdminBookings({
      status: statusFilter,
      serviceType: serviceFilter,
      q: bookingSearch.trim() || undefined,
      includeArchived,
      page: 1,
      pageSize: 200,
    })
    if (res.ok && res.data) {
      setBookings(res.data.bookings)
      setBookingsTotal(res.data.total ?? res.data.bookings.length)
    }
  }, [statusFilter, serviceFilter, bookingSearch, includeArchived])

  const loadTabData = useCallback(
    async (activeTab: AdminTab) => {
      const role = user?.role
      if (role && !canAccessTab(role, activeTab)) return
      if (activeTab === 'dashboard') {
        const [dRes, bRes] = await Promise.all([
          fetchDashboard(),
          hasPermission(role, 'bookings:read')
            ? fetchAdminBookings({ page: 1, pageSize: 200, includeArchived: true })
            : Promise.resolve(null),
        ])
        if (dRes.ok && dRes.data) setDashboard(dRes.data)
        if (bRes && bRes.ok && bRes.data) {
          setBookings(bRes.data.bookings)
          setBookingsTotal(bRes.data.total ?? bRes.data.bookings.length)
        }
      } else if (activeTab === 'analytics') {
        setAnalyticsLoading(true)
        const res = await fetchAdminAnalytics(analyticsRange)
        setAnalyticsLoading(false)
        if (res.ok && res.data) setAnalyticsData(res.data)
      } else if (activeTab === 'reports') {
        setReportsLoading(true)
        setReportsError(null)
        const res = await fetchReports()
        setReportsLoading(false)
        if (res.ok && res.data) {
          setReports(res.data)
        } else {
          setReportsError(res.error || (res.status ? `HTTP ${res.status}` : 'Unable to load reports'))
        }
      } else if (activeTab === 'bookings') {
        await loadBookings()
        if (hasPermission(role, 'users:read')) {
          const uRes = await fetchAdminUsers()
          if (uRes.ok && uRes.data) setStaff(uRes.data.users)
        }
      } else if (activeTab === 'customers') {
        const res = await fetchAdminCustomers()
        if (res.ok && res.data) setCustomers(res.data.customers)
      } else if (activeTab === 'operations') {
        const [opRes, bRes] = await Promise.all([fetchAdminOperations(), fetchAdminBookings({ pageSize: 200 })])
        if (opRes.ok && opRes.data) {
          setDrivers(opRes.data.drivers)
          setGuides(opRes.data.guides)
          setFleetUnits(opRes.data.fleetUnits)
          setAssignments(opRes.data.assignments)
        }
        if (bRes.ok && bRes.data) setBookings(bRes.data.bookings)
      } else if (activeTab === 'finance') {
        const [fRes, bRes] = await Promise.all([fetchAdminFinance(), fetchAdminBookings({ pageSize: 200 })])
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
      } else if (activeTab === 'settings' || activeTab === 'policies') {
        const res = await fetchAdminSettings()
        if (res.ok && res.data) {
          const defaults = getDefaultSettings()
          const next: Record<string, string> = { ...res.data.settings }
          if (next.promo_bar_enabled === undefined || next.promo_bar_enabled === '') {
            next.promo_bar_enabled = defaults.promo_bar_enabled
          }
          if (!next.promo_bar_vi?.trim()) next.promo_bar_vi = defaults.promo_bar_vi
          if (!next.promo_bar_en?.trim()) next.promo_bar_en = defaults.promo_bar_en
          if (next.logo_url && /dadlogo/i.test(next.logo_url)) next.logo_url = ''
          setSettings(next)
        }
      } else if (activeTab === 'staff') {
        const res = await fetchAdminUsers()
        if (res.ok && res.data) setStaff(res.data.users)
      } else if (activeTab === 'audit') {
        const res = await fetchAdminAuditLogs()
        if (res.ok && res.data) setAuditLogs(res.data.logs)
      }
    },
    [loadBookings, tours, vehicles, analyticsRange, user?.role]
  )

  useEffect(() => {
    if (initialUser) {
      if (isAdminSessionExpired()) {
        forceIdleLogout()
      } else {
        clearAdminSessionExpired()
        writeLastActivity()
        setUser(initialUser)
      }
      setCheckingAuth(false)
      return
    }
    let active = true

    const prefillRemembered = async () => {
      const remembered = readRememberedAccount()
      if (!remembered.remember) return
      setEmail(remembered.email)
      const cred = await getBrowserCredential()
      if (!active || !cred) return
      setEmail(cred.email)
      if (cred.password) setPassword(cred.password)
    }

    if (isAdminSessionExpired()) {
      clearLastActivity()
      clearAdminSessionExpired()
      setEmail('')
      setPassword('')
      setAuthError('session_expired')
      setAuthErrorStatus(401)
      setCheckingAuth(false)
      adminLogout().catch(() => undefined)
      return () => {
        active = false
      }
    }

    adminMe().then(async res => {
      if (!active) return
      if (res.backendUnavailable) {
        setApiOffline(true)
      } else if (res.ok && res.data) {
        clearAdminSessionExpired()
        writeLastActivity()
        setUser(res.data.user)
        setCheckingAuth(false)
        return
      } else if (consumeAdminSessionExpired()) {
        setEmail('')
        setPassword('')
        setAuthError('session_expired')
        setAuthErrorStatus(401)
        setCheckingAuth(false)
        return
      }
      setCheckingAuth(false)
      await prefillRemembered()
    })
    return () => {
      active = false
    }
  }, [initialUser, forceIdleLogout])

  useEffect(() => {
    if (!user) return
    if (!canAccessTab(user.role, tab)) {
      const allowed = NAV_IDS.find(id => canAccessTab(user.role, id)) ?? 'dashboard'
      setTab(allowed)
      return
    }
    loadTabData(tab)
  }, [user, tab, loadTabData, setTab])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAuthError('')
    setAuthErrorStatus(undefined)
    setLoggingIn(true)
    const cleanEmail = email.trim()
    const res = await adminLogin(cleanEmail, password, rememberMe)
    setLoggingIn(false)
    if (res.backendUnavailable) {
      setApiOffline(true)
      setAuthError('api_offline')
      setAuthErrorStatus(res.status)
      return
    }
    if (!res.ok || !res.data) {
      setAuthError(res.error || 'Invalid credentials')
      setAuthErrorStatus(res.status)
      return
    }
    if (rememberMe) {
      saveRememberedAccount(cleanEmail, true)
      await storeBrowserCredential(cleanEmail, password, res.data.user.name)
    } else {
      saveRememberedAccount('', false)
    }
    clearAdminSessionExpired()
    setPassword('')
    setApiOffline(false)
    writeLastActivity()
    setUser(res.data.user)
  }

  const handleLogout = async () => {
    clearLastActivity()
    clearAdminSessionExpired()
    await adminLogout()
    setUser(null)
    setPassword('')
    const remembered = readRememberedAccount()
    setEmail(remembered.remember ? remembered.email : '')
    onLoggedOut?.()
    try {
      window.sessionStorage.removeItem(ADMIN_TAB_KEY)
    } catch {
      // ignore
    }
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

  const pgBookings = usePagination(bookings, 10)
  const pgCustomers = usePagination(filteredCustomers, 10)
  const pgSubscribers = usePagination(subscribers, 12)
  const pgStaff = usePagination(staff, 10)
  const pgAudit = usePagination(auditLogs, 15)

  const exportLegacyLocalJson = () => {
    const legacy = readLocalStore()
    const blob = new Blob([JSON.stringify(legacy, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dadexplore-legacy-localstore-${todayIsoLocal()}.json`
    a.click()
    URL.revokeObjectURL(url)
    flash(vi ? 'Đã xuất tệp JSON sao lưu.' : 'Legacy backup JSON exported.')
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ivory text-base font-medium text-ink/75">
        {vi ? 'Đang kiểm tra phiên đăng nhập Quản trị...' : 'Checking admin session...'}
      </div>
    )
  }

  if (!user) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink/55 px-4 py-12">
        <img
          src="/images/hero-danang.webp"
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-45 blur-sm"
        />
        <div className="relative w-full max-w-md rounded-2xl border border-sand/80 bg-white p-7 shadow-2xl">
          <button
            type="button"
            onClick={onBack}
            aria-label={vi ? 'Đóng khung đăng nhập' : 'Close login dialog'}
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg leading-none text-ink/65 transition hover:border-teal hover:bg-sand/40 hover:text-ink"
          >
            ×
          </button>
          <div className="mb-4">
            <img
              src={DEFAULT_LOGO_URL}
              alt="DAD Explore"
              width={480}
              height={406}
              className="h-12 w-auto object-contain"
            />
          </div>
          <h1 className="font-serif text-2xl font-bold text-teal-dark sm:text-3xl">
            {vi ? 'Đăng nhập Quản trị' : 'Admin Sign In'}
          </h1>

          {apiOffline && (
            <>
              <p className="mt-1.5 text-justify text-sm leading-relaxed text-ink/75">
                {vi
                  ? 'Hệ thống quản trị yêu cầu xác thực trực tiếp qua máy chủ.'
                  : 'Admin CMS requires live backend authentication.'}
              </p>
              <div className="mt-4 rounded-xl border border-amber bg-amber/15 p-3.5 text-xs leading-relaxed text-ink">
                <strong>{vi ? 'Máy chủ API chưa kết nối:' : 'API offline:'}</strong>{' '}
                {vi
                  ? 'Môi trường xem trước hiện không gắn cơ sở dữ liệu nên chưa thể đăng nhập trực tiếp.'
                  : 'Preview environment is running without a connected database.'}
              </div>
            </>
          )}

          <form method="post" autoComplete="on" onSubmit={handleLogin} className="mt-5 space-y-4">
            <label className="block text-sm font-semibold text-ink">
              {vi ? 'Email quản trị' : 'Admin email'}
              <input
                type="email"
                name="username"
                required
                autoComplete="username"
                className="mt-1 block min-h-[2.65rem] w-full rounded-xl border border-sand bg-ivory/60 px-3.5 py-2 text-sm font-normal text-ink transition focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@dadexplore.com"
              />
            </label>
            <PasswordField
              label={vi ? 'Mật khẩu' : 'Password'}
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              placeholder={vi ? 'Nhập mật khẩu' : 'Enter password'}
            />
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink/85 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-sand accent-teal"
              />
              <span>{vi ? 'Ghi nhớ tài khoản' : 'Remember account'}</span>
            </label>
            {authError && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                {localizeAuthError(authError, lang, authErrorStatus)}
              </p>
            )}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
            >
              {loggingIn
                ? vi
                  ? 'Đang đăng nhập...'
                  : 'Signing in...'
                : vi
                  ? 'Đăng nhập Quản trị'
                  : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={onBack}
              className="w-full rounded-full border border-sand bg-white px-5 py-2 text-sm font-semibold text-ink/75 transition hover:border-teal hover:text-teal-dark"
            >
              {vi ? '← Quay lại trang chủ' : '← Back to website'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      {/* Full-width sticky Admin Header: Logo + Title (shifted 20% right) | Language, Account Icon Menu, Home (right) */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 border-b-2 border-teal-dark/25 bg-[#E2EFED] px-3 text-ink shadow-[0_2px_10px_rgba(11,90,84,0.08)] sm:gap-3 sm:px-6 lg:px-6">
        <div className="flex h-full min-w-0 flex-1 items-center">
          <button
            type="button"
            onClick={() => {
              setTab('dashboard')
              window.scrollTo({ top: 0, behavior: 'smooth' })
              document.documentElement.scrollTop = 0
              document.body.scrollTop = 0
            }}
            className="inline-flex min-w-0 max-w-full translate-x-[20%] items-center gap-2 rounded-lg py-1 transition hover:opacity-90 sm:gap-3"
            title="DAD Explore"
          >
            <img
              src={DEFAULT_LOGO_URL}
              alt="DAD Explore"
              width={480}
              height={406}
              className="h-9 w-auto shrink-0 object-contain sm:h-11"
            />
            <span className="truncate font-serif text-base font-bold tracking-tight text-teal-dark sm:text-xl">
              <span className="sm:hidden">{vi ? 'Quản trị' : 'Admin'}</span>
              <span className="hidden sm:inline">{vi ? 'Trang Quản trị' : 'Admin Portal'}</span>
            </span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          {/* Language Switcher */}
          <div
            className="inline-flex overflow-hidden rounded-full border border-teal-dark/25 bg-white/85 p-0.5 text-xs font-bold"
            role="group"
            aria-label={vi ? 'Ngôn ngữ' : 'Language'}
          >
            <button
              type="button"
              onClick={() => setLang('vi')}
              className={`rounded-full px-2.5 py-1 transition ${
                lang === 'vi' ? 'bg-teal-dark text-ivory shadow-sm' : 'text-ink/75 hover:text-teal-dark'
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`rounded-full px-2.5 py-1 transition ${
                lang === 'en' ? 'bg-teal-dark text-ivory shadow-sm' : 'text-ink/75 hover:text-teal-dark'
              }`}
            >
              EN
            </button>
          </div>

          {/* Account Icon Dropdown (Account info, Role & Sign out) */}
          <div className="relative" ref={accountMenuRef}>
            <button
              type="button"
              onClick={() => setAccountMenuOpen(open => !open)}
              aria-haspopup="menu"
              aria-expanded={accountMenuOpen}
              aria-label={vi ? 'Tài khoản' : 'Account'}
              title={`${user.name} · ${roleLabel(user.role, lang)}`}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                accountMenuOpen
                  ? 'border-teal-dark bg-teal-dark text-ivory shadow-sm'
                  : 'border-teal-dark/25 bg-white/85 text-teal-dark hover:border-teal-dark hover:bg-white'
              }`}
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </button>

            {accountMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 origin-top-right overflow-hidden rounded-2xl border border-sand bg-white text-ink shadow-xl"
              >
                <div className="border-b border-sand bg-ivory/80 px-4 py-3">
                  <p className="truncate font-serif text-sm font-bold text-teal-dark">{user.name}</p>
                  <p className="mt-0.5 truncate text-xs text-ink/65">{user.email}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-ink/55">
                      {vi ? 'Vai trò:' : 'Role:'}
                    </span>
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${roleBadgeClass(user.role)}`}>
                      {roleLabel(user.role, lang)}
                    </span>
                  </div>
                </div>

                <div className="p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false)
                      setEditingSelf({ name: user.name, email: user.email, newPassword: '' })
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-ink transition hover:bg-ivory hover:text-teal-dark"
                  >
                    <svg
                      className="h-4 w-4 text-teal-dark/80"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 20c0-4 3.6-6 8-6s8 2 8 6" />
                    </svg>
                    <span>{vi ? 'Thông tin tài khoản' : 'Account settings'}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setAccountMenuOpen(false)
                      handleLogout()
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>{vi ? 'Đăng xuất' : 'Sign out'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Home Button */}
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-dark/30 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-teal-dark transition hover:border-teal-dark hover:bg-teal-dark hover:text-ivory sm:text-sm"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5 10v10h14V10" />
            </svg>
            <span className="hidden sm:inline">{vi ? 'Trang chủ' : 'Home'}</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Sidebar Navigation filtered strictly by account role */}
        <aside className="sticky top-16 z-20 border-b border-sand bg-teal-dark text-ivory shadow-sm lg:h-[calc(100vh-4rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r lg:border-teal-dark/15 lg:shadow-none">
          <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col lg:gap-1 lg:px-3 lg:py-4">
            {NAV_IDS.filter(id => canAccessTab(user.role, id)).map(id => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`shrink-0 rounded-xl px-3.5 py-2.5 text-left text-sm sm:text-[15px] transition ${
                  tab === id
                    ? 'bg-ivory font-bold text-teal-dark shadow-sm'
                    : 'font-medium text-ivory/90 hover:bg-ivory/12 hover:text-white'
                }`}
              >
                {ADMIN_NAV_LABELS[lang][id]}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Workspace & Admin Footer */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        {notice && (
          <div
            role="status"
            aria-live="polite"
            onClick={() => {
              if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current)
              setNotice(null)
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/45 p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              className={`flex w-full max-w-md flex-col items-center rounded-3xl border bg-white px-7 py-6 text-center shadow-2xl ${
                notice.isError ? 'border-red-200' : 'border-teal/30'
              }`}
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  notice.isError ? 'bg-red-100 text-red-600' : 'bg-teal/15 text-teal-dark'
                }`}
              >
                {notice.isError ? (
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                ) : (
                  <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <p
                className={`mt-3.5 text-base font-bold leading-snug ${
                  notice.isError ? 'text-red-900' : 'text-ink'
                }`}
              >
                {notice.text}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current)
                  setNotice(null)
                }}
                className={`mt-5 rounded-full px-6 py-2 text-sm font-bold text-white shadow-sm transition ${
                  notice.isError ? 'bg-red-600 hover:bg-red-700' : 'bg-teal hover:bg-teal-dark'
                }`}
              >
                {vi ? 'Đóng' : 'OK'}
              </button>
            </div>
          </div>
        )}

        {/* DASHBOARD WITH SELECTABLE TIME RANGE */}
        {tab === 'dashboard' && (
          <DashboardTab
            dashboard={dashboard}
            bookings={bookings}
            onNavigateTab={t => setTab(t as AdminTab)}
          />
        )}

        {/* ANALYTICS & TRAFFIC */}
        {tab === 'analytics' && (
          <AnalyticsTab
            analytics={analyticsData}
            loading={analyticsLoading}
            range={analyticsRange}
            tours={tours}
            onRangeChange={async nextRange => {
              setAnalyticsRange(nextRange)
              setAnalyticsLoading(true)
              const res = await fetchAdminAnalytics(nextRange)
              setAnalyticsLoading(false)
              if (res.ok && res.data) setAnalyticsData(res.data)
            }}
            onReload={async () => {
              setAnalyticsLoading(true)
              const res = await fetchAdminAnalytics(analyticsRange)
              setAnalyticsLoading(false)
              if (res.ok && res.data) setAnalyticsData(res.data)
            }}
            onOpenSettings={() => setTab('settings')}
          />
        )}

        {/* REPORTS */}
        {tab === 'reports' && (
          <ReportsTab
            reports={reports}
            loading={reportsLoading}
            error={reportsError}
            onReload={() => loadTabData('reports')}
          />
        )}

        {/* BOOKINGS */}
        {tab === 'bookings' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                  {vi ? `Quản lý đặt chỗ (${bookingsTotal})` : `Bookings (${bookingsTotal})`}
                </h1>
                <p className="mt-1 text-sm font-medium text-ink/80">
                  {vi
                    ? 'Theo dõi yêu cầu mới, tạo đơn thủ công, gửi báo giá và cập nhật trạng thái.'
                    : 'Track inquiries, create manual bookings, issue quotes, and update statuses.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setShowNewBooking(v => !v)} className={btnPrimary}>
                  {vi ? 'Tạo đặt chỗ thủ công' : 'Create manual booking'}
                </button>
                <a href={bookingsExportCsvUrl()} className={btnSecondary}>
                  {vi ? 'Xuất CSV' : 'Export CSV'}
                </a>
              </div>
            </div>

            {showNewBooking && (() => {
              const serviceOptions: ComboboxOption[] = [
                ...tours.map(t => ({
                  value: vi ? t.nameVi : t.name,
                  label: vi ? t.nameVi : t.name,
                  sublabel: vi ? t.durationVi || t.category : t.duration || t.category,
                  keywords: `${t.name} ${t.nameVi} ${t.category}`,
                })),
                {
                  value: vi ? 'Đưa đón sân bay Đà Nẵng (1 chiều)' : 'Da Nang Airport Transfer (One-way)',
                  label: vi ? 'Đưa đón sân bay Đà Nẵng (1 chiều)' : 'Da Nang Airport Transfer (One-way)',
                  sublabel: vi ? 'Đưa đón sân bay' : 'Airport transfer',
                  keywords: 'airport san bay dad transfer',
                },
                {
                  value: vi ? 'Thuê xe riêng theo tuyến' : 'Private Car Charter',
                  label: vi ? 'Thuê xe riêng theo tuyến' : 'Private Car Charter',
                  sublabel: vi ? 'Thuê xe riêng' : 'Private car',
                  keywords: 'private car thue xe rieng',
                },
                {
                  value: vi ? 'Lịch trình thiết kế riêng' : 'Customized Itinerary',
                  label: vi ? 'Lịch trình thiết kế riêng' : 'Customized Itinerary',
                  sublabel: vi ? 'Tùy chỉnh' : 'Custom',
                  keywords: 'custom lich trinh rieng',
                },
              ]
              const countryOpts = getCountryOptions(lang)
              const locationOpts = getLocationOptions(lang)
              return (
                <form
                  onSubmit={async e => {
                    e.preventDefault()
                    if (newBk.travelDate && newBk.travelDate < minDate) {
                      return flash(vi ? 'Ngày đi không được là ngày đã qua.' : 'Travel date cannot be in the past.', true)
                    }
                    if (!isValidPhone(newBk.customerPhone)) {
                      return flash(getPhoneValidationMessage(lang), true)
                    }
                    if (!newBk.tourName.trim()) {
                      return flash(vi ? 'Vui lòng chọn hoặc nhập tên dịch vụ / tour.' : 'Please select or enter a service / tour name.', true)
                    }
                    const quotedNum = newBk.quotedTotalUsd.trim() ? Number(newBk.quotedTotalUsd) : null
                    if (quotedNum !== null && (!Number.isFinite(quotedNum) || quotedNum < 0)) {
                      return flash(vi ? 'Báo giá (USD) phải là số không âm hợp lệ.' : 'Quoted total (USD) must be a non-negative number.', true)
                    }
                    const matchedTour = tours.find(
                      t => t.nameVi.toLowerCase() === newBk.tourName.trim().toLowerCase() || t.name.toLowerCase() === newBk.tourName.trim().toLowerCase()
                    )
                    const res = await createAdminBooking({
                      serviceType: newBk.serviceType,
                      tourId: matchedTour?.id,
                      tourName: newBk.tourName.trim(),
                      travelDate: newBk.travelDate || undefined,
                      adults: Math.max(1, Number(newBk.adults) || 1),
                      children: Math.max(0, Number(newBk.children) || 0),
                      vehicleType: newBk.vehicleType,
                      pickupLocation: newBk.pickupLocation.trim() || undefined,
                      dropoffLocation: newBk.dropoffLocation.trim() || undefined,
                      customerName: newBk.customerName.trim(),
                      customerPhone: newBk.customerPhone.trim(),
                      customerEmail: newBk.customerEmail.trim() || undefined,
                      customerCountry: newBk.customerCountry.trim() || undefined,
                      status: newBk.status,
                      quotedTotalUsd: quotedNum,
                      notes: newBk.notes.trim() || undefined,
                      optionalServices: [],
                      currency: vi ? 'VND' : 'USD',
                      priceMode: quotedNum !== null ? 'fixed' : 'contact',
                      lang,
                    })
                    if (!res.ok) return flash(vi ? `Lỗi tạo đơn: ${formatApiError(res.error || '', lang)}` : `Create failed: ${formatApiError(res.error || '', lang)}`, true)
                    setShowNewBooking(false)
                    setNewBk({
                      serviceType: 'tour',
                      tourName: '',
                      travelDate: '',
                      adults: 2,
                      children: 0,
                      vehicleType: vehicles[0] ? `${vehicles[0].seats} seats` : '4 seats',
                      pickupLocation: '',
                      dropoffLocation: '',
                      customerName: '',
                      customerPhone: '',
                      customerEmail: '',
                      customerCountry: '',
                      status: 'new_inquiry',
                      quotedTotalUsd: '',
                      notes: '',
                    })
                    flash(vi ? 'Đã tạo đơn đặt chỗ mới.' : 'Booking created.')
                    loadBookings()
                  }}
                  className="grid gap-3.5 rounded-2xl border border-teal/40 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-3"
                >
                  <div className="sm:col-span-2 lg:col-span-3">
                    <h2 className="font-serif text-lg font-bold text-teal-dark">
                      {vi ? 'Tạo đơn đặt chỗ thủ công' : 'Create manual booking'}
                    </h2>
                    <p className="mt-0.5 text-xs text-ink/65">
                      {vi
                        ? 'Điền thông tin khách hàng và lịch trình. Các ô có mũi tên đều hỗ trợ tìm kiếm gợi ý hoặc tự nhập.'
                        : 'Enter guest and trip details. Dropdown fields support searchable suggestions or custom entries.'}
                    </p>
                  </div>

                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Họ tên khách hàng' : 'Customer name'} <span className="text-red-600">*</span>
                    <input required placeholder={vi ? 'VD: Nguyễn Văn An' : 'e.g. John Smith'} className={fieldCls} value={newBk.customerName} onChange={e => setNewBk({ ...newBk, customerName: e.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Số điện thoại / WhatsApp' : 'Phone / WhatsApp'} <span className="text-red-600">*</span>
                    <input
                      required
                      type="tel"
                      inputMode="tel"
                      aria-invalid={hasImmediatePhoneError(newBk.customerPhone)}
                      placeholder="+84 ..."
                      className={`${fieldCls}${hasImmediatePhoneError(newBk.customerPhone) ? ' !border-red-500 focus:!border-red-500 focus:!ring-red-200' : ''}`}
                      value={newBk.customerPhone}
                      onChange={e => setNewBk({ ...newBk, customerPhone: e.target.value })}
                    />
                    {hasImmediatePhoneError(newBk.customerPhone) && (
                      <span role="alert" className="mt-1 block text-xs font-medium text-red-700">{getPhoneValidationMessage(lang)}</span>
                    )}
                  </label>
                  <label className="text-xs font-semibold text-ink/80">
                    Email
                    <input type="email" placeholder="guest@example.com" className={fieldCls} value={newBk.customerEmail} onChange={e => setNewBk({ ...newBk, customerEmail: e.target.value })} />
                  </label>

                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Loại dịch vụ' : 'Service type'}
                    <SelectField className={fieldCls} value={newBk.serviceType} onChange={e => setNewBk({ ...newBk, serviceType: e.target.value as ServiceType })}>
                      <option value="tour">{vi ? 'Tour riêng' : 'Private Tour'}</option>
                      <option value="private_car">{vi ? 'Thuê xe riêng' : 'Private Car'}</option>
                      <option value="airport_transfer">{vi ? 'Đưa đón sân bay' : 'Airport Transfer'}</option>
                      <option value="custom">{vi ? 'Lịch trình tùy chỉnh' : 'Custom Itinerary'}</option>
                    </SelectField>
                  </label>
                  <div className="text-xs font-semibold text-ink/80">
                    <label htmlFor="manual-bk-tour">{vi ? 'Tên dịch vụ / tour' : 'Service / tour name'} <span className="text-red-600">*</span></label>
                    <SearchableCombobox
                      id="manual-bk-tour"
                      required
                      value={newBk.tourName}
                      onChange={v => setNewBk({ ...newBk, tourName: v })}
                      options={serviceOptions}
                      maxItems={10}
                      inputClassName={fieldCls}
                      suggestedLabel={vi ? 'Gợi ý tour & dịch vụ' : 'Suggested tours & services'}
                      emptyText={vi ? 'Không có sẵn - hệ thống sẽ dùng tên bạn vừa nhập.' : 'Not listed - your custom name will be kept.'}
                      placeholder={vi ? 'Chọn hoặc nhập tên tour / dịch vụ...' : 'Select or type tour / service...'}
                    />
                  </div>
                  <div className="text-xs font-semibold text-ink/80">
                    <label htmlFor="manual-bk-country">{vi ? 'Quốc gia' : 'Country'}</label>
                    <SearchableCombobox
                      id="manual-bk-country"
                      value={newBk.customerCountry}
                      onChange={v => setNewBk({ ...newBk, customerCountry: v })}
                      options={countryOpts}
                      maxItems={10}
                      inputClassName={fieldCls}
                      suggestedLabel={vi ? 'Gợi ý quốc gia' : 'Suggested countries'}
                      emptyText={vi ? 'Không có sẵn - hệ thống sẽ dùng tên bạn vừa nhập.' : 'Not listed - your entry will be kept.'}
                      placeholder={vi ? 'Tìm Việt Nam, Úc, Singapore...' : 'Search Vietnam, Australia...'}
                    />
                  </div>

                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Ngày đi' : 'Travel date'}
                    <DateField min={minDate} className={fieldCls} value={newBk.travelDate} onChange={v => setNewBk({ ...newBk, travelDate: v })} />
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="text-xs font-semibold text-ink/80">
                      {vi ? 'Người lớn' : 'Adults'}
                      <input type="number" min={1} max={60} className={fieldCls} value={newBk.adults} onChange={e => setNewBk({ ...newBk, adults: Math.max(1, Number(e.target.value) || 1) })} />
                    </label>
                    <label className="text-xs font-semibold text-ink/80">
                      {vi ? 'Trẻ em' : 'Children'}
                      <input type="number" min={0} max={40} className={fieldCls} value={newBk.children} onChange={e => setNewBk({ ...newBk, children: Math.max(0, Number(e.target.value) || 0) })} />
                    </label>
                  </div>
                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Loại xe' : 'Vehicle type'}
                    <SelectField className={fieldCls} value={newBk.vehicleType} onChange={e => setNewBk({ ...newBk, vehicleType: e.target.value })}>
                      {(vehicles.length > 0 ? vehicles.map(v => `${v.seats} seats`) : ['4 seats', '7 seats', '9 seats', '16 seats']).map(vt => (
                        <option key={vt} value={vt}>
                          {vi ? vt.replace(/seats?/i, 'chỗ') : vt}
                        </option>
                      ))}
                    </SelectField>
                  </label>

                  <div className="text-xs font-semibold text-ink/80">
                    <label htmlFor="manual-bk-pickup">{vi ? 'Điểm đón' : 'Pickup location'}</label>
                    <SearchableCombobox
                      id="manual-bk-pickup"
                      value={newBk.pickupLocation}
                      onChange={v => setNewBk({ ...newBk, pickupLocation: v })}
                      options={locationOpts}
                      maxItems={10}
                      inputClassName={fieldCls}
                      suggestedLabel={vi ? 'Địa điểm phổ biến' : 'Popular locations'}
                      emptyText={vi ? 'Không có sẵn - hệ thống sẽ lưu địa chỉ bạn nhập.' : 'Not listed - your custom location will be kept.'}
                      placeholder={vi ? 'Sân bay, khách sạn, Hội An...' : 'Airport, hotel, Hoi An...'}
                    />
                  </div>
                  <div className="text-xs font-semibold text-ink/80">
                    <label htmlFor="manual-bk-dropoff">{vi ? 'Điểm trả' : 'Drop-off location'}</label>
                    <SearchableCombobox
                      id="manual-bk-dropoff"
                      value={newBk.dropoffLocation}
                      onChange={v => setNewBk({ ...newBk, dropoffLocation: v })}
                      options={locationOpts}
                      maxItems={10}
                      inputClassName={fieldCls}
                      suggestedLabel={vi ? 'Địa điểm phổ biến' : 'Popular locations'}
                      emptyText={vi ? 'Không có sẵn - hệ thống sẽ lưu địa chỉ bạn nhập.' : 'Not listed - your custom location will be kept.'}
                      placeholder={vi ? 'Khách sạn, Bà Nà, Huế...' : 'Hotel, Ba Na, Hue...'}
                    />
                  </div>
                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Trạng thái ban đầu' : 'Initial status'}
                    <SelectField className={fieldCls} value={newBk.status} onChange={e => setNewBk({ ...newBk, status: e.target.value as BookingStatus })}>
                      {BOOKING_STATUSES.map(s => (
                        <option key={s.value} value={s.value}>{vi ? s.labelVi : s.labelEn}</option>
                      ))}
                    </SelectField>
                  </label>

                  <label className="text-xs font-semibold text-ink/80">
                    {vi ? 'Báo giá dự kiến (USD)' : 'Quoted total (USD)'}
                    <input type="number" min={0} step="any" placeholder={vi ? 'Để trống nếu báo giá sau' : 'Leave blank if TBD'} className={fieldCls} value={newBk.quotedTotalUsd} onChange={e => setNewBk({ ...newBk, quotedTotalUsd: e.target.value })} />
                  </label>
                  <label className="text-xs font-semibold text-ink/80 sm:col-span-2">
                    {vi ? 'Ghi chú nội bộ / yêu cầu khách' : 'Notes / special requests'}
                    <input placeholder={vi ? 'Giờ đón, số hiệu chuyến bay, ăn Halal/chay, ghế trẻ em...' : 'Pickup time, flight no., Halal/veg, baby seat...'} className={fieldCls} value={newBk.notes} onChange={e => setNewBk({ ...newBk, notes: e.target.value })} />
                  </label>

                  <div className="flex flex-wrap justify-end gap-2.5 border-t border-sand pt-3 sm:col-span-2 lg:col-span-3">
                    <button type="button" onClick={() => setShowNewBooking(false)} className={btnSecondary}>
                      {vi ? 'Hủy' : 'Cancel'}
                    </button>
                    <button type="submit" className={btnPrimary}>
                      {vi ? 'Lưu đơn đặt chỗ' : 'Save booking'}
                    </button>
                  </div>
                </form>
              )
            })()}

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                placeholder={vi ? 'Tìm mã đơn, tên, SĐT...' : 'Search code, name, phone...'}
                className={`${fieldCls} mt-0`}
                value={bookingSearch}
                onChange={e => setBookingSearch(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2.5 sm:contents">
                <SelectField className={`${fieldCls} mt-0`} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">{vi ? 'Tất cả trạng thái' : 'All statuses'}</option>
                  {BOOKING_STATUSES.map(s => (
                    <option key={s.value} value={s.value}>{vi ? s.labelVi : s.labelEn}</option>
                  ))}
                </SelectField>
                <SelectField className={`${fieldCls} mt-0`} value={serviceFilter} onChange={e => setServiceFilter(e.target.value)}>
                  <option value="all">{vi ? 'Tất cả dịch vụ' : 'All services'}</option>
                  <option value="tour">{vi ? 'Tour riêng' : 'Private tour'}</option>
                  <option value="private_car">{vi ? 'Thuê xe riêng' : 'Private car'}</option>
                  <option value="airport_transfer">{vi ? 'Đón sân bay' : 'Airport transfer'}</option>
                  <option value="custom">{vi ? 'Thiết kế riêng' : 'Custom'}</option>
                </SelectField>
              </div>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input type="checkbox" checked={includeArchived} onChange={e => setIncludeArchived(e.target.checked)} />
                  {vi ? 'Gồm lưu trữ' : 'Archived'}
                </label>
                <button type="button" onClick={loadBookings} className={btnSecondary}>
                  {vi ? 'Lọc' : 'Filter'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-sand bg-ivory/90 text-ink/80">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Mã đơn' : 'Code'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Khách hàng' : 'Customer'}</th>
                    <th className="min-w-[13rem] whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Dịch vụ' : 'Service'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Ngày đi' : 'Date'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Trạng thái' : 'Status'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Tổng tiền' : 'Total'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Thao tác' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {pgBookings.pageItems.map(bk => {
                    const meta = BOOKING_STATUSES.find(s => s.value === bk.status)
                    return (
                      <tr key={bk.id} className="hover:bg-ivory/50">
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-teal-dark">{bk.bookingCode}</td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="font-semibold text-ink">{bk.customerName}</div>
                          <div className="text-xs text-ink/65">{bk.customerPhone}</div>
                        </td>
                        <td className="min-w-[13rem] px-4 py-3.5">{bk.tourName}</td>
                        <td className="whitespace-nowrap px-4 py-3.5">{bk.travelDate || (vi ? 'Linh hoạt' : 'Flexible')}</td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${meta?.tone ?? 'bg-sand'}`}>
                            {meta ? (vi ? meta.labelVi : meta.labelEn) : bk.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-ink">
                          {bk.quotedTotalUsd ?? bk.estimatedTotalUsd
                            ? `$${bk.quotedTotalUsd ?? bk.estimatedTotalUsd}`
                            : vi
                              ? 'Liên hệ'
                              : 'Contact'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(bk)}
                            className="shrink-0 whitespace-nowrap rounded-full border border-teal px-3.5 py-1 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white"
                          >
                            {vi ? 'Chi tiết' : 'Open'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {bookings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-ink/65">
                        {vi ? 'Chưa có đơn đặt chỗ.' : 'No bookings yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={pgBookings.page} totalPages={pgBookings.totalPages} total={pgBookings.total} pageSize={pgBookings.pageSize} onChange={pgBookings.setPage} />
          </div>
        )}

        {/* CRM CUSTOMERS */}
        {tab === 'customers' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                  {vi ? `Khách hàng CRM (${customers.length})` : `Customers CRM (${customers.length})`}
                </h1>
                <p className="mt-1 text-sm font-medium text-ink/80">
                  {vi
                    ? 'Lưu trữ thông tin khách hàng, phân nhóm VIP và lịch sử chăm sóc.'
                    : 'Manage customer profiles, VIP segmentation, and care history.'}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowNewCustomer(v => !v)} className={btnPrimary}>
                  {vi ? 'Thêm khách hàng' : 'Add customer'}
                </button>
                <a href={customersExportCsvUrl()} className={btnSecondary}>
                  {vi ? 'Xuất CSV' : 'Export CSV'}
                </a>
              </div>
            </div>

            {showNewCustomer && (
              <form
                onSubmit={async e => {
                  e.preventDefault()
                  if (!isValidPhone(newCust.phone)) {
                    return flash(getPhoneValidationMessage(lang), true)
                  }
                  const res = await saveAdminCustomer(newCust)
                  if (!res.ok) return flash(vi ? `Lỗi lưu khách: ${formatApiError(res.error || '', lang)}` : `Save failed: ${formatApiError(res.error || '', lang)}`, true)
                  setShowNewCustomer(false)
                  setNewCust({ name: '', phone: '', email: '', country: '', segment: 'lead', notes: '' })
                  flash(vi ? 'Đã lưu khách hàng vào CRM.' : 'Customer saved.')
                  loadTabData('customers')
                }}
                className="grid gap-3.5 rounded-2xl border border-teal/40 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-3"
              >
                <div className="sm:col-span-2 lg:col-span-3">
                  <h2 className="font-serif text-lg font-bold text-teal-dark">
                    {vi ? 'Thêm khách hàng mới' : 'Add new customer'}
                  </h2>
                </div>
                <label className="text-xs font-semibold text-ink/80">
                  {vi ? 'Họ tên' : 'Full name'} <span className="text-red-600">*</span>
                  <input required placeholder={vi ? 'VD: Nguyễn Văn An' : 'e.g. Sarah Lee'} className={fieldCls} value={newCust.name} onChange={e => setNewCust({ ...newCust, name: e.target.value })} />
                </label>
                <label className="text-xs font-semibold text-ink/80">
                  {vi ? 'Số điện thoại / WhatsApp' : 'Phone / WhatsApp'} <span className="text-red-600">*</span>
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    aria-invalid={hasImmediatePhoneError(newCust.phone)}
                    placeholder="+84 ..."
                    className={`${fieldCls}${hasImmediatePhoneError(newCust.phone) ? ' !border-red-500 focus:!border-red-500 focus:!ring-red-200' : ''}`}
                    value={newCust.phone}
                    onChange={e => setNewCust({ ...newCust, phone: e.target.value })}
                  />
                  {hasImmediatePhoneError(newCust.phone) && (
                    <span role="alert" className="mt-1 block text-xs font-medium text-red-700">{getPhoneValidationMessage(lang)}</span>
                  )}
                </label>
                <label className="text-xs font-semibold text-ink/80">
                  Email
                  <input type="email" placeholder="guest@example.com" className={fieldCls} value={newCust.email} onChange={e => setNewCust({ ...newCust, email: e.target.value })} />
                </label>
                <div className="text-xs font-semibold text-ink/80">
                  <label htmlFor="new-cust-country">{vi ? 'Quốc gia' : 'Country'}</label>
                  <SearchableCombobox
                    id="new-cust-country"
                    value={newCust.country}
                    onChange={v => setNewCust({ ...newCust, country: v })}
                    options={getCountryOptions(lang)}
                    maxItems={10}
                    inputClassName={fieldCls}
                    suggestedLabel={vi ? 'Gợi ý quốc gia' : 'Suggested countries'}
                    emptyText={vi ? 'Không có sẵn - hệ thống sẽ dùng tên bạn vừa nhập.' : 'Not listed - your entry will be kept.'}
                    placeholder={vi ? 'Tìm Việt Nam, Úc, Singapore...' : 'Search Vietnam, Australia...'}
                  />
                </div>
                <label className="text-xs font-semibold text-ink/80">
                  {vi ? 'Phân nhóm khách hàng' : 'Segment'}
                  <SelectField className={fieldCls} value={newCust.segment} onChange={e => setNewCust({ ...newCust, segment: e.target.value })}>
                    <option value="lead">{customerSegmentLabel('lead', lang)}</option>
                    <option value="new">{customerSegmentLabel('new', lang)}</option>
                    <option value="returning">{customerSegmentLabel('returning', lang)}</option>
                    <option value="vip">{customerSegmentLabel('vip', lang)}</option>
                    <option value="family">{customerSegmentLabel('family', lang)}</option>
                    <option value="corporate">{customerSegmentLabel('corporate', lang)}</option>
                    <option value="inactive">{customerSegmentLabel('inactive', lang)}</option>
                  </SelectField>
                </label>
                <label className="text-xs font-semibold text-ink/80">
                  {vi ? 'Ghi chú' : 'Notes'}
                  <input placeholder={vi ? 'Halal/chay, khung giờ thích hợp, nguồn...' : 'Halal/veg, preferred time, referral...'} className={fieldCls} value={newCust.notes} onChange={e => setNewCust({ ...newCust, notes: e.target.value })} />
                </label>
                <div className="flex flex-wrap justify-end gap-2.5 border-t border-sand pt-3 sm:col-span-2 lg:col-span-3">
                  <button type="button" onClick={() => setShowNewCustomer(false)} className={btnSecondary}>
                    {vi ? 'Hủy' : 'Cancel'}
                  </button>
                  <button type="submit" className={btnPrimary}>
                    {vi ? 'Lưu khách hàng' : 'Save customer'}
                  </button>
                </div>
              </form>
            )}

            <input
              placeholder={vi ? 'Tìm tên, email hoặc số điện thoại...' : 'Search name, email, or phone...'}
              className={`${fieldCls} max-w-md`}
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
            />

            <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-sand bg-ivory/90 text-ink/80">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Khách hàng' : 'Customer'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Liên hệ' : 'Contact'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Nhóm khách' : 'Segment'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Số đơn' : 'Bookings'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Chi tiêu (USD)' : 'Spent (USD)'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Thao tác' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {pgCustomers.pageItems.map(c => (
                    <tr key={c.id} className="hover:bg-ivory/40">
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-ink">{c.name}</td>
                      <td className="px-4 py-3.5">
                        <div>{c.phone}</div>
                        <div className="text-xs text-ink/65">{c.email || '-'}</div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <SelectField
                          wrapperClassName="min-w-[8.75rem] w-fit"
                          iconClassName="right-2 h-4 w-4 text-teal-dark"
                          className="whitespace-nowrap rounded-lg border border-sand bg-ivory py-1.5 pl-3 pr-8 text-xs font-semibold text-ink"
                          value={c.segment === 'repeat' ? 'returning' : c.segment}
                          onChange={async e => {
                            const res = await updateAdminCustomer(c.id, { segment: e.target.value })
                            if (!res.ok) return flash(vi ? `Lỗi: ${formatApiError(res.error || '', lang)}` : `Error: ${formatApiError(res.error || '', lang)}`, true)
                            loadTabData('customers')
                          }}
                        >
                          <option value="lead">{customerSegmentLabel('lead', lang)}</option>
                          <option value="new">{customerSegmentLabel('new', lang)}</option>
                          <option value="returning">{customerSegmentLabel('returning', lang)}</option>
                          <option value="vip">{customerSegmentLabel('vip', lang)}</option>
                          <option value="family">{customerSegmentLabel('family', lang)}</option>
                          <option value="corporate">{customerSegmentLabel('corporate', lang)}</option>
                          <option value="inactive">{customerSegmentLabel('inactive', lang)}</option>
                        </SelectField>
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold">{c.bookingCount}</td>
                      <td className="px-4 py-3.5 text-right font-bold text-teal-dark">${(c.totalSpentUsd ?? 0).toLocaleString()}</td>
                      <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
                        >
                          {vi ? 'Chi tiết / Gộp' : 'Details / Merge'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              title: vi ? 'Xác nhận xóa khách hàng' : 'Confirm delete customer',
                              message: vi ? `Xóa khách hàng "${c.name}"? Thao tác không thể hoàn tác.` : `Delete "${c.name}"? This cannot be undone.`,
                              onConfirm: async () => {
                                const res = await deleteAdminCustomer(c.id)
                                if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`, true)
                                loadTabData('customers')
                              },
                            })
                          }
                          className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                        >
                          {vi ? 'Xóa' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-ink/65">
                        {vi ? 'Không tìm thấy khách hàng nào.' : 'No customers found.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={pgCustomers.page} totalPages={pgCustomers.totalPages} total={pgCustomers.total} pageSize={pgCustomers.pageSize} onChange={pgCustomers.setPage} />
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
              if (!res.ok) return flash(vi ? `Lỗi lưu tour: ${res.error}` : `Save failed: ${res.error}`, true)
              flash(vi ? 'Đã lưu tour thành công.' : 'Tour saved.')
              onDataChanged()
              loadTabData('tours')
            }}
            onDelete={async id => {
              const res = await deleteAdminTour(id)
              if (!res.ok) return flash(vi ? `Lỗi xóa tour: ${res.error}` : `Delete failed: ${res.error}`, true)
              flash(vi ? 'Đã cập nhật / lưu trữ tour.' : 'Tour updated.')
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
              if (!res.ok) return flash(vi ? `Lỗi lưu xe: ${res.error}` : `Save failed: ${res.error}`, true)
              flash(vi ? 'Đã lưu loại xe thành công.' : 'Vehicle saved.')
              onDataChanged()
              loadTabData('vehicles')
            }}
            onDelete={async id => {
              const res = await deleteAdminVehicle(id)
              if (!res.ok) return flash(vi ? `Lỗi xóa xe: ${res.error}` : `Delete failed: ${res.error}`, true)
              flash(vi ? 'Đã xóa loại xe.' : 'Vehicle deleted.')
              onDataChanged()
              loadTabData('vehicles')
            }}
          />
        )}

        {/* DESTINATIONS */}
        {tab === 'destinations' && (
          <DestinationsTab items={destinations} onReload={() => { loadTabData('destinations'); onDataChanged() }} flash={m => flash(m)} />
        )}

        {/* PRICING (Friendly Names instead of tour:danang-city) */}
        {tab === 'pricing' && (
          <div className="space-y-5">
            <div>
              <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                {vi ? 'Bảng giá linh hoạt' : 'Flexible Pricing'}
              </h1>
              <p className="mt-1 text-sm font-medium text-ink/80">
                {vi
                  ? 'Thiết lập giá cố định hoặc chế độ liên hệ báo giá cho từng tour và loại xe.'
                  : 'Configure fixed rates or contact-for-quote pricing for every tour and vehicle.'}
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Object.entries(pricingMap).map(([key, price]) => {
                const [entityType, entityId] = key.split(':') as ['tour' | 'vehicle', string]
                const info = formatPricingEntityName(key, tours, vehicles, lang)
                return (
                  <div key={key} className="flex min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-sand bg-white p-4 shadow-sm">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${info.isVehicle ? 'bg-amber/25 text-ink' : 'bg-teal/15 text-teal-dark'}`}>
                            {info.typeLabel}
                          </span>
                          <p className="mt-1.5 line-clamp-2 font-serif text-base font-bold text-ink">{info.title}</p>
                        </div>
                        <div className="shrink-0">
                          <PriceDisplay price={price} variant="inline" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5 text-sm">
                        <label className="min-w-0 text-xs font-semibold text-ink/75">
                          {vi ? 'Chế độ giá' : 'Pricing mode'}
                          <SelectField
                            className={fieldCls}
                            value={price.mode}
                            onChange={e =>
                              setPricingMap(prev => ({
                                ...prev,
                                [key]: { ...price, mode: e.target.value as PriceMode },
                              }))
                            }
                          >
                            <option value="fixed">{vi ? 'Giá cố định' : 'Fixed price'}</option>
                            <option value="contact">{vi ? 'Liên hệ' : 'Contact'}</option>
                          </SelectField>
                        </label>
                        <label className="min-w-0 text-xs font-semibold text-ink/75">
                          {vi ? 'Đơn vị tính' : 'Unit'}
                          <SelectField
                            className={fieldCls}
                            value={price.unit}
                            onChange={e =>
                              setPricingMap(prev => ({
                                ...prev,
                                [key]: { ...price, unit: e.target.value as PriceUnit },
                              }))
                            }
                          >
                            <option value="per_person">{vi ? '/ khách' : '/ person'}</option>
                            <option value="per_vehicle">{vi ? '/ xe' : '/ vehicle'}</option>
                            <option value="package">{vi ? '/ gói' : '/ package'}</option>
                          </SelectField>
                        </label>
                      </div>
                    </div>
                    <div className="flex items-end gap-2.5">
                      <label className="min-w-0 flex-1 text-xs font-semibold text-ink/75">
                        {vi ? 'Giá gốc (USD)' : 'Base price (USD)'}
                        <div className="relative mt-1.5">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-ink/55">
                            $
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="1"
                            disabled={price.mode === 'contact'}
                            className="block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory py-2 pl-7 pr-11 text-sm font-semibold text-ink focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/15 disabled:opacity-55"
                            placeholder="0"
                            value={price.amountUsd ?? ''}
                            onChange={e =>
                              setPricingMap(prev => ({
                                ...prev,
                                [key]: { ...price, amountUsd: e.target.value ? Number(e.target.value) : undefined },
                              }))
                            }
                          />
                          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-ink/50">
                            USD
                          </span>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await saveAdminPricing(entityType, entityId, price)
                          if (!res.ok) return flash(vi ? `Lỗi lưu giá: ${formatApiError(res.error || '', lang)}` : `Save failed: ${formatApiError(res.error || '', lang)}`, true)
                          flash(vi ? `Đã lưu bảng giá cho ${info.title}.` : `Pricing saved for ${info.title}.`)
                          onDataChanged()
                        }}
                        className={`${btnPrimary} shrink-0 whitespace-nowrap !px-4 !py-2.5 !text-xs`}
                      >
                        {vi ? 'Lưu giá' : 'Save'}
                      </button>
                    </div>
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
            canWrite={hasPermission(user.role, 'cms:write')}
            canDelete={hasPermission(user.role, 'cms:delete')}
            onSave={async review => {
              const res = await saveAdminReview(review)
              if (!res.ok) return flash(vi ? `Lỗi lưu đánh giá: ${res.error}` : `Save failed: ${res.error}`, true)
              flash(vi ? 'Đã lưu đánh giá.' : 'Review saved.')
              onDataChanged()
              loadTabData('reviews')
            }}
            onDelete={async id => {
              const res = await deleteAdminReview(id)
              if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`, true)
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
              if (!res.ok) return flash(vi ? `Lỗi lưu hỏi đáp: ${res.error}` : `Save failed: ${res.error}`, true)
              flash(vi ? 'Đã lưu câu hỏi thường gặp.' : 'FAQ saved.')
              onDataChanged()
              loadTabData('faqs')
            }}
            onDelete={async id => {
              const res = await deleteAdminFaq(id)
              if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`, true)
              onDataChanged()
              loadTabData('faqs')
            }}
          />
        )}

        {/* MEDIA LIBRARY */}
        {tab === 'media' && (
          <MediaLibraryTab items={mediaItems} onReload={() => loadTabData('media')} flash={m => flash(m)} />
        )}

        {/* POLICIES */}
        {tab === 'policies' && (
          <PoliciesEditor
            settings={settings}
            onSaveSetting={async patch => {
              const res = await saveAdminSettings(patch)
              if (!res.ok) {
                flash(vi ? `Lỗi lưu chính sách: ${res.error}` : `Save failed: ${res.error}`, true)
                return
              }
              setSettings(prev => ({ ...prev, ...patch }))
              flash(vi ? 'Đã lưu nội dung chính sách.' : 'Policy saved.')
              onDataChanged()
            }}
          />
        )}

        {/* NEWSLETTER */}
        {tab === 'newsletter' && (
          <div className="space-y-5">
            <div>
              <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                {vi ? `Danh sách bản tin (${subscribers.length})` : `Newsletter Subscribers (${subscribers.length})`}
              </h1>
              <p className="mt-1 text-sm font-medium text-ink/80">
                {vi
                  ? 'Quản lý danh sách email đăng ký nhận ưu đãi và cẩm nang du lịch.'
                  : 'Manage subscribers receiving travel tips and special offers.'}
              </p>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault()
                const res = await addAdminSubscriber(subEmail.trim(), lang, 'admin')
                if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`, true)
                setSubEmail('')
                flash(vi ? 'Đã thêm email đăng ký.' : 'Subscriber added.')
                loadTabData('newsletter')
              }}
              className="flex max-w-lg flex-wrap gap-2.5 sm:flex-nowrap"
            >
              <input
                type="email"
                required
                placeholder="email@example.com"
                className={`${fieldCls} mt-0 flex-1`}
                value={subEmail}
                onChange={e => setSubEmail(e.target.value)}
              />
              <button type="submit" className={`${btnPrimary} shrink-0`}>
                {vi ? 'Thêm email' : 'Add email'}
              </button>
            </form>
            <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-sand bg-ivory/90 text-ink/80">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Email</th>
                    <th className="px-4 py-3.5 font-semibold">{vi ? 'Ngôn ngữ' : 'Language'}</th>
                    <th className="px-4 py-3.5 font-semibold">{vi ? 'Trạng thái' : 'Status'}</th>
                    <th className="px-5 py-3.5 text-right font-semibold">{vi ? 'Thao tác' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {pgSubscribers.pageItems.map(s => (
                    <tr key={s.id} className="hover:bg-ivory/40">
                      <td className="px-5 py-3.5 font-medium text-ink">{s.email}</td>
                      <td className="px-4 py-3.5 font-semibold text-ink/75">{s.lang.toUpperCase()}</td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${s.status === 'active' ? 'bg-teal/15 text-teal-dark' : 'bg-sand text-ink/70'}`}>
                          {newsletterStatusLabel(s.status, lang)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateAdminSubscriber(s.id, s.status === 'active' ? 'unsubscribed' : 'active')
                            loadTabData('newsletter')
                          }}
                          className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
                        >
                          {vi ? 'Đổi trạng thái' : 'Toggle status'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              title: vi ? 'Xác nhận xóa email đăng ký' : 'Confirm delete subscriber',
                              message: vi ? `Xóa email "${s.email}" khỏi danh sách bản tin?` : `Remove "${s.email}" from newsletter list?`,
                              onConfirm: async () => {
                                await deleteAdminSubscriber(s.id)
                                loadTabData('newsletter')
                              },
                            })
                          }
                          className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                        >
                          {vi ? 'Xóa' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {subscribers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-ink/65">
                        {vi ? 'Chưa có email đăng ký nào.' : 'No subscribers yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={pgSubscribers.page} totalPages={pgSubscribers.totalPages} total={pgSubscribers.total} pageSize={pgSubscribers.pageSize} onChange={pgSubscribers.setPage} />
          </div>
        )}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div className="space-y-5">
            <div>
              <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                {vi ? 'Cài đặt website' : 'Website Settings'}
              </h1>
              <p className="mt-1 text-sm font-medium text-ink/80">
                {vi
                  ? 'Cập nhật thông tin thương hiệu, liên hệ, thanh thông báo và tỷ giá hiển thị.'
                  : 'Configure brand details, contact channels, promo ticker, and exchange rate.'}
              </p>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault()
                if (settings.whatsapp_number?.trim() && !isValidPhone(settings.whatsapp_number)) {
                  return flash(getPhoneValidationMessage(lang, false), true)
                }
                if (settings.whatsapp_display?.trim() && !isValidPhone(settings.whatsapp_display)) {
                  return flash(getPhoneValidationMessage(lang, false), true)
                }
                const res = await saveAdminSettings(settings)
                if (!res.ok) return flash(vi ? `Lỗi lưu cài đặt: ${formatApiError(res.error || '', lang)}` : `Save failed: ${formatApiError(res.error || '', lang)}`, true)
                flash(vi ? 'Đã lưu cài đặt thành công.' : 'Settings saved.')
                onDataChanged()
              }}
              className="grid gap-4 rounded-2xl border border-sand bg-white p-5 shadow-sm sm:grid-cols-2"
            >
              {/* Brand Logo Editor */}
              <div className="rounded-xl border border-sand bg-ivory/70 p-4 sm:col-span-2">
                <p className="text-sm font-bold text-ink">{vi ? 'Logo website' : 'Website Logo'}</p>
                <p className="mt-0.5 text-xs text-ink/70">
                  {vi
                    ? 'Logo hiển thị trên thanh điều hướng trang chủ, chân trang, trang quản trị và thẻ chia sẻ.'
                    : 'Shown across the site header, footer, admin portal, and share metadata.'}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div className="flex h-20 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sand bg-white p-2 shadow-sm">
                    <img
                      src={DEFAULT_LOGO_URL}
                      alt="Logo preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="min-w-[220px] flex-1 space-y-2">
                    <input
                      className={`${fieldCls} mt-0`}
                      placeholder={vi ? 'Dán đường dẫn ảnh logo hoặc bấm Chọn / Tải logo' : 'Paste logo URL or click Pick / Upload logo'}
                      value={settings.logo_url ?? ''}
                      onChange={e => setSettings(prev => ({ ...prev, logo_url: e.target.value }))}
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setShowLogoPicker(true)}
                        className="rounded-full border border-teal bg-teal/5 px-4 py-1.5 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white"
                      >
                        {vi ? 'Chọn / Tải logo mới' : 'Pick / Upload logo'}
                      </button>
                      {(settings.logo_url || (logoUrl && logoUrl !== DEFAULT_LOGO_URL)) && (
                        <button
                          type="button"
                          onClick={async () => {
                            const next = { ...settings, logo_url: '' }
                            setSettings(next)
                            if (hasPermission(user.role, 'settings:write')) {
                              const res = await saveAdminSettings(next)
                              if (res.ok) {
                                flash(vi ? 'Đã khôi phục logo mặc định trong suốt.' : 'Reset to default transparent logo.')
                                onDataChanged()
                              } else {
                                flash(vi ? `Lỗi lưu cài đặt: ${res.error}` : `Save failed: ${res.error}`, true)
                              }
                            }
                          }}
                          className="rounded-full border border-sand bg-white px-4 py-1.5 text-xs font-semibold text-ink/80 hover:border-teal"
                        >
                          {vi ? 'Khôi phục logo mặc định' : 'Reset default logo'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Homepage Hero Banners Editor */}
              <HeroBannersEditor
                value={settings.hero_slides_json}
                vi={vi}
                canEdit={hasPermission(user.role, 'settings:write') || hasPermission(user.role, 'cms:write')}
                fieldCls={fieldCls}
                onChange={nextJson => setSettings(prev => ({ ...prev, hero_slides_json: nextJson }))}
                onSave={async nextJson => {
                  const res = await saveAdminSettings({ hero_slides_json: nextJson })
                  if (res.ok) {
                    flash(
                      nextJson
                        ? vi
                          ? 'Đã lưu banner trang chủ thành công.'
                          : 'Homepage banners saved.'
                        : vi
                          ? 'Đã khôi phục 5 banner mặc định.'
                          : 'Reset to default hero banners.'
                    )
                    onDataChanged()
                  } else {
                    flash(
                      vi ? `Lỗi lưu banner: ${res.error}` : `Banner save failed: ${res.error}`,
                      true
                    )
                  }
                }}
              />

              {/* Top Ticker / Promo Bar Editor */}
              <div className="rounded-xl border border-sand bg-ivory/70 p-4 sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-ink">
                      {vi ? 'Thanh chạy thông báo đầu trang (Top ticker)' : 'Top scrolling ticker bar'}
                    </p>
                    <p className="mt-0.5 text-xs text-ink/70">
                      {vi
                        ? 'Dòng chữ chạy trên cùng của trang chủ. Phân tách mỗi ý bằng dấu " - " (hoặc "|" / "·").'
                        : 'Scrolling bar at the very top of the site. Separate each item with " - " (or "|" / "·").'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const defaults = getDefaultSettings()
                      setSettings(prev => ({
                        ...prev,
                        promo_bar_enabled: 'true',
                        promo_bar_vi: defaults.promo_bar_vi,
                        promo_bar_en: defaults.promo_bar_en,
                      }))
                    }}
                    className="rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-ink/80 hover:border-teal"
                  >
                    {vi ? 'Khôi phục mặc định' : 'Reset default text'}
                  </button>
                </div>

                <label className="mt-3 flex items-center gap-2.5 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    checked={settings.promo_bar_enabled !== 'false'}
                    onChange={e =>
                      setSettings(prev => ({
                        ...prev,
                        promo_bar_enabled: e.target.checked ? 'true' : 'false',
                      }))
                    }
                  />
                  <span>{vi ? 'Hiển thị thanh chạy thông báo ở đầu trang' : 'Show scrolling ticker at the top of the website'}</span>
                </label>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-ink">
                    {vi ? 'Nội dung Tiếng Việt' : 'Vietnamese ticker text'}
                    <textarea
                      rows={3}
                      className={`${fieldCls} font-normal`}
                      value={settings.promo_bar_vi ?? ''}
                      onChange={e => setSettings(prev => ({ ...prev, promo_bar_vi: e.target.value }))}
                      placeholder="Xe riêng 4-16 chỗ - Giá minh bạch - Phản hồi nhanh qua WhatsApp"
                    />
                  </label>
                  <label className="text-xs font-semibold text-ink">
                    {vi ? 'Nội dung Tiếng Anh' : 'English ticker text'}
                    <textarea
                      rows={3}
                      className={`${fieldCls} font-normal`}
                      value={settings.promo_bar_en ?? ''}
                      onChange={e => setSettings(prev => ({ ...prev, promo_bar_en: e.target.value }))}
                      placeholder="Private cars (4-16 seats) - Transparent pricing - Fast WhatsApp replies"
                    />
                  </label>
                </div>

                {(() => {
                  const previewRaw = (vi ? settings.promo_bar_vi : settings.promo_bar_en) || ''
                  const parts = previewRaw
                    .split(/[·•|]|\s+-\s+/)
                    .map(s => s.trim())
                    .filter(Boolean)
                  if (parts.length === 0) return null
                  return (
                    <div className="mt-3 overflow-hidden rounded-lg bg-teal-dark px-3 py-2 text-xs text-ivory">
                      <span className="mr-2 font-semibold text-amber">{vi ? 'Xem trước:' : 'Preview:'}</span>
                      {parts.join('  |  ')}
                    </div>
                  )
                })()}
              </div>
              {(
                [
                  ['site_name', vi ? 'Tên doanh nghiệp' : 'Business name'],
                  ['usd_to_vnd', vi ? 'Tỷ giá USD/VND dự phòng (tự cập nhật theo thị trường)' : 'Fallback USD/VND rate (auto-synced with live market)'],
                  ['whatsapp_number', vi ? 'Số WhatsApp (chỉ nhập số)' : 'WhatsApp number (digits only)'],
                  ['whatsapp_display', vi ? 'Số WhatsApp hiển thị' : 'WhatsApp display number'],
                  ['contact_email', vi ? 'Email liên hệ' : 'Contact email'],
                  ['subscribers_label', vi ? 'Nhãn số người đăng ký bản tin' : 'Subscribers count label'],
                  ['social_facebook', 'Facebook URL'],
                  ['social_instagram', 'Instagram URL'],
                  ['social_tiktok', 'TikTok URL'],
                  ['ga4_id', 'GA4 Measurement ID'],
                  ['meta_pixel_id', 'Meta Pixel ID'],
                  ['gtm_id', 'Google Tag Manager ID (GTM)'],
                  ['gsc_verification', 'Google Search Console Meta'],
                  ['visit_count_offset', vi ? 'Số lượt truy cập nền ban đầu (cộng dồn từ site cũ)' : 'Baseline visit count offset (historical carryover)'],
                ] as [string, string][]
              ).map(([key, label]) => {
                const isPhoneField = key === 'whatsapp_number' || key === 'whatsapp_display'
                const showWarn = isPhoneField && hasImmediatePhoneError(settings[key] ?? '')
                return (
                  <label key={key} className="text-sm font-semibold text-ink">
                    {label}
                    <input
                      type={key === 'visit_count_offset' ? 'number' : isPhoneField ? 'tel' : 'text'}
                      inputMode={isPhoneField ? 'tel' : undefined}
                      min={key === 'visit_count_offset' ? 0 : undefined}
                      aria-invalid={showWarn || undefined}
                      className={`${fieldCls}${showWarn ? ' !border-red-500 focus:!border-red-500 focus:!ring-red-200' : ''}`}
                      value={settings[key] ?? ''}
                      onChange={e => setSettings(prev => ({ ...prev, [key]: e.target.value }))}
                    />
                    {showWarn && (
                      <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
                        {getPhoneValidationMessage(lang, false)}
                      </span>
                    )}
                  </label>
                )
              })}
              <label className="flex items-center gap-2.5 rounded-xl border border-sand bg-ivory/60 px-4 py-3 text-sm font-semibold text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={settings.public_stats_enabled !== 'false'}
                  onChange={e =>
                    setSettings(prev => ({
                      ...prev,
                      public_stats_enabled: e.target.checked ? 'true' : 'false',
                    }))
                  }
                />
                <span>
                  {vi
                    ? 'Hiển thị thống kê lượt truy cập (Trực tuyến / Hôm nay / Tháng / Tổng) ở chân trang chủ'
                    : 'Show public visit statistics counter (Online / Today / Month / Total) on the homepage footer'}
                </span>
              </label>
              <div className="flex flex-wrap gap-3 pt-2 sm:col-span-2">
                {hasPermission(user.role, 'settings:write') ? (
                  <button type="submit" className={btnPrimary}>
                    {vi ? 'Lưu cài đặt' : 'Save settings'}
                  </button>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-sand bg-ivory px-4 py-2 text-xs font-semibold text-ink/70">
                    {vi ? 'Chế độ chỉ xem (không có quyền sửa cài đặt)' : 'Read-only access'}
                  </span>
                )}
                {hasPermission(user.role, 'settings:write') && (
                  <button type="button" onClick={exportLegacyLocalJson} className={btnSecondary}>
                    {vi ? 'Xuất tệp JSON sao lưu' : 'Export legacy backup JSON'}
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* STAFF & RBAC */}
        {tab === 'staff' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                  {vi ? 'Nhân sự & Phân quyền' : 'Staff & Permissions'}
                </h1>
                <p className="mt-1 text-sm font-medium text-ink/80">
                  {user.role === 'super_admin'
                    ? vi
                      ? 'Tài khoản quản trị cao nhất luôn được bảo vệ khỏi việc khóa, xóa hoặc hạ quyền từ bên ngoài.'
                      : 'Super Admin accounts are protected against external lock, deletion, or demotion.'
                    : vi
                      ? 'Tài khoản của bạn chỉ có thể tạo và quản lý các tài khoản có quyền bằng hoặc thấp hơn vai trò hiện tại.'
                      : 'Your role can only create and manage accounts with equal or lower privileges.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSelf({ name: user.name, email: user.email, newPassword: '' })}
                className={btnSecondary}
              >
                {vi ? 'Sửa thông tin tài khoản của tôi' : 'Edit my account'}
              </button>
            </div>

            {/* Autofill-proof staff creation form (users:write: super_admin & manager for <= own role) */}
            {hasPermission(user.role, 'users:write') && (
            <form
              autoComplete="off"
              onSubmit={async e => {
                e.preventDefault()
                const res = await createAdminUser(newStaff)
                if (!res.ok) return flash(vi ? `Lỗi tạo nhân viên: ${res.error}` : `Create failed: ${res.error}`, true)
                setNewStaff({ name: '', email: '', role: 'staff', password: '' })
                flash(vi ? 'Đã tạo tài khoản nhân viên mới.' : 'Staff account created.')
                loadTabData('staff')
              }}
              className="grid gap-3 rounded-2xl border border-sand bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
            >
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Họ tên *' : 'Full name *'}
                <input
                  required
                  name="staff_display_name"
                  autoComplete="off"
                  placeholder={vi ? 'Nhập họ tên' : 'Enter full name'}
                  className={fieldCls}
                  value={newStaff.name}
                  onChange={e => setNewStaff({ ...newStaff, name: e.target.value })}
                />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Email đăng nhập *' : 'Login email *'}
                <input
                  type="email"
                  required
                  name="staff_account_email"
                  autoComplete="off"
                  placeholder="nhanvien@domain.com"
                  className={fieldCls}
                  value={newStaff.email}
                  onChange={e => setNewStaff({ ...newStaff, email: e.target.value })}
                />
              </label>
              <div>
                <PasswordField
                  label={vi ? 'Mật khẩu (>=8 ký tự) *' : 'Password (min 8 chars) *'}
                  name="staff_new_secret"
                  autoComplete="new-password"
                  minLength={8}
                  value={newStaff.password}
                  onChange={val => setNewStaff({ ...newStaff, password: val })}
                  placeholder={vi ? 'Nhập mật khẩu mới' : 'Create password'}
                />
              </div>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Vai trò' : 'Role'}
                <SelectField
                  className={fieldCls}
                  value={newStaff.role}
                  onChange={e => setNewStaff({ ...newStaff, role: e.target.value as AdminUser['role'] })}
                >
                  {assignableRoles(user.role).map(r => (
                    <option key={r} value={r}>
                      {roleLabel(r, lang)}
                    </option>
                  ))}
                </SelectField>
              </label>
              <button type="submit" className={`${btnPrimary} min-h-[2.6rem]`}>
                {vi ? 'Thêm nhân sự' : 'Add staff'}
              </button>
            </form>
            )}

            <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead className="border-b border-sand bg-ivory/90 text-ink/80">
                  <tr>
                    <th className="whitespace-nowrap px-5 py-3.5 font-semibold">{vi ? 'Nhân viên' : 'Staff member'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Vai trò' : 'Role'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Trạng thái' : 'Status'}</th>
                    <th className="whitespace-nowrap px-5 py-3.5 text-center font-semibold">{vi ? 'Thao tác' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {pgStaff.pageItems.map(u => {
                    const isSuper = u.role === 'super_admin'
                    const isSelf = u.id === user.id
                    const canManageTarget = canManageRole(user.role, u.role)
                    return (
                      <tr key={u.id} className="hover:bg-ivory/40">
                        <td className="px-5 py-3.5">
                          <div className="whitespace-nowrap font-semibold text-ink">
                            {u.name}{' '}
                            {isSelf && (
                              <span className="ml-1 whitespace-nowrap rounded-full bg-teal/15 px-2 py-0.5 text-[11px] font-bold text-teal-dark">
                                {vi ? 'Bạn' : 'You'}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-ink/65">{u.email}</div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${roleBadgeClass(u.role)}`}>
                            {roleLabel(u.role, lang)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${u.active ? 'bg-teal/15 text-teal-dark' : 'bg-red-50 text-red-700'}`}>
                            {u.active ? (vi ? 'Đang hoạt động' : 'Active') : (vi ? 'Đã khóa' : 'Locked')}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-center space-x-2">
                          {isSuper || !canManageTarget ? (
                            isSelf ? (
                              <button
                                type="button"
                                onClick={() => setEditingSelf({ name: u.name, email: u.email, newPassword: '' })}
                                className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
                              >
                                {vi ? 'Sửa thông tin' : 'Edit profile'}
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber/60 bg-amber/20 px-3 py-1 text-xs font-bold text-ink">
                                {vi ? 'Được bảo vệ' : 'Protected'}
                              </span>
                            )
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingStaff({
                                    id: u.id,
                                    name: u.name,
                                    email: u.email,
                                    role: u.role,
                                    newPassword: '',
                                  })
                                }
                                className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
                              >
                                {vi ? 'Sửa / Mật khẩu' : 'Edit / Password'}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await updateAdminUser(u.id, { active: u.active ? 0 : 1 })
                                  if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`, true)
                                  loadTabData('staff')
                                }}
                                className="rounded-full border border-sand px-3 py-1 text-xs font-bold text-ink/80 hover:border-teal"
                              >
                                {u.active ? (vi ? 'Khóa' : 'Lock') : (vi ? 'Mở khóa' : 'Unlock')}
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await revokeAdminUserSessions(u.id)
                                  if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`, true)
                                  flash(vi ? 'Đã thu hồi tất cả phiên đăng nhập.' : 'All sessions revoked.')
                                }}
                                className="rounded-full border border-sand px-3 py-1 text-xs font-semibold text-ink/75 hover:border-teal"
                              >
                                {vi ? 'Đăng xuất từ xa' : 'Revoke'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingDelete({
                                    title: vi ? 'Xác nhận xóa tài khoản' : 'Confirm delete account',
                                    message: vi ? `Xóa tài khoản ${u.email}? Thao tác không thể hoàn tác.` : `Delete account ${u.email}?`,
                                    onConfirm: async () => {
                                      const res = await deleteAdminUser(u.id)
                                      if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`, true)
                                      loadTabData('staff')
                                    },
                                  })
                                }
                                className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                              >
                                {vi ? 'Xóa' : 'Delete'}
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={pgStaff.page} totalPages={pgStaff.totalPages} total={pgStaff.total} pageSize={pgStaff.pageSize} onChange={pgStaff.setPage} />
          </div>
        )}

        {/* AUDIT LOGS */}
        {tab === 'audit' && (
          <div className="space-y-5">
            <div>
              <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
                {vi ? `Nhật ký hệ thống (${auditLogs.length})` : `Audit Logs (${auditLogs.length})`}
              </h1>
              <p className="mt-1 text-sm font-medium text-ink/80">
                {vi
                  ? 'Ghi nhận lịch sử đăng nhập, thay đổi quyền hạn và thao tác dữ liệu quan trọng.'
                  : 'Track logins, role changes, and critical data operations.'}
              </p>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-sand bg-ivory/90 text-ink/80">
                  <tr>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Thời gian' : 'Timestamp'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Người thực hiện' : 'Actor'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Hành động' : 'Action'}</th>
                    <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Đối tượng' : 'Target'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand">
                  {pgAudit.pageItems.map(log => (
                    <tr key={log.id} className="hover:bg-ivory/40">
                      <td className="whitespace-nowrap px-4 py-3 text-ink/70">{log.createdAt}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{log.userEmail || '-'}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-bold text-teal-dark">{auditActionLabel(log.action, lang)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{log.entityType} {log.entityId || ''}</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-ink/65">
                        {vi ? 'Chưa có nhật ký nào.' : 'No logs yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={pgAudit.page} totalPages={pgAudit.totalPages} total={pgAudit.total} pageSize={pgAudit.pageSize} onChange={pgAudit.setPage} />
          </div>
        )}
        </main>

        <footer className="mt-auto border-t border-sand bg-white/80 px-4 py-4 text-center text-xs text-ink/70 sm:px-6 lg:px-8">
          <p className="font-semibold text-teal-dark">
            Copyright © 2026 by DAD Explore Travel &amp; Tours
          </p>
          <p className="mt-1 text-ink/65">
            {vi ? 'Hệ thống Quản trị Nội dung & Điều hành Tour' : 'CMS & Operations Portal'}
          </p>
        </footer>
        </div>
      </div>

      {/* Edit Self Profile Modal */}
      {editingSelf && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => setEditingSelf(null)}
        >
          <form
            autoComplete="off"
            onClick={e => e.stopPropagation()}
            onSubmit={async e => {
              e.preventDefault()
              const payload: { name?: string; email?: string; newPassword?: string } = {
                name: editingSelf.name.trim(),
                email: editingSelf.email.trim(),
              }
              if (editingSelf.newPassword.trim()) {
                payload.newPassword = editingSelf.newPassword.trim()
              }
              const res = await updateAdminSelfProfile(payload)
              if (!res.ok || !res.data?.user) {
                return flash(vi ? `Lỗi cập nhật: ${res.error}` : `Update failed: ${res.error}`, true)
              }
              setUser(res.data.user)
              setEditingSelf(null)
              flash(vi ? 'Đã cập nhật thông tin tài khoản của bạn.' : 'Your account has been updated.')
              if (tab === 'staff') loadTabData('staff')
            }}
            className="w-full max-w-md space-y-4 rounded-2xl border border-sand bg-white p-6 shadow-2xl"
          >
            <h3 className="font-serif text-xl font-bold text-teal-dark">
              {vi ? 'Thông tin tài khoản của tôi' : 'My Account Profile'}
            </h3>
            <div className="rounded-xl border border-sand bg-ivory/75 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink/70">{vi ? 'Vai trò hiện tại:' : 'Current role:'}</span>
                <span className={`inline-block rounded-full px-2.5 py-0.5 font-bold ${roleBadgeClass(user.role)}`}>
                  {roleLabel(user.role, lang)}
                </span>
              </div>
            </div>
            <label className="block text-sm font-semibold text-ink">
              {vi ? 'Họ tên *' : 'Full name *'}
              <input
                required
                className={fieldCls}
                value={editingSelf.name}
                onChange={e => setEditingSelf({ ...editingSelf, name: e.target.value })}
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              {vi ? 'Email đăng nhập *' : 'Login email *'}
              <input
                type="email"
                required
                className={fieldCls}
                value={editingSelf.email}
                onChange={e => setEditingSelf({ ...editingSelf, email: e.target.value })}
              />
            </label>
            <PasswordField
              label={vi ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'New password (optional)'}
              name="self_new_secret"
              autoComplete="new-password"
              required={false}
              minLength={editingSelf.newPassword ? 8 : undefined}
              value={editingSelf.newPassword}
              onChange={val => setEditingSelf({ ...editingSelf, newPassword: val })}
              placeholder={vi ? 'Tối thiểu 8 ký tự' : 'Minimum 8 characters'}
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setEditingSelf(null)} className={btnSecondary}>
                {vi ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className={btnPrimary}>
                {vi ? 'Lưu thay đổi' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Staff / Reset Password Modal */}
      {editingStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => setEditingStaff(null)}
        >
          <form
            autoComplete="off"
            onClick={e => e.stopPropagation()}
            onSubmit={async e => {
              e.preventDefault()
              const payload: { name?: string; email?: string; role?: AdminUser['role']; newPassword?: string } = {
                name: editingStaff.name.trim(),
                email: editingStaff.email.trim(),
                role: editingStaff.role,
              }
              if (editingStaff.newPassword.trim()) {
                payload.newPassword = editingStaff.newPassword.trim()
              }
              const res = await updateAdminUser(editingStaff.id, payload)
              if (!res.ok) return flash(vi ? `Lỗi cập nhật: ${res.error}` : `Update failed: ${res.error}`, true)
              setEditingStaff(null)
              flash(vi ? 'Đã cập nhật tài khoản nhân viên.' : 'Staff account updated.')
              loadTabData('staff')
            }}
            className="w-full max-w-md space-y-4 rounded-2xl border border-sand bg-white p-6 shadow-2xl"
          >
            <h3 className="font-serif text-xl font-bold text-teal-dark">
              {vi ? 'Sửa tài khoản & Đổi mật khẩu' : 'Edit Staff & Reset Password'}
            </h3>
            <label className="block text-sm font-semibold text-ink">
              {vi ? 'Họ tên *' : 'Full name *'}
              <input
                required
                className={fieldCls}
                value={editingStaff.name}
                onChange={e => setEditingStaff({ ...editingStaff, name: e.target.value })}
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              {vi ? 'Email đăng nhập *' : 'Login email *'}
              <input
                type="email"
                required
                className={fieldCls}
                value={editingStaff.email}
                onChange={e => setEditingStaff({ ...editingStaff, email: e.target.value })}
              />
            </label>
            <label className="block text-sm font-semibold text-ink">
              {vi ? 'Vai trò' : 'Role'}
              <SelectField
                className={fieldCls}
                value={editingStaff.role}
                onChange={e => setEditingStaff({ ...editingStaff, role: e.target.value as AdminUser['role'] })}
              >
                {assignableRoles(user.role).map(r => (
                  <option key={r} value={r}>
                    {roleLabel(r, lang)}
                  </option>
                ))}
              </SelectField>
            </label>
            <PasswordField
              label={vi ? 'Đặt mật khẩu mới (tùy chọn)' : 'Reset password (optional)'}
              name="edit_staff_secret"
              autoComplete="new-password"
              required={false}
              minLength={editingStaff.newPassword ? 8 : undefined}
              value={editingStaff.newPassword}
              onChange={val => setEditingStaff({ ...editingStaff, newPassword: val })}
              placeholder={vi ? 'Tối thiểu 8 ký tự' : 'Minimum 8 characters'}
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <button type="button" onClick={() => setEditingStaff(null)} className={btnSecondary}>
                {vi ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className={btnPrimary}>
                {vi ? 'Lưu thay đổi' : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Booking & Customer Modals */}
      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          staffEmails={staff.map(s => s.email)}
          whatsappNumber={settings.whatsapp_number}
          onClose={() => setSelectedBooking(null)}
          onUpdate={async (id, patch) => {
            const res = await updateAdminBooking(id, patch)
            if (!res.ok) {
              const friendlyError = formatApiError(res.error || '', lang)
              return flash(vi ? `Lỗi cập nhật đơn: ${friendlyError}` : `Update failed: ${friendlyError}`, true)
            }
            flash(vi ? 'Đã cập nhật đơn đặt chỗ.' : 'Booking updated.')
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
            if (!res.ok) return flash(vi ? `Lỗi lưu báo giá: ${res.error}` : `Quote failed: ${res.error}`, true)
            flash(vi ? 'Đã lưu phiên bản báo giá mới.' : 'Quotation saved.')
            loadBookings()
          }}
          onDelete={async id => {
            const res = await deleteAdminBooking(id)
            if (!res.ok) return flash(vi ? `Lỗi lưu trữ đơn: ${res.error}` : `Archive failed: ${res.error}`, true)
            flash(vi ? 'Đã lưu trữ đơn đặt chỗ.' : 'Booking archived.')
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
      {showLogoPicker && (
        <MediaPickerModal
          enableBgRemove
          onSelect={url => setSettings(prev => ({ ...prev, logo_url: url }))}
          onClose={() => setShowLogoPicker(false)}
        />
      )}

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title || (vi ? 'Xác nhận xóa' : 'Confirm delete')}
        message={pendingDelete?.message || ''}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          const action = pendingDelete?.onConfirm
          setPendingDelete(null)
          if (action) await action()
        }}
      />
    </div>
  )
}
