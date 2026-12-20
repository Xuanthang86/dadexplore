import { SITE } from '../config'
import type { ServicePrice } from './pricing'
import type {
  AdminUser,
  AuditLogRecord,
  BookingPayload,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DashboardMetrics,
} from './types'

export interface ApiResult<T> {
  ok: boolean
  status: number
  data?: T
  error?: string
  backendUnavailable?: boolean
}

async function request<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${SITE.apiBase}${path}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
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

export function createBooking(payload: BookingPayload) {
  return request<{ bookingCode: string; id: string; status: BookingStatus }>('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function subscribeNewsletter(email: string, lang: 'en' | 'vi') {
  return request<{ subscribed: boolean }>('/newsletter', {
    method: 'POST',
    body: JSON.stringify({ email, lang }),
  })
}

export function getPublicPricingOverrides() {
  return request<{ overrides: Record<string, ServicePrice> }>('/public/pricing', {
    method: 'GET',
  })
}

export function getPublicContent() {
  return request<{
    settings: Record<string, string>
    faqs: { id: string; qEn: string; qVi: string; aEn: string; aVi: string; topic: string }[]
    reviews: { id: string; name: string; country: string; category: string; text: string; textVi: string; isSample?: boolean }[]
  }>('/public/bootstrap', { method: 'GET' })
}

export function adminLogin(email: string, password: string) {
  return request<{ user: AdminUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function adminLogout() {
  return request<{ ok: boolean }>('/auth/logout', { method: 'POST' })
}

export function adminMe() {
  return request<{ user: AdminUser }>('/auth/me', { method: 'GET' })
}

export function fetchDashboard() {
  return request<DashboardMetrics>('/admin/dashboard', { method: 'GET' })
}

export function fetchAdminBookings(statusFilter?: string) {
  const qs = statusFilter && statusFilter !== 'all' ? `?status=${encodeURIComponent(statusFilter)}` : ''
  return request<{ bookings: BookingRecord[] }>(`/admin/bookings${qs}`, { method: 'GET' })
}

export function updateAdminBooking(
  id: string,
  patch: { status?: BookingStatus; assignedTo?: string; internalNotes?: string; quotedTotalUsd?: number | null }
) {
  return request<{ booking: BookingRecord }>(`/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function fetchAdminCustomers() {
  return request<{ customers: CustomerRecord[] }>('/admin/customers', { method: 'GET' })
}

export function updateAdminCustomer(id: string, patch: { segment?: string; notes?: string }) {
  return request<{ ok: boolean }>(`/admin/customers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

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

export function fetchAdminAuditLogs() {
  return request<{ logs: AuditLogRecord[] }>('/admin/audit-logs', { method: 'GET' })
}

export function bookingsExportCsvUrl() {
  return `${SITE.apiBase}/admin/bookings/export.csv`
}
