import { describe, expect, it } from 'vitest'
import { applyImageKitQualityTransform, isSafeImageUrl, resolveMediaUrl, sanitizeUploadFolder } from './imagekit'
import {
  assignableRoles,
  canManageRole,
  csvCell,
  detectImageMimeFromBytes,
  escapeXml,
  extractAttributionSource,
  hasPermission,
  isSafeOriginForMutation,
  isSameOriginAllowed,
  isSafeUrl,
  isValidBookingTransition,
  isValidCustomerSegment,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  normalizePhoneDigits,
  sanitizeMediaKey,
  sanitizeSlug,
} from './utils'

describe('RBAC permissions matrix', () => {
  it('grants super_admin full access including users and settings', () => {
    expect(hasPermission('super_admin', 'users:write')).toBe(true)
    expect(hasPermission('super_admin', 'bookings:delete')).toBe(true)
    expect(hasPermission('super_admin', 'finance:write')).toBe(true)
  })

  it('allows manager to manage equal or lower roles only, and blocks staff/editor', () => {
    expect(hasPermission('manager', 'users:read')).toBe(true)
    expect(hasPermission('manager', 'users:write')).toBe(true)
    expect(canManageRole('manager', 'manager')).toBe(true)
    expect(canManageRole('manager', 'staff')).toBe(true)
    expect(canManageRole('manager', 'editor')).toBe(true)
    expect(canManageRole('manager', 'super_admin')).toBe(false)
    expect(assignableRoles('manager')).toEqual(['staff', 'editor', 'manager'])
    expect(assignableRoles('super_admin')).toEqual(['staff', 'editor', 'manager', 'super_admin'])
    expect(hasPermission('staff', 'users:write')).toBe(false)
    expect(hasPermission('editor', 'users:write')).toBe(false)
  })

  it('limits editor to CMS and media tasks without booking/finance mutations', () => {
    expect(hasPermission('editor', 'cms:write')).toBe(true)
    expect(hasPermission('editor', 'media:upload')).toBe(true)
    expect(hasPermission('editor', 'bookings:write')).toBe(false)
    expect(hasPermission('editor', 'finance:write')).toBe(false)
  })

  it('allows staff to handle bookings/quotations/ops without deleting bookings or changing pricing', () => {
    expect(hasPermission('staff', 'bookings:write')).toBe(true)
    expect(hasPermission('staff', 'quotations:write')).toBe(true)
    expect(hasPermission('staff', 'ops:write')).toBe(true)
    expect(hasPermission('staff', 'bookings:delete')).toBe(false)
    expect(hasPermission('staff', 'pricing:write')).toBe(false)
  })
})

describe('normalization and sanitization helpers', () => {
  it('normalizes international phone numbers and digits consistently', () => {
    expect(normalizePhone('0084 905-123 456')).toBe('+84905123456')
    expect(normalizePhoneDigits('+84 (905) 123-456')).toBe('84905123456')
  })

  it('validates international and local phone numbers properly', () => {
    expect(isValidPhone('+84 905 123 456')).toBe(true)
    expect(isValidPhone('0905-123-456')).toBe(true)
    expect(isValidPhone('+61 (400) 111 222')).toBe(true)
    expect(isValidPhone('0236.3821.234')).toBe(true)
    expect(isValidPhone('abc')).toBe(false)
    expect(isValidPhone('0905abc123')).toBe(false)
    expect(isValidPhone('12345')).toBe(false)
    expect(isValidPhone('1234567890123456')).toBe(false)
    expect(isValidPhone('0000000000')).toBe(false)
    expect(isValidPhone('84+905123456')).toBe(false)
  })

  it('normalizes and validates email addresses', () => {
    expect(normalizeEmail('  Guest@Example.COM ')).toBe('guest@example.com')
    expect(normalizeEmail('')).toBeNull()
    expect(isValidEmail('guest@dadexplore.com')).toBe(true)
    expect(isValidEmail('not-an-email')).toBe(false)
  })

  it('sanitizes Vietnamese slugs and escapes XML safely', () => {
    expect(sanitizeSlug('Đà Nẵng & Hội An!')).toBe('da-nang-hoi-an')
    expect(sanitizeSlug('Tour Bà Nà Hills 2026')).toBe('tour-ba-na-hills-2026')
    expect(escapeXml('<tag attr="1">&\'x\'</tag>')).toBe('&lt;tag attr=&quot;1&quot;&gt;&amp;&apos;x&apos;&lt;/tag&gt;')
  })

  it('neutralizes CSV spreadsheet formula injection characters', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"')
    expect(csvCell('+84905123456')).toBe('"\'+84905123456"')
    expect(csvCell('Hoang "DAD" Ngo')).toBe('"Hoang ""DAD"" Ngo"')
  })
})

