import { SITE } from '../config'
import type { DestinationRegion } from '../data/destinations'
import type { FaqItem } from '../data/faqs'
import type { Review } from '../data/reviews'
import type { Tour } from '../data/tours'
import type { Vehicle } from '../data/vehicles'
import { enhanceImageForUpload } from './imageEnhance'
import type { ServicePrice } from './pricing'
import type {
  AdminUser,
  AuditLogRecord,
  BlogPost,
  BookingPayload,
  BookingRecord,
  BookingStatus,
  CustomerInteraction,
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
  PublicLookupResult,
  PublicSiteStats,
  QuotationLineItem,
  QuotationRecord,
  ReportsData,
  SiteAnalyticsData,
} from './types'

export interface ApiResult<T> {
  ok: boolean
  status: number
  data?: T
  error?: string
  backendUnavailable?: boolean
}

export function localizeAuthError(
  error: string | undefined,
  lang: 'vi' | 'en',
  status?: number
): string {
  const raw = (error || '').trim()
  const lower = raw.toLowerCase()
  const vi = lang === 'vi'

  if (!raw && !status) return ''

  if (lower === 'session_expired' || lower.includes('session expired') || lower === 'unauthorized') {
    return vi
      ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
      : 'Your session has expired. Please sign in again.'
  }

  if (lower === 'api_offline' || lower.includes('not reachable in this static preview')) {
    return vi
      ? 'Máy chủ chưa kết nối trong môi trường xem trước này. Không thể bỏ qua bước đăng nhập.'
      : 'API server is not connected in this preview environment.'
  }

  if (status === 429 || lower.includes('too many login') || lower.includes('too many attempts')) {
    return vi
      ? 'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng đợi 10 phút rồi thử lại.'
      : 'Too many login attempts. Please wait 10 minutes and try again.'
  }

  if (status === 400 || lower.includes('email and password required')) {
    return vi
      ? 'Vui lòng nhập đầy đủ email và mật khẩu.'
      : 'Please enter both email and password.'
  }

  if (lower.includes('disabled') || lower.includes('inactive')) {
    return vi
      ? 'Tài khoản đã bị vô hiệu hóa. Vui lòng liên hệ Quản trị viên.'
      : 'This account has been disabled. Please contact an administrator.'
  }

  if (status === 401 || lower.includes('invalid credentials') || lower.includes('invalid email')) {
    return vi ? 'Sai email hoặc mật khẩu.' : 'Invalid email or password.'
  }

  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return vi
      ? 'Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.'
      : 'Unable to reach the server. Please check your connection and try again.'
  }

  if ((status && status >= 500) || lower.includes('internal server error') || lower.includes('request failed (5')) {
    return vi
      ? 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau ít phút.'
      : 'Server error occurred. Please try again in a few minutes.'
  }

  if (lower.includes('request failed')) {
    return vi
      ? 'Đăng nhập thất bại. Vui lòng thử lại.'
      : 'Sign in failed. Please try again.'
  }

  return vi
    ? raw && /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(raw)
      ? raw
      : 'Sai email hoặc mật khẩu.'
    : raw || 'Invalid email or password.'
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData
    const res = await fetch(`${SITE.apiBase}${path}`, {
      credentials: 'include',
      ...init,
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...(init?.headers ?? {}),
      },
    })

    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: res.status,
        backendUnavailable: true,
        error: 'Cloudflare Worker API is not reachable in this static preview environment.',
      }
    }

    const json = (await res.json()) as T & { error?: string }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json.error || `Request failed (${res.status})`,
      }
    }
    return { ok: true, status: res.status, data: json }
  } catch {
    return {
      ok: false,
      status: 0,
      backendUnavailable: true,
      error: 'Network error or Worker API offline.',
    }
  }
}

