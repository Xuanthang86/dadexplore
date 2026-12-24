import type { Tour } from '../data/tours'
import type { Vehicle } from '../data/vehicles'
import type { AdminUser } from './types'

export type AdminLang = 'en' | 'vi'

/** Returns today's date in local timezone as YYYY-MM-DD (never UTC-shifted yesterday). */
export function todayIsoLocal(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function isPastDate(dateStr?: string): boolean {
  if (!dateStr) return false
  return dateStr < todayIsoLocal()
}

export const ROLE_LABELS: Record<AdminLang, Record<AdminUser['role'], string>> = {
  vi: {
    super_admin: 'Quản trị cao nhất',
    manager: 'Quản lý',
    editor: 'Biên tập viên',
    staff: 'Nhân viên',
  },
  en: {
    super_admin: 'Super Admin',
    manager: 'Manager',
    editor: 'Editor',
    staff: 'Staff',
  },
}

export function roleLabel(role: string, lang: AdminLang): string {
  const map = ROLE_LABELS[lang] as Record<string, string>
  return map[role] || role
}

export function roleBadgeClass(role: string): string {
  if (role === 'super_admin') return 'border border-amber/60 bg-amber/20 text-ink'
  if (role === 'manager') return 'border border-teal/30 bg-teal/15 text-teal-dark'
  if (role === 'editor') return 'border border-blue-200 bg-blue-50 text-blue-800'
  return 'border border-sand bg-ivory text-ink/80'
}

export function newsletterStatusLabel(status: string, lang: AdminLang): string {
  if (status === 'active') return lang === 'vi' ? 'Đang đăng ký' : 'Active'
  return lang === 'vi' ? 'Đã hủy' : 'Unsubscribed'
}

export function customerSegmentLabel(seg: string, lang: AdminLang): string {
  const key = (seg || '').trim().toLowerCase()
  if (key === 'vip') return 'VIP'
  if (key === 'repeat' || key === 'returning') return lang === 'vi' ? 'Khách quay lại' : 'Returning'
  if (key === 'new') return lang === 'vi' ? 'Khách mới' : 'New'
  if (key === 'family') return lang === 'vi' ? 'Gia đình' : 'Family'
  if (key === 'corporate') return lang === 'vi' ? 'Doanh nghiệp' : 'Corporate'
  if (key === 'inactive') return lang === 'vi' ? 'Ngừng hoạt động' : 'Inactive'
  return lang === 'vi' ? 'Tiềm năng' : 'Lead'
}

export function paymentTypeLabel(type: string, lang: AdminLang): string {
  const map: Record<string, { vi: string; en: string }> = {
    deposit: { vi: 'Đặt cọc', en: 'Deposit' },
    final: { vi: 'Thanh toán cuối', en: 'Final payment' },
    installment: { vi: 'Trả từng phần', en: 'Installment' },
    refund: { vi: 'Hoàn tiền', en: 'Refund' },
  }
  return map[type]?.[lang] || type
}

export function auditActionLabel(action: string, lang: AdminLang): string {
  const map: Record<string, { vi: string; en: string }> = {
    LOGIN: { vi: 'Đăng nhập', en: 'Login' },
    LOGIN_FAILED: { vi: 'Đăng nhập thất bại', en: 'Login failed' },
    CREATE_USER: { vi: 'Tạo tài khoản', en: 'Create user' },
    UPDATE_USER: { vi: 'Cập nhật tài khoản', en: 'Update user' },
    UPDATE_SELF_PROFILE: { vi: 'Cập nhật hồ sơ cá nhân', en: 'Update profile' },
    DELETE_USER: { vi: 'Xóa tài khoản', en: 'Delete user' },
    REVOKE_SESSIONS: { vi: 'Thu hồi phiên', en: 'Revoke sessions' },
    UPLOAD_MEDIA: { vi: 'Tải ảnh lên', en: 'Upload media' },
    UPDATE_MEDIA: { vi: 'Cập nhật ảnh', en: 'Update media' },
    DELETE_MEDIA: { vi: 'Xóa ảnh', en: 'Delete media' },
  }
  return map[action]?.[lang] || action
}

/** Formats technical keys like "tour:danang-city" or "vehicle:sedan-4" into clean human-readable names. */
export function formatPricingEntityName(
  key: string,
  tours: Tour[],
  vehicles: Vehicle[],
  lang: AdminLang
): { title: string; typeLabel: string; isVehicle: boolean } {
  const [entityType, ...rest] = key.split(':')
  const entityId = rest.join(':')
  if (entityType === 'tour') {
    const matched = tours.find(t => t.id === entityId || t.slug === entityId)
    return {
      title: matched ? (lang === 'vi' ? matched.nameVi : matched.name) : entityId.replace(/-/g, ' '),
      typeLabel: lang === 'vi' ? 'Tour riêng' : 'Private Tour',
      isVehicle: false,
    }
  }
  if (entityType === 'vehicle') {
    const matched = vehicles.find(v => v.id === entityId || v.slug === entityId)
    return {
      title: matched ? (lang === 'vi' ? matched.nameVi : matched.nameEn) : entityId.replace(/-/g, ' '),
      typeLabel: lang === 'vi' ? 'Xe riêng' : 'Private Car',
      isVehicle: true,
    }
  }
  return {
    title: key,
    typeLabel: lang === 'vi' ? 'Dịch vụ' : 'Service',
    isVehicle: false,
  }
}

export const ADMIN_NAV_LABELS: Record<AdminLang, Record<string, string>> = {
  vi: {
    dashboard: 'Tổng quan',
    analytics: 'Đo lường & Truy cập',
    reports: 'Báo cáo',
    bookings: 'Đặt chỗ (Booking)',
    customers: 'Khách hàng (CRM)',
    operations: 'Điều phối xe',
    finance: 'Tài chính',
    tours: 'Tour',
    vehicles: 'Loại xe',
    destinations: 'Điểm đến',
    pricing: 'Bảng giá',
    blogs: 'Cẩm nang / Blog',
    press: 'Báo chí',
    reviews: 'Đánh giá',
    faqs: 'Hỏi đáp',
    policies: 'Chính sách',
    media: 'Thư viện ảnh',
    newsletter: 'Bản tin',
    settings: 'Cài đặt',
    staff: 'Nhân sự & Quyền',
    audit: 'Nhật ký hệ thống',
  },
  en: {
    dashboard: 'Dashboard',
    analytics: 'Analytics & Traffic',
    reports: 'Reports',
    bookings: 'Bookings',
    customers: 'Customers (CRM)',
    operations: 'Operations',
    finance: 'Finance',
    tours: 'Tours',
    vehicles: 'Vehicles',
    destinations: 'Destinations',
    pricing: 'Pricing',
    blogs: 'Travel Guide / Blog',
    press: 'Press & Media',
    reviews: 'Reviews',
    faqs: 'FAQs',
    policies: 'Policies',
    media: 'Media Library',
    newsletter: 'Newsletter',
    settings: 'Settings',
    staff: 'Staff & Roles',
    audit: 'Audit Logs',
  },
}

export function tAdmin(lang: AdminLang, vi: string, en: string): string {
  return lang === 'vi' ? vi : en
}