describe('media security checks', () => {
  it('sanitizes legacy media keys and blocks path traversal', () => {
    expect(sanitizeMediaKey('uploads/abc-123.webp')).toBe('uploads/abc-123.webp')
    expect(sanitizeMediaKey('uploads/../../etc/passwd')).toBeNull()
    expect(sanitizeMediaKey('uploads/%2e%2e/secret.png')).toBeNull()
    expect(sanitizeMediaKey('other-prefix/img.jpg')).toBeNull()
  })

  it('validates ImageKit folders and resolves safe enhanced HTTPS URLs', () => {
    expect(sanitizeUploadFolder('/dad-explore/../../secret')).toBe('/dad-explore/secret')
    expect(sanitizeUploadFolder('')).toBe('/dad-explore')
    expect(isSafeImageUrl('https://ik.imagekit.io/demo/photo.webp')).toBe(true)
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false)
    expect(
      applyImageKitQualityTransform('https://ik.imagekit.io/demo/dad-explore/img.webp')
    ).toBe('https://ik.imagekit.io/demo/dad-explore/img.webp?tr=e-sharpen%2Cq-90%2Cf-auto')
    expect(
      applyImageKitQualityTransform('https://ik.imagekit.io/demo/dad-explore/img.webp?tr=w-400')
    ).toBe('https://ik.imagekit.io/demo/dad-explore/img.webp?tr=w-400')
    expect(
      applyImageKitQualityTransform('https://cdn.example.com/photo.jpg')
    ).toBe('https://cdn.example.com/photo.jpg')
    expect(
      resolveMediaUrl(
        { key: 'dad-explore/img.webp', url: 'https://ik.imagekit.io/demo/dad-explore/img.webp' },
        'https://ik.imagekit.io/demo'
      )
    ).toBe('https://ik.imagekit.io/demo/dad-explore/img.webp?tr=e-sharpen%2Cq-90%2Cf-auto')
    expect(
      resolveMediaUrl({ key: 'dad-explore/img.webp', url: null }, 'https://ik.imagekit.io/demo')
    ).toBe('https://ik.imagekit.io/demo/dad-explore/img.webp?tr=e-sharpen%2Cq-90%2Cf-auto')
  })

  it('detects JPEG, PNG, WEBP, and rejects forged HTML payloads', () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])
    const html = new TextEncoder().encode('<script>alert(1)</script>')

    expect(detectImageMimeFromBytes(jpeg)?.mime).toBe('image/jpeg')
    expect(detectImageMimeFromBytes(png)?.mime).toBe('image/png')
    expect(detectImageMimeFromBytes(webp)?.mime).toBe('image/webp')
    expect(detectImageMimeFromBytes(html)).toBeNull()
  })

  it('validates safe URLs and same-origin headers', () => {
    expect(isSafeUrl('https://dadexplore.com/tour')).toBe(true)
    expect(isSafeUrl('/images/danang-city.webp')).toBe(true)
    expect(isSafeUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeUrl('//evil.example/x.js')).toBe(false)
    expect(isSameOriginAllowed('https://dadexplore.com', 'https://dadexplore.com/api/bookings')).toBe(true)
    expect(isSameOriginAllowed('https://evil.example', 'https://dadexplore.com/api/bookings')).toBe(false)
  })
})

describe('attribution and localization config', () => {
  it('extracts ad attribution source and campaign cleanly', () => {
    expect(extractAttributionSource(JSON.stringify({ utm_source: 'Meta', utm_campaign: 'bana-q4' }))).toEqual({
      source: 'meta',
      campaign: 'bana-q4',
    })
    expect(extractAttributionSource(JSON.stringify({ gclid: '123' }))).toEqual({
      source: 'google',
      campaign: null,
    })
    expect(extractAttributionSource(null)).toEqual({
      source: 'direct / organic',
      campaign: null,
    })
  })
})

describe('workflow and CSRF guard helpers', () => {
  it('enforces valid booking status transitions and blocks regressions from completed', () => {
    expect(isValidBookingTransition('new_inquiry', 'quotation_sent')).toBe(true)
    expect(isValidBookingTransition('quotation_sent', 'confirmed')).toBe(true)
    expect(isValidBookingTransition('awaiting_confirmation', 'in_progress')).toBe(true)
    expect(isValidBookingTransition('awaiting_confirmation', 'completed')).toBe(true)
    expect(isValidBookingTransition('confirmed', 'in_progress')).toBe(true)
    expect(isValidBookingTransition('in_progress', 'completed')).toBe(true)
    expect(isValidBookingTransition('completed', 'new_inquiry')).toBe(false)
    expect(isValidBookingTransition('completed', 'cancelled')).toBe(false)
    expect(isValidBookingTransition('cancelled', 'completed')).toBe(false)
  })

  it('validates allowed customer CRM segments', () => {
    expect(isValidCustomerSegment('lead')).toBe(true)
    expect(isValidCustomerSegment('VIP')).toBe(true)
    expect(isValidCustomerSegment('returning')).toBe(true)
    expect(isValidCustomerSegment('unknown_tier')).toBe(false)
  })

  it('checks Origin with Referer fallback for mutation CSRF protection', () => {
    expect(isSafeOriginForMutation('https://dadexplore.com', null, 'https://dadexplore.com/api/admin/bookings')).toBe(true)
    expect(isSafeOriginForMutation('https://evil.example', null, 'https://dadexplore.com/api/admin/bookings')).toBe(false)
    expect(isSafeOriginForMutation(null, 'https://dadexplore.com/admin', 'https://dadexplore.com/api/admin/bookings')).toBe(true)
    expect(isSafeOriginForMutation(null, 'https://evil.example/phish', 'https://dadexplore.com/api/admin/bookings')).toBe(false)
    expect(isSafeOriginForMutation(null, 'not-a-valid-url', 'https://dadexplore.com/api/admin/bookings')).toBe(false)
    expect(isSafeOriginForMutation(null, null, 'https://dadexplore.com/api/admin/bookings')).toBe(true)
  })
})

