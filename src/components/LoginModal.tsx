import { FormEvent, useEffect, useState } from 'react'
import {
  clearAdminSessionExpired,
  clearLastActivity,
  consumeAdminSessionExpired,
  getBrowserCredential,
  isAdminSessionExpired,
  readRememberedAccount,
  saveRememberedAccount,
  storeBrowserCredential,
  writeLastActivity,
} from '../lib/adminSession'
import { adminLogin, adminLogout, adminMe, localizeAuthError } from '../lib/api'
import { useI18n } from '../lib/i18n'
import type { AdminUser } from '../lib/types'

interface LoginModalProps {
  onClose: () => void
  onSuccess: (user: AdminUser) => void
}

export function PasswordField({
  value,
  onChange,
  label,
  name,
  autoComplete = 'current-password',
  required = true,
  minLength,
  placeholder,
}: {
  value: string
  onChange: (val: string) => void
  label: string
  name?: string
  autoComplete?: string
  required?: boolean
  minLength?: number
  placeholder?: string
}) {
  const { lang } = useI18n()
  const [visible, setVisible] = useState(false)

  return (
    <label className="block text-sm font-semibold text-ink">
      {label}
      <div className="relative mt-1.5">
        <input
          type={visible ? 'text' : 'password'}
          name={name}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          className="block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory/60 py-2 pl-3.5 pr-11 text-sm font-normal text-ink transition focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
        />
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          aria-label={
            visible
              ? lang === 'vi'
                ? 'Ẩn mật khẩu'
                : 'Hide password'
              : lang === 'vi'
                ? 'Hiện mật khẩu'
                : 'Show password'
          }
          aria-pressed={visible}
          title={
            visible
              ? lang === 'vi'
                ? 'Ẩn mật khẩu'
                : 'Hide password'
              : lang === 'vi'
                ? 'Hiện mật khẩu'
                : 'Show password'
          }
          className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink/60 transition hover:bg-sand/60 hover:text-teal-dark focus:outline-none focus:ring-2 focus:ring-teal/30"
        >
          {visible ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </label>
  )
}

export default function LoginModal({ onClose, onSuccess }: LoginModalProps) {
  const { lang } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(() => readRememberedAccount().remember)
  const [authError, setAuthError] = useState('')
  const [authErrorStatus, setAuthErrorStatus] = useState<number | undefined>(undefined)
  const [loggingIn, setLoggingIn] = useState(false)
  const [apiOffline, setApiOffline] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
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
      setChecking(false)
      adminLogout().catch(() => undefined)
      return () => {
        active = false
      }
    }

    adminMe().then(async res => {
      if (!active) return
      if (res.backendUnavailable) {
        setApiOffline(true)
      } else if (res.ok && res.data?.user) {
        clearAdminSessionExpired()
        writeLastActivity()
        onSuccess(res.data.user)
        return
      } else if (consumeAdminSessionExpired()) {
        setEmail('')
        setPassword('')
        setAuthError('session_expired')
        setAuthErrorStatus(401)
        setChecking(false)
        return
      }
      setChecking(false)
      await prefillRemembered()
    })

    return () => {
      active = false
    }
  }, [onSuccess])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  const handleSubmit = async (e: FormEvent) => {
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
    writeLastActivity()
    setPassword('')
    setApiOffline(false)
    onSuccess(res.data.user)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl border border-sand/80 bg-white p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label={lang === 'vi' ? 'Đóng khung đăng nhập' : 'Close login dialog'}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg leading-none text-ink/65 transition hover:border-teal hover:bg-sand/40 hover:text-ink"
        >
          ×
        </button>

        <div className="mb-4 flex items-center gap-3">
          <img
            src="/images/dad-logo.png"
            alt="DAD Explore"
            width={480}
            height={406}
            referrerPolicy="no-referrer"
            className="h-11 w-auto object-contain"
          />
        </div>

        <h1 id="login-modal-title" className="font-serif text-2xl font-bold text-teal-dark sm:text-3xl">
          {lang === 'vi' ? 'Đăng nhập Quản trị' : 'Admin Login'}
        </h1>
        <p className="mt-1 text-xs text-ink/65">
          {lang === 'vi'
            ? 'Nhập tài khoản quản trị DAD Explore để truy cập hệ thống CMS & CRM.'
            : 'Sign in with your DAD Explore admin account to access CMS & CRM.'}
        </p>

        {apiOffline && (
          <div className="mt-4 rounded-xl border border-amber bg-amber/15 p-3.5 text-xs leading-relaxed text-ink">
            <strong>{lang === 'vi' ? 'Máy chủ API chưa kết nối:' : 'API offline:'}</strong>{' '}
            {lang === 'vi'
              ? 'Môi trường xem trước tĩnh hiện không gắn Cloudflare D1 / ImageKit nên không thể đăng nhập giả hay lưu dữ liệu cục bộ. Khi triển khai lên Cloudflare Workers, đăng nhập bằng tài khoản admin đã khởi tạo qua '
              : 'This static preview is not attached to Cloudflare D1 / ImageKit. In production, sign in with the admin account created via '}
            <code className="font-mono">bootstrap-admin.mjs</code>.
          </div>
        )}

        {checking ? (
          <div className="py-10 text-center text-sm text-ink/65">
            {lang === 'vi' ? 'Đang kiểm tra phiên đăng nhập...' : 'Checking session...'}
          </div>
        ) : (
          <form method="post" autoComplete="on" onSubmit={handleSubmit} className="mt-5 space-y-4">
            <label className="block text-xs font-semibold text-ink">
              {lang === 'vi' ? 'Email quản trị' : 'Admin email'} <span className="text-red-600">*</span>
              <input
                type="email"
                name="username"
                required
                autoComplete="username"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@dadexplore.com"
                className="mt-1 block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory/60 px-3.5 py-2 text-sm font-normal text-ink transition focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
              />
            </label>

            <PasswordField
              label={lang === 'vi' ? 'Mật khẩu *' : 'Password *'}
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              placeholder={lang === 'vi' ? 'Nhập mật khẩu' : 'Enter password'}
            />

            <div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink/85 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-sand accent-teal"
                />
                <span>{lang === 'vi' ? 'Ghi nhớ tài khoản' : 'Remember account'}</span>
              </label>
              {rememberMe && (
                <p className="mt-1 pl-6 text-[11px] leading-relaxed text-ink/55">
                  {lang === 'vi'
                    ? 'Trình duyệt sẽ lưu an toàn email và mật khẩu để tự động điền ở lần đăng nhập sau.'
                    : 'Your browser will securely save your email and password for autofill next time.'}
                </p>
              )}
            </div>

            {authError && (
              <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {localizeAuthError(authError, lang, authErrorStatus)}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
            >
              {loggingIn
                ? lang === 'vi'
                  ? 'Đang đăng nhập...'
                  : 'Signing in...'
                : lang === 'vi'
                  ? 'Đăng nhập'
                  : 'Sign In'}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full border border-sand bg-white px-5 py-2 text-xs font-semibold text-ink/75 transition hover:border-teal hover:text-teal-dark"
            >
              {lang === 'vi' ? '← Quay lại trang chủ' : '← Back to homepage'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
