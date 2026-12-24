export type AdminRole = 'super_admin' | 'manager' | 'staff' | 'editor'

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

const ROLE_PERMISSIONS: Record<AdminRole, Set<Permission>> = {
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

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false
}

export const ROLE_RANK: Record<AdminRole, number> = {
  editor: 1,
  staff: 2,
  manager: 3,
  super_admin: 4,
}

export function canManageRole(actorRole: AdminRole, targetRole: AdminRole): boolean {
  return (ROLE_RANK[actorRole] ?? 0) >= (ROLE_RANK[targetRole] ?? Infinity)
}

export function assignableRoles(actorRole: AdminRole): AdminRole[] {
  return (['staff', 'editor', 'manager', 'super_admin'] as AdminRole[]).filter(r =>
    canManageRole(actorRole, r)
  )
}

export function normalizePhone(raw: string): string {
  const digits = String(raw || '').replace(/[^\d+]/g, '')
  if (digits.startsWith('00')) return `+${digits.slice(2)}`
  return digits
}

export function normalizePhoneDigits(raw: string): string {
  return String(raw || '').replace(/\D/g, '')
}

export function isValidPhone(raw: string): boolean {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return false
  if (!/^\+?[\d\s\-().]+$/.test(trimmed)) return false
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return false
  if (/^(\d)\1+$/.test(digits)) return false
  return true
}

export function normalizeEmail(raw: unknown): string | null {
  if (!raw) return null
  const email = String(raw).trim().toLowerCase()
  return email || null
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function sanitizeSlug(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function escapeXml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function csvCell(val: unknown): string {
  const str = String(val ?? '')
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  return `"${safe.replace(/"/g, '""')}"`
}

export function sanitizeMediaKey(rawKey: string): string | null {
  let decoded = ''
  try {
    decoded = decodeURIComponent(rawKey)
  } catch {
    return null
  }
  const clean = decoded.replace(/^\/+/, '')
  if (!clean.startsWith('uploads/')) return null
  if (clean.includes('..') || clean.includes('\\') || clean.includes('\0')) return null
  if (!/^uploads\/[a-zA-Z0-9._-]+$/.test(clean)) return null
  return clean
}

export function detectImageMimeFromBytes(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length < 12) return null
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' }
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' }
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' }
  }
  // AVIF: ....ftypavif or ....ftypavis
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])
    if (brand === 'avif' || brand === 'avis' || brand === 'mif1') {
      return { mime: 'image/avif', ext: 'avif' }
    }
  }
  return null
}

export function isSameOriginAllowed(
  originHeader: string | null,
  requestUrl: string,
  allowedOriginsEnv?: string,
  siteUrlEnv?: string
): boolean {
  // No Origin header (e.g., same-origin GET or server-to-server)
  if (!originHeader) return true
  const origin = originHeader.replace(/\/+$/, '')
  const reqOrigin = new URL(requestUrl).origin.replace(/\/+$/, '')
  if (origin === reqOrigin) return true
  const allowed = new Set(
    [
      (siteUrlEnv || '').replace(/\/+$/, ''),
      ...(allowedOriginsEnv || '').split(',').map(s => s.trim().replace(/\/+$/, '')),
    ].filter(Boolean)
  )
  return allowed.has(origin)
}

export function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined || raw === '') return fallback
  try {
    return JSON.parse(String(raw)) as T
  } catch {
    return fallback
  }
}

export function isSafeUrl(raw: string | null | undefined): boolean {
  if (!raw) return true
  const v = raw.trim()
  if (!v) return true
  if (v.startsWith('/') && !v.startsWith('//')) return true
  try {
    const u = new URL(v)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export function extractAttributionSource(attributionJson: string | null | undefined): {
  source: string
  campaign: string | null
} {
  const attr = safeJsonParse<Record<string, string | undefined>>(attributionJson, {})
  const source =
    attr.utm_source ||
    (attr.fbclid ? 'facebook' : attr.gclid ? 'google' : attr.ttclid ? 'tiktok' : attr.referrer ? 'referral' : 'direct / organic')
  return {
    source: source.toLowerCase().slice(0, 60),
    campaign: attr.utm_campaign ? String(attr.utm_campaign).slice(0, 120) : null,
  }
}

const BOOKING_TRANSITIONS: Record<string, Set<string>> = {
  new_inquiry: new Set(['new_inquiry', 'pending', 'quotation_sent', 'awaiting_confirmation', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  pending: new Set(['pending', 'new_inquiry', 'quotation_sent', 'awaiting_confirmation', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  quotation_sent: new Set(['quotation_sent', 'pending', 'awaiting_confirmation', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  awaiting_confirmation: new Set(['awaiting_confirmation', 'pending', 'quotation_sent', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  confirmed: new Set(['confirmed', 'pending', 'in_progress', 'completed', 'cancelled']),
  in_progress: new Set(['in_progress', 'confirmed', 'completed', 'cancelled']),
  completed: new Set(['completed']),
  cancelled: new Set(['cancelled', 'pending']),
  rejected: new Set(['rejected', 'pending', 'quotation_sent']),
}

export function isValidBookingTransition(from: string, to: string): boolean {
  if (from === to) return true
  const allowed = BOOKING_TRANSITIONS[from]
  if (!allowed) return false
  return allowed.has(to)
}

const VALID_CUSTOMER_SEGMENTS = new Set([
  'lead',
  'new',
  'returning',
  'vip',
  'inactive',
  'corporate',
  'family',
])

export function isValidCustomerSegment(segment: string): boolean {
  return VALID_CUSTOMER_SEGMENTS.has(segment.trim().toLowerCase())
}

export function isSafeOriginForMutation(
  originHeader: string | null,
  refererHeader: string | null,
  requestUrl: string,
  allowedOriginsEnv?: string,
  siteUrlEnv?: string
): boolean {
  if (originHeader) {
    return isSameOriginAllowed(originHeader, requestUrl, allowedOriginsEnv, siteUrlEnv)
  }
  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin
      return isSameOriginAllowed(refOrigin, requestUrl, allowedOriginsEnv, siteUrlEnv)
    } catch {
      return false
    }
  }
  return true
}