// --- PUBLIC ---
export function createBooking(payload: BookingPayload) {
  return request<{ bookingCode: string; id: string; status: BookingStatus; deduplicated?: boolean }>('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function lookupBooking(bookingCode: string, contact: string) {
  return request<PublicLookupResult>('/bookings/lookup', {
    method: 'POST',
    body: JSON.stringify({ bookingCode, contact }),
  })
}

export function submitCustomerBookingAction(payload: {
  bookingCode: string
  contact: string
  action: 'accept_quote' | 'reject_quote' | 'request_change' | 'request_cancel'
  message?: string
}) {
  return request<{ ok: boolean; status: BookingStatus; note: string }>('/bookings/lookup/action', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function subscribeNewsletter(email: string, lang: 'en' | 'vi', source = 'footer') {
  return request<{ subscribed: boolean }>('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email, lang, source }),
  })
}

export function getPublicPricingOverrides() {
  return request<{ overrides: Record<string, ServicePrice> }>('/public/pricing', { method: 'GET' })
}

export function fetchPublicStats() {
  return request<PublicSiteStats>('/public/stats', { method: 'GET' })
}

export function getPublicContent() {
  return request<{
    settings: Record<string, string>
    pricingOverrides?: Record<string, ServicePrice>
    initialized?: {
      tours: boolean
      vehicles: boolean
      destinations: boolean
      faqs: boolean
      reviews: boolean
    }
    tours?: Tour[]
    vehicles?: Vehicle[]
    destinations?: (DestinationRegion & { published?: boolean })[]
    blogs?: BlogPost[]
    pressMedia?: PressMediaItem[]
    faqs: FaqItem[]
    reviews: (Review & { isSample?: boolean })[]
  }>('/public/bootstrap', { method: 'GET' })
}

// --- AUTH ---
export function adminLogin(email: string, password: string, rememberMe = false) {
  return request<{ user: AdminUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, rememberMe }),
  })
}

export function adminLogout() {
  return request<{ ok: boolean }>('/auth/logout', { method: 'POST' })
}

export function adminMe() {
  return request<{ user: AdminUser }>('/auth/me', { method: 'GET' })
}

// --- DASHBOARD & REPORTS ---
export function fetchDashboard() {
  return request<DashboardMetrics>('/admin/dashboard', { method: 'GET' })
}

export function fetchReports() {
  return request<ReportsData>('/admin/reports', { method: 'GET' })
}

export function fetchAdminAnalytics(range: '7d' | '30d' | '90d' | 'all' = '30d') {
  return request<SiteAnalyticsData>(`/admin/analytics?range=${encodeURIComponent(range)}`, { method: 'GET' })
}

// --- BOOKINGS ---
export interface BookingQueryParams {
  status?: string
  serviceType?: string
  assignedTo?: string
  dateFrom?: string
  dateTo?: string
  q?: string
  page?: number
  pageSize?: number
  includeArchived?: boolean
}

export function fetchAdminBookings(statusOrParams?: string | BookingQueryParams) {
  const qs = new URLSearchParams()
  if (typeof statusOrParams === 'string') {
    if (statusOrParams && statusOrParams !== 'all') qs.set('status', statusOrParams)
  } else if (statusOrParams) {
    if (statusOrParams.status && statusOrParams.status !== 'all') qs.set('status', statusOrParams.status)
    if (statusOrParams.serviceType && statusOrParams.serviceType !== 'all') qs.set('serviceType', statusOrParams.serviceType)
    if (statusOrParams.assignedTo) qs.set('assignedTo', statusOrParams.assignedTo)
    if (statusOrParams.dateFrom) qs.set('dateFrom', statusOrParams.dateFrom)
    if (statusOrParams.dateTo) qs.set('dateTo', statusOrParams.dateTo)
    if (statusOrParams.q) qs.set('q', statusOrParams.q)
    if (statusOrParams.page) qs.set('page', String(statusOrParams.page))
    if (statusOrParams.pageSize) qs.set('pageSize', String(statusOrParams.pageSize))
    if (statusOrParams.includeArchived) qs.set('includeArchived', '1')
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : ''
  return request<{ bookings: BookingRecord[]; total?: number; page?: number; pageSize?: number }>(`/admin/bookings${suffix}`, { method: 'GET' })
}

export function createAdminBooking(payload: BookingPayload & { status?: BookingStatus; quotedTotalUsd?: number | null; assignedTo?: string }) {
  return request<{ ok: boolean; booking: BookingRecord }>('/admin/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminBooking(
  id: string,
  patch: Partial<BookingRecord> & { statusNote?: string }
) {
  return request<{ ok: boolean; status: BookingStatus; booking?: BookingRecord }>(`/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function deleteAdminBooking(id: string, permanent = false) {
  return request<{ ok: boolean; archived?: boolean; deleted?: boolean }>(
    `/admin/bookings/${encodeURIComponent(id)}${permanent ? '?permanent=1' : ''}`,
    { method: 'DELETE' }
  )
}

export function bookingsExportCsvUrl() {
  return `${SITE.apiBase}/admin/bookings/export.csv`
}

// --- QUOTATIONS ---
export function fetchBookingQuotations(bookingId: string) {
  return request<{ quotations: QuotationRecord[] }>(`/admin/bookings/${encodeURIComponent(bookingId)}/quotations`, { method: 'GET' })
}

export function createBookingQuotation(
  bookingId: string,
  payload: { items: QuotationLineItem[]; discountUsd?: number; validUntil?: string; notes?: string; status?: string }
) {
  return request<{ ok: boolean; quotation: QuotationRecord; bookingStatus: BookingStatus }>(
    `/admin/bookings/${encodeURIComponent(bookingId)}/quotations`,
    { method: 'POST', body: JSON.stringify(payload) }
  )
}

export function updateQuotationStatus(id: string, status: string, notes?: string) {
  return request<{ ok: boolean; status: string }>(`/admin/quotations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, notes }),
  })
}

