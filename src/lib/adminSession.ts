export const IDLE_TIMEOUT_MS = 30 * 60 * 1000
export const LAST_ACTIVITY_KEY = 'dad_admin_last_activity'
export const SESSION_EXPIRED_KEY = 'dad_admin_session_expired'
export const REMEMBER_PREF_KEY = 'dad_admin_remember_account'

interface PasswordCredentialCtor {
  new (init: { id: string; password: string; name?: string }): Credential
}

interface PasswordCredentialLike extends Credential {
  id: string
  password?: string
}

export function readLastActivity(): number {
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVITY_KEY)
    const num = raw ? Number(raw) : 0
    return Number.isFinite(num) ? num : 0
  } catch {
    return 0
  }
}

export function writeLastActivity(ts = Date.now()): void {
  try {
    window.localStorage.setItem(LAST_ACTIVITY_KEY, String(ts))
  } catch {
    // ignore storage errors
  }
}

export function clearLastActivity(): void {
  try {
    window.localStorage.removeItem(LAST_ACTIVITY_KEY)
  } catch {
    // ignore storage errors
  }
}

export function isAdminSessionExpired(): boolean {
  const last = readLastActivity()
  return last > 0 && Date.now() - last > IDLE_TIMEOUT_MS
}

export function markAdminSessionExpired(): void {
  try {
    window.sessionStorage.setItem(SESSION_EXPIRED_KEY, '1')
  } catch {
    // ignore storage errors
  }
}

export function consumeAdminSessionExpired(): boolean {
  try {
    const flagged = window.sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1'
    if (flagged) window.sessionStorage.removeItem(SESSION_EXPIRED_KEY)
    return flagged
  } catch {
    return false
  }
}

export function clearAdminSessionExpired(): void {
  try {
    window.sessionStorage.removeItem(SESSION_EXPIRED_KEY)
  } catch {
    // ignore storage errors
  }
}

export function readRememberedAccount(): { remember: boolean; email: string } {
  try {
    const raw = window.localStorage.getItem(REMEMBER_PREF_KEY)
    if (!raw) return { remember: false, email: '' }
    const parsed = JSON.parse(raw) as { remember?: unknown; email?: unknown }
    if (parsed?.remember === true && typeof parsed.email === 'string') {
      return { remember: true, email: parsed.email.trim() }
    }
  } catch {
    // ignore storage errors
  }
  return { remember: false, email: '' }
}

/**
 * Stores only non-secret email + preference flag in localStorage.
 * Passwords are never saved in plaintext inside web storage; they are handed
 * to the browser's encrypted Credential Management / password manager vault.
 */
export function saveRememberedAccount(email: string, remember: boolean): void {
  try {
    if (remember && email.trim()) {
      window.localStorage.setItem(
        REMEMBER_PREF_KEY,
        JSON.stringify({ remember: true, email: email.trim() })
      )
    } else {
      window.localStorage.removeItem(REMEMBER_PREF_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export async function storeBrowserCredential(
  email: string,
  password: string,
  name?: string
): Promise<void> {
  try {
    const Ctor = (window as unknown as { PasswordCredential?: PasswordCredentialCtor })
      .PasswordCredential
    if (!Ctor || !navigator.credentials?.store) return
    const cred = new Ctor({ id: email, password, name: name || email })
    await navigator.credentials.store(cred)
  } catch {
    // browser does not support PasswordCredential or user declined
  }
}

export async function getBrowserCredential(): Promise<{ email: string; password: string } | null> {
  try {
    if (!navigator.credentials?.get) return null
    const cred = (await navigator.credentials.get({
      password: true,
      mediation: 'optional',
    } as CredentialRequestOptions)) as PasswordCredentialLike | null
    if (cred && cred.type === 'password' && cred.id) {
      return { email: cred.id, password: cred.password || '' }
    }
  } catch {
    // unsupported, blocked in iframe, or dismissed
  }
  return null
}
