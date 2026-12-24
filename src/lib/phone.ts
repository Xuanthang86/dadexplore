import type { AdminLang } from './adminI18n'

const ALLOWED_PHONE_CHARS = /^\+?[\d\s\-().]+$/

/** Validates Vietnam & international phone/WhatsApp numbers (7–15 digits, optional leading +, spaces, hyphens, dots, parentheses). */
export function isValidPhone(raw: string): boolean {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return false
  if (!ALLOWED_PHONE_CHARS.test(trimmed)) return false
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return false
  if (/^(\d)\1+$/.test(digits)) return false
  return true
}

/** Returns true when an input contains invalid non-phone characters or too many digits, suitable for instant feedback while typing. */
export function hasImmediatePhoneError(raw: string): boolean {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return false
  if (!ALLOWED_PHONE_CHARS.test(trimmed)) return true
  const digits = trimmed.replace(/\D/g, '')
  return digits.length > 15
}

export function getPhoneValidationMessage(lang: AdminLang, required = true): string {
  if (lang === 'vi') {
    return required
      ? 'Số điện thoại không hợp lệ. Vui lòng nhập 7–15 chữ số (có thể kèm dấu +, -, dấu cách hoặc ngoặc đơn).'
      : 'Số điện thoại không hợp lệ. Vui lòng nhập 7–15 chữ số hoặc để trống.'
  }
  return required
    ? 'Invalid phone number. Please enter 7–15 digits (optional +, -, spaces, or parentheses).'
    : 'Invalid phone number. Please enter 7–15 digits or leave blank.'
}

export function shouldShowPhoneWarning(raw: string, touched: boolean, required = true): boolean {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return false
  if (hasImmediatePhoneError(trimmed)) return true
  if (touched && !isValidPhone(trimmed)) return true
  void required
  return false
}
