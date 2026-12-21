const CACHE_KEY = 'dad_explore_usd_vnd_rate_v1'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

interface CachedRate {
  rate: number
  fetchedAt: number
  updatedAt?: string
}

export function getCachedUsdToVnd(): number | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedRate
    if (
      typeof parsed.rate === 'number' &&
      Number.isFinite(parsed.rate) &&
      parsed.rate > 15000 &&
      parsed.rate < 50000
    ) {
      return parsed.rate
    }
    return null
  } catch {
    return null
  }
}

/**
 * Fetches live market USD -> VND rate from ExchangeRate-API (free, no key, CORS-enabled).
 * Caches result in localStorage for 6 hours and falls back silently if unreachable.
 */
export async function fetchLiveUsdToVnd(forceRefresh = false): Promise<{
  rate: number | null
  updatedAt?: string
}> {
  try {
    if (!forceRefresh) {
      const raw = window.localStorage.getItem(CACHE_KEY)
      if (raw) {
        const cached = JSON.parse(raw) as CachedRate
        if (
          typeof cached.rate === 'number' &&
          cached.rate > 15000 &&
          cached.rate < 50000 &&
          Date.now() - cached.fetchedAt < CACHE_TTL_MS
        ) {
          return { rate: cached.rate, updatedAt: cached.updatedAt }
        }
      }
    }

    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      method: 'GET',
      cache: 'no-store',
    })
    if (!res.ok) return { rate: getCachedUsdToVnd() }
    const data = (await res.json()) as {
      result?: string
      time_last_update_utc?: string
      rates?: Record<string, number>
    }
    const vnd = data?.rates?.VND
    if (typeof vnd !== 'number' || !Number.isFinite(vnd) || vnd < 15000 || vnd > 50000) {
      return { rate: getCachedUsdToVnd() }
    }
    const rounded = Math.round(vnd)
    const entry: CachedRate = {
      rate: rounded,
      fetchedAt: Date.now(),
      updatedAt: data.time_last_update_utc,
    }
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify(entry))
    } catch {
      // ignore storage quota errors
    }
    return { rate: rounded, updatedAt: data.time_last_update_utc }
  } catch {
    return { rate: getCachedUsdToVnd() }
  }
}
