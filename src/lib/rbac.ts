import type { AdminLang } from './adminI18n'
import type { AdminUser } from './types'

export type AdminRole = AdminUser['role']

export type Permission =
  | 'dashboard:read'
  | 'reports:read'
  | 'bookings:read'
  | 'bookings:write'
  | 'bookings:create'
  | 'bookings:delete'
  | 'bookings:export'
  | 'quotations:write'
  | 'customers:read'
  | 'customers:write'
  | 'customers:delete'
  | 'customers:export'
  | 'cms:read'
  | 'cms:write'
  | 'cms:delete'
  | 'media:read'
  | 'media:upload'
  | 'media:delete'
  | 'pricing:read'
  | 'pricing:write'
  | 'settings:read'
  | 'settings:write'
  | 'newsletter:read'
  | 'newsletter:write'
  | 'newsletter:delete'
  | 'users:read'
  | 'users:write'
  | 'ops:read'
  | 'ops:write'
  | 'finance:read'
  | 'finance:write'
  | 'audit:read'

const ALL_PERMS: Permission[] = [
  'dashboard:read',
  'reports:read',
  'bookings:read',
  'bookings:write',
  'bookings:create',
  'bookings:delete',
  'bookings:export',
  'quotations:write',
  'customers:read',
  'customers:write',
  'customers:delete',
  'customers:export',
  'cms:read',
  'cms:write',
  'cms:delete',
  'media:read',
  'media:upload',
  'media:delete',
  'pricing:read',
  'pricing:write',
  'settings:read',
  'settings:write',
  'newsletter:read',
  'newsletter:write',
  'newsletter:delete',
  'users:read',
  'users:write',
  'ops:read',
  'ops:write',
  'finance:read',
  'finance:write',
  'audit:read',
]

// Must stay strictly in sync with ROLE_PERMISSIONS in worker/utils.ts
export const ROLE_PERMISSIONS: Record<AdminRole, Set<Permission>> = {
  super_admin: new Set(ALL_PERMS),
  manager: new Set([
    'dashboard:read',
    'reports:read',
    'bookings:read',
    'bookings:write',
    'bookings:create',
    'bookings:delete',
    'bookings:export',
    'quotations:write',
    'customers:read',
    'customers:write',
    'customers:export',
    'cms:read',
    'cms:write',
    'cms:delete',
    'media:read',
    'media:upload',
    'media:delete',
    'pricing:read',
    'pricing:write',
    'settings:read',
    'settings:write',
    'newsletter:read',
    'newsletter:write',
    'users:read',
    'users:write',
    'ops:read',
    'ops:write',
    'finance:read',
    'finance:write',
    'audit:read',
  ]),
  staff: new Set([
    'dashboard:read',
    'bookings:read',
    'bookings:write',
    'bookings:create',
    'quotations:write',
    'customers:read',
    'customers:write',
    'cms:read',
    'media:read',
    'pricing:read',
    'ops:read',
    'ops:write',
    'finance:read',
  ]),
  editor: new Set([
    'dashboard:read',
    'cms:read',
    'cms:write',
    'media:read',
    'media:upload',
    'pricing:read',
    'settings:read',
    'newsletter:read',
  ]),
}

export function hasPermission(role: AdminRole | null | undefined, permission: Permission): boolean {
  if (!role) return false
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false
}

export const ROLE_RANK: Record<AdminRole, number> = {
  editor: 1,
  staff: 2,
  manager: 3,
  super_admin: 4,
}

export function canManageRole(
  actorRole: AdminRole | null | undefined,
  targetRole: AdminRole | null | undefined
): boolean {
  if (!actorRole || !targetRole) return false
  return (ROLE_RANK[actorRole] ?? 0) >= (ROLE_RANK[targetRole] ?? Infinity)
}

export function assignableRoles(actorRole: AdminRole | null | undefined): AdminRole[] {
  if (!actorRole) return []
  return (['staff', 'editor', 'manager', 'super_admin'] as AdminRole[]).filter(r =>
    canManageRole(actorRole, r)
  )
}

export const TAB_REQUIRED_PERMISSION: Record<string, Permission> = {
  dashboard: 'dashboard:read',
  analytics: 'dashboard:read',
  reports: 'reports:read',
  bookings: 'bookings:read',
  customers: 'customers:read',
  operations: 'ops:read',
  finance: 'finance:read',
  tours: 'cms:read',
  vehicles: 'cms:read',
  destinations: 'cms:read',
  pricing: 'pricing:read',
  blogs: 'cms:read',
  press: 'cms:read',
  reviews: 'cms:read',
  faqs: 'cms:read',
  policies: 'settings:read',
  media: 'media:read',
  newsletter: 'newsletter:read',
  settings: 'settings:read',
  staff: 'users:read',
  audit: 'audit:read',
}

export function canAccessTab(role: AdminRole | null | undefined, tab: string): boolean {
  if (!role) return false
  const required = TAB_REQUIRED_PERMISSION[tab]
  if (!required) return false
  return hasPermission(role, required)
}

export function roleSummary(role: AdminRole, lang: AdminLang): string {
  const map: Record<AdminRole, { vi: string; en: string }> = {
    super_admin: {
      vi: 'Toàn quyền hệ thống, quản lý nhân sự, phân quyền và xóa dữ liệu vĩnh viễn.',
      en: 'Full system access, staff management, role control, and permanent deletion.',
    },
    manager: {
      vi: 'Quản lý đặt chỗ, khách hàng, điều phối, tài chính, nội dung, bảng giá, cài đặt và tạo tài khoản bằng hoặc thấp hơn quyền quản lý.',
      en: 'Manages bookings, CRM, ops, finance, CMS, pricing, settings, and accounts at or below manager level.',
    },
    staff: {
      vi: 'Xử lý đặt chỗ, báo giá, khách hàng, điều phối xe và xem tài chính/nội dung (không sửa giá, không xóa).',
      en: 'Handles bookings, quotes, CRM, dispatch, and reads finance/content (no pricing edits or deletes).',
    },
    editor: {
      vi: 'Chỉnh sửa nội dung website (tour, blog, đánh giá, hỏi đáp, chính sách) và tải ảnh (không xem đơn hàng hay tài chính).',
      en: 'Edits site content (tours, blog, reviews, FAQs, policies) and uploads media (no bookings or finance).',
    },
  }
  return map[role]?.[lang] || ''
}