// --- CRM CUSTOMERS ---
export function fetchAdminCustomers() {
  return request<{ customers: CustomerRecord[] }>('/admin/customers', { method: 'GET' })
}

export function fetchCustomerDetail(id: string) {
  return request<{
    customer: CustomerRecord
    bookings: { id: string; bookingCode: string; tourName: string; travelDate?: string; status: BookingStatus; quotedTotalUsd?: number; estimatedTotalUsd?: number; createdAt: string }[]
    interactions: CustomerInteraction[]
  }>(`/admin/customers/${encodeURIComponent(id)}`, { method: 'GET' })
}

export function saveAdminCustomer(payload: Partial<CustomerRecord> & { name: string; phone: string }) {
  return request<{ ok: boolean; id: string }>('/admin/customers', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminCustomer(id: string, patch: { segment?: string; notes?: string; name?: string; country?: string }) {
  return request<{ ok: boolean }>(`/admin/customers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function deleteAdminCustomer(id: string) {
  return request<{ ok: boolean }>(`/admin/customers/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function addCustomerInteraction(id: string, channel: CustomerInteraction['channel'], summary: string) {
  return request<{ ok: boolean; id: string }>(`/admin/customers/${encodeURIComponent(id)}/interactions`, {
    method: 'POST',
    body: JSON.stringify({ channel, summary }),
  })
}

export function mergeCustomers(primaryId: string, duplicateId: string) {
  return request<{ ok: boolean }>('/admin/customers/merge', {
    method: 'POST',
    body: JSON.stringify({ primaryId, duplicateId }),
  })
}

export function customersExportCsvUrl() {
  return `${SITE.apiBase}/admin/customers/export.csv`
}

// --- PRICING & SETTINGS ---
export function fetchAdminPricing() {
  return request<{ items: { entityType: 'tour' | 'vehicle'; entityId: string; pricing: ServicePrice; updatedAt: string }[] }>(
    '/admin/pricing',
    { method: 'GET' }
  )
}

export function saveAdminPricing(entityType: 'tour' | 'vehicle', entityId: string, pricing: ServicePrice) {
  return request<{ ok: boolean }>('/admin/pricing', {
    method: 'PUT',
    body: JSON.stringify({ entityType, entityId, pricing }),
  })
}

export function fetchAdminSettings() {
  return request<{ settings: Record<string, string> }>('/admin/settings', { method: 'GET' })
}

export function saveAdminSettings(settings: Record<string, string>) {
  return request<{ ok: boolean }>('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify({ settings }),
  })
}

// --- CMS: TOURS, VEHICLES, DESTINATIONS, REVIEWS, FAQS, BLOGS, PRESS ---
export function fetchAdminTours() {
  return request<{ tours: Tour[] }>('/admin/tours', { method: 'GET' })
}
export function saveAdminTour(tour: Tour) {
  return request<{ ok: boolean; tour: Tour }>('/admin/tours', { method: 'POST', body: JSON.stringify(tour) })
}
export function deleteAdminTour(id: string, force = false) {
  return request<{ ok: boolean; archived?: boolean; deleted?: boolean }>(
    `/admin/tours/${encodeURIComponent(id)}${force ? '?force=1' : ''}`,
    { method: 'DELETE' }
  )
}

export function fetchAdminVehicles() {
  return request<{ vehicles: (Vehicle & { active?: boolean })[] }>('/admin/vehicles', { method: 'GET' })
}
export function saveAdminVehicle(vehicle: Vehicle & { active?: boolean }) {
  return request<{ ok: boolean; vehicle: Vehicle }>('/admin/vehicles', { method: 'POST', body: JSON.stringify(vehicle) })
}
export function deleteAdminVehicle(id: string) {
  return request<{ ok: boolean }>(`/admin/vehicles/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function fetchAdminDestinations() {
  return request<{ destinations: (DestinationRegion & { published?: boolean; sortOrder?: number })[] }>('/admin/destinations', { method: 'GET' })
}
export function saveAdminDestination(dest: Partial<DestinationRegion> & { nameEn: string; published?: boolean; sortOrder?: number }) {
  return request<{ ok: boolean; id: string; slug: string }>('/admin/destinations', { method: 'POST', body: JSON.stringify(dest) })
}
export function deleteAdminDestination(id: string) {
  return request<{ ok: boolean }>(`/admin/destinations/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function fetchAdminReviews() {
  return request<{ reviews: (Review & { published?: boolean })[] }>('/admin/reviews', { method: 'GET' })
}
export function saveAdminReview(review: Review & { published?: boolean }) {
  return request<{ ok: boolean; id: string }>('/admin/reviews', { method: 'POST', body: JSON.stringify(review) })
}
export function deleteAdminReview(id: string) {
  return request<{ ok: boolean }>(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function fetchAdminFaqs() {
  return request<{ faqs: (FaqItem & { published?: boolean; sortOrder?: number })[] }>('/admin/faqs', { method: 'GET' })
}
export function saveAdminFaq(faq: FaqItem & { published?: boolean; sortOrder?: number }) {
  return request<{ ok: boolean; id: string }>('/admin/faqs', { method: 'POST', body: JSON.stringify(faq) })
}
export function deleteAdminFaq(id: string) {
  return request<{ ok: boolean }>(`/admin/faqs/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function fetchAdminBlogs() {
  return request<{ blogs: BlogPost[] }>('/admin/blogs', { method: 'GET' })
}
export function saveAdminBlog(blog: Partial<BlogPost> & { titleEn: string }) {
  return request<{ ok: boolean; id: string; slug: string }>('/admin/blogs', { method: 'POST', body: JSON.stringify(blog) })
}
export function deleteAdminBlog(id: string) {
  return request<{ ok: boolean }>(`/admin/blogs/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function fetchAdminPressMedia() {
  return request<{ items: PressMediaItem[] }>('/admin/press-media', { method: 'GET' })
}
export function saveAdminPressMedia(item: Partial<PressMediaItem> & { outlet: string }) {
  return request<{ ok: boolean; id: string }>('/admin/press-media', { method: 'POST', body: JSON.stringify(item) })
}
export function deleteAdminPressMedia(id: string) {
  return request<{ ok: boolean }>(`/admin/press-media/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// --- MEDIA LIBRARY ---
export function fetchAdminMedia() {
  return request<{ items: MediaAssetItem[] }>('/admin/media', { method: 'GET' })
}
export async function uploadAdminMedia(file: File, meta?: { altEn?: string; altVi?: string; category?: string }) {
  const { file: processedFile } = await enhanceImageForUpload(file)
  const form = new FormData()
  form.append('file', processedFile)
  if (meta?.altEn) form.append('altEn', meta.altEn)
  if (meta?.altVi) form.append('altVi', meta.altVi)
  if (meta?.category) form.append('category', meta.category)
  return request<{ id: string; url: string; key: string; contentType: string; sizeBytes: number }>('/admin/media', {
    method: 'POST',
    body: form,
  })
}
export function updateAdminMediaMeta(id: string, patch: { altEn?: string; altVi?: string; category?: string }) {
  return request<{ ok: boolean }>(`/admin/media/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}
export function deleteAdminMedia(id: string, force = false) {
  return request<{ ok: boolean; inUseCount?: number }>(
    `/admin/media/${encodeURIComponent(id)}${force ? '?force=1' : ''}`,
    { method: 'DELETE' }
  )
}

// --- NEWSLETTER ---
export function fetchAdminNewsletter() {
  return request<{ subscribers: NewsletterSubscriber[] }>('/admin/newsletter', { method: 'GET' })
}
export function addAdminSubscriber(email: string, lang: 'en' | 'vi', source = 'admin') {
  return request<{ ok: boolean }>('/admin/newsletter', { method: 'POST', body: JSON.stringify({ email, lang, source }) })
}
export function updateAdminSubscriber(id: string, status: 'active' | 'unsubscribed') {
  return request<{ ok: boolean }>(`/admin/newsletter/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) })
}
export function deleteAdminSubscriber(id: string) {
  return request<{ ok: boolean }>(`/admin/newsletter/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// --- STAFF / RBAC ---
export function fetchAdminUsers() {
  return request<{ users: AdminUser[] }>('/admin/users', { method: 'GET' })
}
export function createAdminUser(payload: { email: string; name: string; role: AdminUser['role']; password: string }) {
  return request<{ ok: boolean; user: AdminUser }>('/admin/users', { method: 'POST', body: JSON.stringify(payload) })
}
export function updateAdminUser(
  id: string,
  patch: { name?: string; email?: string; role?: AdminUser['role']; active?: number | boolean; newPassword?: string }
) {
  return request<{ ok: boolean; user?: AdminUser }>(`/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) })
}
export function updateAdminSelfProfile(patch: { name?: string; email?: string; newPassword?: string }) {
  return request<{ ok: boolean; user: AdminUser }>('/admin/me', { method: 'PATCH', body: JSON.stringify(patch) })
}
export function revokeAdminUserSessions(id: string) {
  return request<{ ok: boolean }>(`/admin/users/${encodeURIComponent(id)}/revoke-sessions`, { method: 'POST' })
}
export function deleteAdminUser(id: string) {
  return request<{ ok: boolean }>(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// --- OPERATIONS / DISPATCH ---
export function fetchAdminOperations() {
  return request<{
    drivers: DriverRecord[]
    guides: GuideRecord[]
    fleetUnits: FleetUnitRecord[]
    assignments: DispatchAssignmentRecord[]
  }>('/admin/operations', { method: 'GET' })
}
export function saveAdminDriver(payload: Partial<DriverRecord> & { name: string; phone: string }) {
  return request<{ ok: boolean; id: string }>('/admin/drivers', { method: 'POST', body: JSON.stringify(payload) })
}
export function deleteAdminDriver(id: string) {
  return request<{ ok: boolean }>(`/admin/drivers/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export function saveAdminGuide(payload: Partial<GuideRecord> & { name: string; phone: string }) {
  return request<{ ok: boolean; id: string }>('/admin/guides', { method: 'POST', body: JSON.stringify(payload) })
}
export function deleteAdminGuide(id: string) {
  return request<{ ok: boolean }>(`/admin/guides/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export function saveAdminFleetUnit(payload: Partial<FleetUnitRecord> & { plateNumber: string; model: string }) {
  return request<{ ok: boolean; id: string }>('/admin/fleet-units', { method: 'POST', body: JSON.stringify(payload) })
}
export function deleteAdminFleetUnit(id: string) {
  return request<{ ok: boolean }>(`/admin/fleet-units/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export function saveAdminDispatch(payload: Partial<DispatchAssignmentRecord> & { bookingId: string; serviceDate: string }) {
  return request<{ ok: boolean; id: string; warnings: string[] }>('/admin/dispatch', { method: 'POST', body: JSON.stringify(payload) })
}
export function deleteAdminDispatch(id: string) {
  return request<{ ok: boolean }>(`/admin/dispatch/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// --- FINANCE ---
export function fetchAdminFinance() {
  return request<{ summary: FinanceSummary; payments: PaymentRecord[]; expenses: ExpenseRecord[] }>('/admin/finance', { method: 'GET' })
}
export function createAdminPayment(payload: Omit<PaymentRecord, 'id' | 'createdAt' | 'recordedBy' | 'bookingCode' | 'customerName'>) {
  return request<{ ok: boolean; id: string }>('/admin/payments', { method: 'POST', body: JSON.stringify(payload) })
}
export function deleteAdminPayment(id: string) {
  return request<{ ok: boolean }>(`/admin/payments/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export function createAdminExpense(payload: Omit<ExpenseRecord, 'id' | 'createdAt' | 'recordedBy' | 'bookingCode'>) {
  return request<{ ok: boolean; id: string }>('/admin/expenses', { method: 'POST', body: JSON.stringify(payload) })
}
export function deleteAdminExpense(id: string) {
  return request<{ ok: boolean }>(`/admin/expenses/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// --- AUDIT LOGS ---
export function fetchAdminAuditLogs() {
  return request<{ logs: AuditLogRecord[] }>('/admin/audit-logs', { method: 'GET' })
}
