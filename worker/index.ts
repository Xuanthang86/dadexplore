import {
  handleExtendedAdminRoutes,
  mapBlogRow,
  mapDestinationRow,
  mapPressRow,
  mapQuotationRow,
  mapTourRow,
  mapVehicleRow,
} from './adminHandlers'
import { generateBookingCode, randomToken, sha256Hex, verifyPassword } from './crypto'
import {
  AdminRole,
  csvCell,
  detectImageMimeFromBytes,
  escapeXml,
  extractAttributionSource,
  hasPermission,
  isSafeOriginForMutation,
  isSameOriginAllowed,
  isValidBookingTransition,
  isValidCustomerSegment,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  normalizePhoneDigits,
  safeJsonParse,
  sanitizeMediaKey,
} from './utils'
import {
  ImageKitConfig,
  isImageKitConfigured,
  isSafeImageUrl,
  resolveMediaUrl,
  uploadToImageKit,
} from './imagekit'

export interface Env {
  ASSETS: Fetcher
  DB: D1Database
  IMAGEKIT_PRIVATE_KEY?: string
  IMAGEKIT_URL_ENDPOINT?: string
  IMAGEKIT_UPLOAD_FOLDER?: string
  SITE_URL?: string
  ALLOWED_ORIGINS?: string
  WEBHOOK_URL?: string
}

interface SessionUser {
  id: string
  email: string
  name: string
  role: AdminRole
  active: number
}

const SESSION_COOKIE = 'dad_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7
const SESSION_REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 30

const VALID_STATUSES = new Set([
  'new_inquiry',
  'pending',
  'quotation_sent',
  'awaiting_confirmation',
  'confirmed',
  'in_progress',
  'completed',
  'cancelled',
  'rejected',
])

const MAX_JSON_BYTES = 256_000

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(extraHeaders ?? {}),
    },
  })
}

async function readJsonLimited<T = Record<string, unknown>>(request: Request, maxBytes = MAX_JSON_BYTES): Promise<T | null> {
  const lenHeader = request.headers.get('Content-Length')
  if (lenHeader && Number(lenHeader) > maxBytes) return null
  try {
    const text = await request.text()
    if (text.length > maxBytes) return null
    if (!text.trim()) return {} as T
    return JSON.parse(text) as T
  } catch {
    return null
  }
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  header.split(';').forEach(pair => {
    const idx = pair.indexOf('=')
    if (idx === -1) return
    const key = pair.slice(0, idx).trim()
    const val = pair.slice(idx + 1).trim()
    try {
      out[key] = decodeURIComponent(val)
    } catch {
      out[key] = val
    }
  })
  return out
}

async function checkRateLimit(db: D1Database, key: string, maxRequests: number, windowSec: number): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000)
  const row = await db.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(key).first<{
    count: number
    window_start: number
  }>()
  if (!row || now - row.window_start >= windowSec) {
    await db
      .prepare('INSERT INTO rate_limits (key, count, window_start) VALUES (?, 1, ?) ON CONFLICT(key) DO UPDATE SET count = 1, window_start = ?')
      .bind(key, now, now)
      .run()
    return true
  }
  if (row.count >= maxRequests) return false
  await db.prepare('UPDATE rate_limits SET count = count + 1 WHERE key = ?').bind(key).run()
  return true
}

async function logAudit(
  db: D1Database,
  user: SessionUser | null,
  action: string,
  entityType: string,
  entityId: string | null,
  details?: unknown
): Promise<void> {
  await db
    .prepare(
      'INSERT INTO audit_logs (user_id, user_email, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .bind(
      user?.id ?? null,
      user?.email ?? null,
      action,
      entityType,
      entityId,
      details ? JSON.stringify(details) : null
    )
    .run()
}

async function getSessionUser(request: Request, db: D1Database): Promise<SessionUser | null> {
  const cookies = parseCookies(request.headers.get('Cookie'))
  const token = cookies[SESSION_COOKIE]
  if (!token) return null
  const tokenHash = await sha256Hex(token)
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.active
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.active = 1`
    )
    .bind(tokenHash)
    .first<SessionUser>()
  return row ?? null
}

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin')
  if (!origin) return {}
  if (isSameOriginAllowed(origin, request.url, env.ALLOWED_ORIGINS, env.SITE_URL)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    }
  }
  return {}
}

function buildCookieString(value: string, maxAge: number, requestUrl: string): string {
  const isHttps = requestUrl.startsWith('https://')
  const secureFlag = isHttps ? '; Secure' : ''
  return `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax${secureFlag}; Max-Age=${maxAge}`
}

async function queryOptional<T, F = T>(fn: () => Promise<T>, fallback: F): Promise<T | F> {
  try {
    return await fn()
  } catch {
    return fallback
  }
}

async function buildSitemapXml(siteUrl: string, db: D1Database): Promise<string> {
  const base = siteUrl.replace(/\/+$/, '')
  const paths: { path: string; priority: string; freq: string; lastmod?: string }[] = [
    { path: '/', priority: '1.0', freq: 'weekly' },
    { path: '/tours', priority: '0.9', freq: 'weekly' },
    { path: '/cars', priority: '0.8', freq: 'weekly' },
    { path: '/about', priority: '0.7', freq: 'monthly' },
    { path: '/faq', priority: '0.7', freq: 'monthly' },
    { path: '/destinations', priority: '0.8', freq: 'weekly' },
    { path: '/blog', priority: '0.8', freq: 'weekly' },
    { path: '/gallery', priority: '0.7', freq: 'monthly' },
    { path: '/reviews', priority: '0.7', freq: 'weekly' },
    { path: '/contact', priority: '0.7', freq: 'monthly' },
    { path: '/privacy', priority: '0.4', freq: 'yearly' },
    { path: '/terms', priority: '0.4', freq: 'yearly' },
    { path: '/cancellation', priority: '0.4', freq: 'yearly' },
    { path: '/payment', priority: '0.4', freq: 'yearly' },
    { path: '/refund', priority: '0.4', freq: 'yearly' },
    { path: '/booking-policy', priority: '0.4', freq: 'yearly' },
  ]

  const tourRows = await queryOptional(
    () =>
      db
        .prepare('SELECT slug, updated_at FROM tours WHERE active = 1 ORDER BY sort_order ASC')
        .all<{ slug: string; updated_at?: string }>(),
    { results: [] as { slug: string; updated_at?: string }[] }
  )
  if ((tourRows.results ?? []).length > 0) {
    for (const t of tourRows.results ?? []) {
      const lm = t.updated_at ? String(t.updated_at).slice(0, 10) : undefined
      paths.push({ path: `/tours/${t.slug}`, priority: '0.9', freq: 'weekly', lastmod: lm })
    }
  } else {
    for (const slug of [
      'da-nang-city-tour',
      'ba-na-hills-day-tour',
      'da-nang-hue-hai-van-pass',
      'hoi-an-ancient-town-tour',
      'my-son-sanctuary-tour',
      'central-vietnam-combo-tour',
      'customized-central-vietnam-tour',
    ]) {
      paths.push({ path: `/tours/${slug}`, priority: '0.9', freq: 'weekly' })
    }
  }

  const blogRows = await queryOptional(
    () =>
      db
        .prepare('SELECT slug, updated_at, published_at FROM blogs WHERE published = 1 ORDER BY published_at DESC')
        .all<{ slug: string; updated_at?: string; published_at?: string }>(),
    { results: [] as { slug: string; updated_at?: string; published_at?: string }[] }
  )
  for (const b of blogRows.results ?? []) {
    const lm = b.updated_at ? String(b.updated_at).slice(0, 10) : b.published_at ? String(b.published_at).slice(0, 10) : undefined
    paths.push({ path: `/blog/${b.slug}`, priority: '0.7', freq: 'monthly', lastmod: lm })
  }

  const urls = paths
    .map(p => {
      const lmTag = p.lastmod ? `\n    <lastmod>${escapeXml(p.lastmod)}</lastmod>` : ''
      return `  <url>\n    <loc>${escapeXml(`${base}${p.path}`)}</loc>${lmTag}\n    <changefreq>${p.freq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
    })
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

function mapBookingRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    bookingCode: String(r.booking_code),
    customerId: String(r.customer_id),
    serviceType: String(r.service_type),
    tourId: r.tour_id ? String(r.tour_id) : undefined,
    tourName: String(r.tour_name),
    travelDate: r.travel_date ? String(r.travel_date) : undefined,
    adults: Number(r.adults ?? 1),
    children: Number(r.children ?? 0),
    vehicleType: String(r.vehicle_type),
    pickupLocation: r.pickup_location ? String(r.pickup_location) : undefined,
    dropoffLocation: r.dropoff_location ? String(r.dropoff_location) : undefined,
    flightNumber: r.flight_number ? String(r.flight_number) : undefined,
    arrivalTime: r.arrival_time ? String(r.arrival_time) : undefined,
    luggageCount: r.luggage_count !== null && r.luggage_count !== undefined ? Number(r.luggage_count) : undefined,
    optionalServices: safeJsonParse<string[]>(r.optional_services_json, []),
    customerName: String(r.customer_name),
    customerEmail: r.customer_email ? String(r.customer_email) : undefined,
    customerPhone: String(r.customer_phone),
    customerCountry: r.customer_country ? String(r.customer_country) : undefined,
    budget: r.budget ? String(r.budget) : undefined,
    notes: r.notes ? String(r.notes) : undefined,
    currency: r.currency === 'VND' ? 'VND' : 'USD',
    priceMode: r.price_mode === 'fixed' ? 'fixed' : 'contact',
    estimatedTotalUsd: r.estimated_total_usd !== null && r.estimated_total_usd !== undefined ? Number(r.estimated_total_usd) : null,
    quotedTotalUsd: r.quoted_total_usd !== null && r.quoted_total_usd !== undefined ? Number(r.quoted_total_usd) : null,
    status: String(r.status),
    assignedTo: r.assigned_to ? String(r.assigned_to) : null,
    internalNotes: r.internal_notes ? String(r.internal_notes) : null,
    lang: r.lang === 'vi' ? 'vi' : 'en',
    attribution: safeJsonParse<Record<string, string> | null>(r.attribution_json, null),
    archivedAt: r.archived_at ? String(r.archived_at) : null,
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  }
}

async function findMatchingCustomer(
  db: D1Database,
  phone: string,
  email: string | null
): Promise<{ id: string } | null> {
  const digits = normalizePhoneDigits(phone)
  if (email) {
    const byEmail = await db.prepare('SELECT id FROM customers WHERE lower(email) = ? LIMIT 1').bind(email).first<{ id: string }>()
    if (byEmail) return byEmail
  }
  const byExact = await db.prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1').bind(phone).first<{ id: string }>()
  if (byExact) return byExact
  if (digits.length >= 8) {
    const tail = digits.slice(-9)
    const rows = await db.prepare('SELECT id, phone FROM customers ORDER BY updated_at DESC LIMIT 200').all<{ id: string; phone: string }>()
    for (const c of rows.results ?? []) {
      const cd = normalizePhoneDigits(c.phone)
      if (cd === digits || (cd.length >= 9 && cd.slice(-9) === tail)) return { id: c.id }
    }
  }
  return null
}

async function sendOptionalWebhook(env: Env, payload: unknown): Promise<void> {
  const hook = (env.WEBHOOK_URL || '').trim()
  if (!hook) return
  try {
    await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch {
    // Non-fatal notification failure
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const siteUrl = (env.SITE_URL || url.origin).replace(/\/+$/, '')

    if (path === '/robots.txt') {
      return new Response(
        `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /login\nDisallow: /dang-nhap\nDisallow: /track-booking\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`,
        {
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
        }
      )
    }

    if (path === '/sitemap.xml') {
      const xml = await buildSitemapXml(siteUrl, env.DB)
      return new Response(xml, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      })
    }

    // 301 SEO redirects when tour, blog, or destination slug changes
    if (request.method === 'GET') {
      const redirectMap: { prefix: string; entityType: string }[] = [
        { prefix: '/tours/', entityType: 'tour' },
        { prefix: '/blog/', entityType: 'blog' },
        { prefix: '/destinations/', entityType: 'destination' },
      ]
      for (const rule of redirectMap) {
        if (path.startsWith(rule.prefix)) {
          const slug = path.slice(rule.prefix.length).replace(/\/+$/, '')
          if (slug) {
            const redirect = await queryOptional(
              () =>
                env.DB.prepare('SELECT new_slug FROM slug_redirects WHERE entity_type = ? AND old_slug = ? LIMIT 1')
                  .bind(rule.entityType, slug)
                  .first<{ new_slug: string }>(),
              null
            )
            if (redirect?.new_slug && redirect.new_slug !== slug) {
              return Response.redirect(`${siteUrl}${rule.prefix}${redirect.new_slug}`, 301)
            }
          }
          break
        }
      }
    }

    // Legacy /api/media/* compatibility: redirect to ImageKit CDN URL if mapped in D1
    if (path.startsWith('/api/media/') && request.method === 'GET') {
      const safeKey = sanitizeMediaKey(path.slice('/api/media/'.length))
      if (!safeKey) return jsonResponse({ error: 'Invalid media path' }, 400)
      const row = await queryOptional(
        () =>
          env.DB.prepare('SELECT r2_key AS key, url FROM media_assets WHERE r2_key = ? LIMIT 1')
            .bind(safeKey)
            .first<{ key: string; url?: string | null }>(),
        null
      )
      if (!row) return new Response('Not found', { status: 404 })
      const resolved = resolveMediaUrl(row, env.IMAGEKIT_URL_ENDPOINT)
      if (isSafeImageUrl(resolved)) {
        return Response.redirect(resolved, 302)
      }
      return jsonResponse({ error: 'Media asset is now hosted on ImageKit and has no CDN URL yet.' }, 404)
    }

    if (!path.startsWith('/api/')) {
      const assetRes = await env.ASSETS.fetch(request)
      const contentType = assetRes.headers.get('content-type') || ''
      if (contentType.includes('text/html') && url.origin) {
        const html = await assetRes.text()
        let rewritten = html
          .replaceAll('https://dadexplore.xuanthang.io.vn', url.origin)
          .replaceAll('https://dadexplore.com/', `${url.origin}/`)
        const headers = new Headers(assetRes.headers)
        headers.set('content-type', 'text/html; charset=utf-8')
        headers.set('cache-control', 'public, max-age=0, must-revalidate')
        headers.delete('content-length')
        headers.delete('content-encoding')
        return new Response(rewritten, { status: assetRes.status, headers })
      }
      return assetRes
    }

    const cors = getCorsHeaders(request, env)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown'

    // CSRF / Same-Origin protection for cookie-authenticated and sensitive mutations
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)
    if (
      isMutation &&
      (path.startsWith('/api/admin/') ||
        path === '/api/auth/logout' ||
        path === '/api/auth/login' ||
        path === '/api/bookings/lookup/action')
    ) {
      const origin = request.headers.get('Origin')
      const referer = request.headers.get('Referer')
      if (!isSafeOriginForMutation(origin, referer, request.url, env.ALLOWED_ORIGINS, env.SITE_URL)) {
        return jsonResponse({ error: 'Cross-origin request blocked' }, 403, cors)
      }
    }

    try {
      // ------------------------------------------------------------------
      // PUBLIC: PRICING OVERRIDES
      // ------------------------------------------------------------------
      if (path === '/api/public/pricing' && request.method === 'GET') {
        const rows = await env.DB.prepare('SELECT * FROM pricing_rules').all<Record<string, unknown>>()
        const overrides: Record<string, unknown> = {}
        for (const r of rows.results ?? []) {
          overrides[`${r.entity_type}:${r.entity_id}`] = {
            mode: r.pricing_mode,
            unit: r.unit,
            amountUsd: r.amount_usd ?? undefined,
            originalAmountUsd: r.original_amount_usd ?? undefined,
            overrideVnd: r.override_vnd ?? undefined,
            childMultiplier: r.child_multiplier ?? 1,
            weekendSurchargePct: r.weekend_surcharge_pct ?? 0,
            holidaySurchargePct: r.holiday_surcharge_pct ?? 0,
            needsConfirmation: Boolean(r.needs_confirmation),
            noteEn: r.note_en ?? undefined,
            noteVi: r.note_vi ?? undefined,
          }
        }
        return jsonResponse({ overrides }, 200, cors)
      }

      // ------------------------------------------------------------------
      // PUBLIC: BOOTSTRAP (settings, pricing, tours, vehicles, destinations, blogs, press, faqs, reviews)
      // ------------------------------------------------------------------
      if (path === '/api/public/bootstrap' && request.method === 'GET') {
        const [
          settingsRows,
          faqRows,
          reviewRows,
          tourRows,
          vehicleRows,
          destRows,
          blogRows,
          pressRows,
          priceRows,
          tourTotal,
          vehTotal,
          destTotal,
          faqTotal,
          revTotal,
        ] = await Promise.all([
          env.DB.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>(),
          env.DB.prepare('SELECT id, topic, q_en, q_vi, a_en, a_vi FROM faqs WHERE published = 1 ORDER BY sort_order ASC').all<Record<string, unknown>>(),
          env.DB.prepare('SELECT * FROM reviews WHERE published = 1 ORDER BY is_highlight DESC, created_at DESC').all<Record<string, unknown>>().catch(() =>
            env.DB.prepare('SELECT id, name, country, category, text_en, text_vi, is_sample FROM reviews WHERE published = 1 ORDER BY created_at DESC').all<Record<string, unknown>>()
          ),
          queryOptional(() => env.DB.prepare('SELECT * FROM tours WHERE active = 1 ORDER BY sort_order ASC, created_at ASC').all<Record<string, unknown>>(), { results: [] as Record<string, unknown>[] }),
          queryOptional(() => env.DB.prepare('SELECT * FROM vehicles WHERE active = 1 ORDER BY sort_order ASC, seats ASC').all<Record<string, unknown>>(), { results: [] as Record<string, unknown>[] }),
          queryOptional(() => env.DB.prepare('SELECT * FROM destinations WHERE published = 1 ORDER BY sort_order ASC').all<Record<string, unknown>>(), { results: [] as Record<string, unknown>[] }),
          queryOptional(() => env.DB.prepare('SELECT * FROM blogs WHERE published = 1 ORDER BY published_at DESC, created_at DESC').all<Record<string, unknown>>(), { results: [] as Record<string, unknown>[] }),
          queryOptional(() => env.DB.prepare('SELECT * FROM press_media WHERE published = 1 ORDER BY sort_order ASC').all<Record<string, unknown>>(), { results: [] as Record<string, unknown>[] }),
          queryOptional(() => env.DB.prepare('SELECT * FROM pricing_rules').all<Record<string, unknown>>(), { results: [] as Record<string, unknown>[] }),
          queryOptional(() => env.DB.prepare('SELECT COUNT(*) AS cnt FROM tours').first<{ cnt: number }>(), { cnt: 0 }),
          queryOptional(() => env.DB.prepare('SELECT COUNT(*) AS cnt FROM vehicles').first<{ cnt: number }>(), { cnt: 0 }),
          queryOptional(() => env.DB.prepare('SELECT COUNT(*) AS cnt FROM destinations').first<{ cnt: number }>(), { cnt: 0 }),
          queryOptional(() => env.DB.prepare('SELECT COUNT(*) AS cnt FROM faqs').first<{ cnt: number }>(), { cnt: 0 }),
          queryOptional(() => env.DB.prepare('SELECT COUNT(*) AS cnt FROM reviews').first<{ cnt: number }>(), { cnt: 0 }),
        ])

        const settings: Record<string, string> = {}
        for (const r of settingsRows.results ?? []) settings[r.key] = r.value
        const pricingOverrides: Record<string, unknown> = {}
        for (const r of priceRows.results ?? []) {
          pricingOverrides[`${r.entity_type}:${r.entity_id}`] = {
            mode: r.pricing_mode,
            unit: r.unit,
            amountUsd: r.amount_usd ?? undefined,
            originalAmountUsd: r.original_amount_usd ?? undefined,
            overrideVnd: r.override_vnd ?? undefined,
            childMultiplier: r.child_multiplier ?? 1,
            weekendSurchargePct: r.weekend_surcharge_pct ?? 0,
            holidaySurchargePct: r.holiday_surcharge_pct ?? 0,
            needsConfirmation: Boolean(r.needs_confirmation),
            noteEn: r.note_en ?? undefined,
            noteVi: r.note_vi ?? undefined,
          }
        }

        return jsonResponse(
          {
            settings,
            pricingOverrides,
            initialized: {
              tours: Number(tourTotal?.cnt ?? 0) > 0,
              vehicles: Number(vehTotal?.cnt ?? 0) > 0,
              destinations: Number(destTotal?.cnt ?? 0) > 0,
              faqs: Number(faqTotal?.cnt ?? 0) > 0,
              reviews: Number(revTotal?.cnt ?? 0) > 0,
            },
            tours: (tourRows.results ?? []).map(mapTourRow),
            vehicles: (vehicleRows.results ?? []).map(mapVehicleRow),
            destinations: (destRows.results ?? []).map(mapDestinationRow),
            blogs: (blogRows.results ?? []).map(mapBlogRow),
            pressMedia: (pressRows.results ?? []).map(mapPressRow),
            faqs: (faqRows.results ?? []).map(f => ({
              id: f.id,
              topic: f.topic,
              qEn: f.q_en,
              qVi: f.q_vi,
              aEn: f.a_en,
              aVi: f.a_vi,
            })),
            reviews: (reviewRows.results ?? [])
              .filter(r => !Boolean(r.is_sample) && !String(r.id ?? '').startsWith('sample-'))
              .map(r => ({
                id: r.id,
                name: r.name,
                country: r.country,
                category: r.category,
                text: r.text_en,
                textVi: r.text_vi,
                isSample: false,
                rating: Number(r.rating) >= 1 && Number(r.rating) <= 5 ? Number(r.rating) : 5,
                imageUrl: typeof r.image_url === 'string' && r.image_url.trim() ? r.image_url : undefined,
                isHighlight: Boolean(r.is_highlight),
                channel: typeof r.channel === 'string' && r.channel.trim() ? r.channel : undefined,
                sourceLang: typeof r.source_lang === 'string' && r.source_lang.trim() ? r.source_lang : undefined,
              })),
          },
          200,
          cors
        )
      }

      // ------------------------------------------------------------------
      // PUBLIC: FIRST-PARTY PRIVACY-SAFE ANALYTICS TRACKING (NO RAW IP / PII)
      // ------------------------------------------------------------------
      if (path === '/api/public/track' && request.method === 'POST') {
        const ua = (request.headers.get('User-Agent') || '').toLowerCase()
        if (/bot|crawl|spider|slurp|bingpreview|lighthouse|headlesschrome|prerender/.test(ua)) {
          return jsonResponse({ ok: true, skipped: 'bot' }, 200, cors)
        }
        const ok = await checkRateLimit(env.DB, `track:${clientIp}`, 60, 60)
        if (!ok) return jsonResponse({ ok: false, error: 'Rate limit exceeded' }, 429, cors)

        const body = await readJsonLimited<{
          eventType?: string
          path?: string
          label?: string
          visitorId?: string
          device?: string
          referrer?: string
          utmSource?: string
          utmMedium?: string
          utmCampaign?: string
          lang?: string
        }>(request, 8_000)
        if (!body) return jsonResponse({ error: 'Invalid payload' }, 400, cors)

        const allowedEvents = new Set(['page_view', 'view_tour', 'contact_whatsapp', 'generate_lead', 'newsletter_signup'])
        const eventType = typeof body.eventType === 'string' && allowedEvents.has(body.eventType) ? body.eventType : 'page_view'

        const rawPath = String(body.path || '/').split('?')[0].split('#')[0].trim()
        const safePath = (rawPath.startsWith('/') ? rawPath : `/${rawPath}`).slice(0, 180) || '/'
        if (safePath.startsWith('/admin') || safePath.startsWith('/login') || safePath.startsWith('/dang-nhap')) {
          return jsonResponse({ ok: true, skipped: 'internal' }, 200, cors)
        }

        const rawVisitor = typeof body.visitorId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(body.visitorId)
          ? body.visitorId
          : `${clientIp}|${ua.slice(0, 48)}`
        const visitorHash = (await sha256Hex(`dad-visit:${rawVisitor}`)).slice(0, 32)

        const device = body.device === 'mobile' || body.device === 'tablet' || body.device === 'desktop'
          ? body.device
          : /ipad|tablet/.test(ua)
            ? 'tablet'
            : /mobi|android|iphone/.test(ua)
              ? 'mobile'
              : 'desktop'

        const cfCountry = (request.headers.get('CF-IPCountry') || '').toUpperCase()
        const country = /^[A-Z]{2}$/.test(cfCountry) ? cfCountry : 'UNKNOWN'

        let referrerHost = 'direct'
        if (typeof body.referrer === 'string' && body.referrer.trim()) {
          try {
            const refUrl = new URL(body.referrer.trim())
            const ownHost = url.hostname.toLowerCase()
            const h = refUrl.hostname.toLowerCase().replace(/^www\./, '')
            if (h && h !== ownHost.replace(/^www\./, '')) {
              referrerHost = h.slice(0, 80)
            }
          } catch {
            referrerHost = 'direct'
          }
        }

        const cleanTag = (v: unknown, maxLen: number) => {
          if (typeof v !== 'string') return null
          const s = v.trim().slice(0, maxLen)
          return s || null
        }

        const label = cleanTag(body.label, 120)
        const utmSource = cleanTag(body.utmSource, 60)
        const utmMedium = cleanTag(body.utmMedium, 60)
        const utmCampaign = cleanTag(body.utmCampaign, 80)
        const lang = body.lang === 'vi' ? 'vi' : 'en'

        await queryOptional(
          () =>
            env.DB.prepare(
              `INSERT INTO site_visits (
                event_type, path, label, visitor_hash, device, country,
                referrer_host, utm_source, utm_medium, utm_campaign, lang
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
              .bind(eventType, safePath, label, visitorHash, device, country, referrerHost, utmSource, utmMedium, utmCampaign, lang)
              .run(),
          null
        )

        return jsonResponse({ ok: true }, 201, cors)
      }

      // ------------------------------------------------------------------
      // PUBLIC: AGGREGATE NON-PII VISIT COUNTERS (FOR HOMEPAGE / FOOTER)
      // ------------------------------------------------------------------
      if (path === '/api/public/stats' && request.method === 'GET') {
        const [totals, onlineRow, offsetRow] = await Promise.all([
          queryOptional(
            () =>
              env.DB.prepare(`
                SELECT
                  SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) AS totalVisits,
                  SUM(CASE WHEN event_type = 'page_view' AND date(created_at) = date('now') THEN 1 ELSE 0 END) AS todayVisits,
                  SUM(CASE WHEN event_type = 'page_view' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now') THEN 1 ELSE 0 END) AS monthVisits,
                  COUNT(DISTINCT CASE WHEN event_type = 'page_view' THEN visitor_hash END) AS uniqueVisitors
                FROM site_visits
              `).first<{
                totalVisits: number | null
                todayVisits: number | null
                monthVisits: number | null
                uniqueVisitors: number | null
              }>(),
            null
          ),
          queryOptional(
            () =>
              env.DB.prepare(
                "SELECT COUNT(DISTINCT visitor_hash) AS cnt FROM site_visits WHERE created_at >= datetime('now', '-5 minutes')"
              ).first<{ cnt: number }>(),
            { cnt: 0 }
          ),
          queryOptional(
            () =>
              env.DB.prepare("SELECT value FROM site_settings WHERE key = 'visit_count_offset' LIMIT 1").first<{
                value: string
              }>(),
            null
          ),
        ])

        const offsetParsed = Math.max(0, Math.floor(Number(offsetRow?.value || 0) || 0))
        const totalVisits = Number(totals?.totalVisits ?? 0) + offsetParsed
        const todayVisits = Number(totals?.todayVisits ?? 0)
        const monthVisits = Number(totals?.monthVisits ?? 0)
        const uniqueVisitors = Number(totals?.uniqueVisitors ?? 0)
        const onlineNow = Math.max(1, Number(onlineRow?.cnt ?? 0))

        return jsonResponse(
          { totalVisits, todayVisits, monthVisits, uniqueVisitors, onlineNow },
          200,
          { ...cors, 'Cache-Control': 'public, max-age=30' }
        )
      }

      // ------------------------------------------------------------------
      // PUBLIC: CREATE BOOKING (idempotent, attribution persisted, normalized dedup)
      // ------------------------------------------------------------------
      if (path === '/api/bookings' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `booking:${clientIp}`, 20, 600)
        if (!ok) return jsonResponse({ error: 'Too many requests. Please try again shortly.' }, 429, cors)

        const body = await readJsonLimited<Record<string, unknown>>(request, 64_000)
        if (!body) return jsonResponse({ error: 'Invalid or oversized request body' }, 400, cors)

        const customerName = String(body.customerName || '').trim().slice(0, 120)
        const rawCustomerPhone = String(body.customerPhone || '').trim()
        const customerPhone = normalizePhone(rawCustomerPhone).slice(0, 40)
        const tourName = String(body.tourName || '').trim().slice(0, 200)
        const customerEmail = normalizeEmail(body.customerEmail)
        if (!customerName || !rawCustomerPhone || !tourName) {
          return jsonResponse({ error: 'customerName, customerPhone, and tourName are required' }, 400, cors)
        }
        if (customerEmail && !isValidEmail(customerEmail)) {
          return jsonResponse({ error: 'Invalid email address format' }, 400, cors)
        }
        const isEmailOnlyContactInquiry =
          Boolean(customerEmail && isValidEmail(customerEmail)) &&
          (rawCustomerPhone.toLowerCase() === customerEmail || rawCustomerPhone === '-')
        if (!isEmailOnlyContactInquiry && !isValidPhone(rawCustomerPhone)) {
          return jsonResponse({ error: 'Invalid phone number format' }, 400, cors)
        }

        // Idempotency check to prevent duplicate submissions
        const idempotencyKey = body.idempotencyKey ? String(body.idempotencyKey).trim().slice(0, 80) : null
        if (idempotencyKey) {
          const dup = await queryOptional(
            () =>
              env.DB.prepare('SELECT id, booking_code AS bookingCode, status FROM bookings WHERE idempotency_key = ? LIMIT 1')
                .bind(idempotencyKey)
                .first<{ id: string; bookingCode: string; status: string }>(),
            null
          )
          if (dup) {
            return jsonResponse({ id: dup.id, bookingCode: dup.bookingCode, status: dup.status, deduplicated: true }, 200, cors)
          }
        }

        const serviceType = ['tour', 'private_car', 'airport_transfer', 'custom'].includes(String(body.serviceType))
          ? String(body.serviceType)
          : 'custom'

        const existingCust = await findMatchingCustomer(env.DB, customerPhone, customerEmail)
        const customerId = existingCust?.id ?? `cust-${crypto.randomUUID().slice(0, 12)}`
        if (!existingCust) {
          await env.DB.prepare(
            'INSERT INTO customers (id, name, email, phone, country, segment) VALUES (?, ?, ?, ?, ?, ?)'
          )
            .bind(
              customerId,
              customerName,
              customerEmail,
              customerPhone,
              body.customerCountry ? String(body.customerCountry).trim().slice(0, 80) : null,
              'lead'
            )
            .run()
        } else {
          await env.DB.prepare(
            "UPDATE customers SET name = ?, email = COALESCE(email, ?), updated_at = datetime('now') WHERE id = ?"
          )
            .bind(customerName, customerEmail, customerId)
            .run()
        }

        const bookingId = crypto.randomUUID()
        const bookingCode = generateBookingCode()
        const priceMode = body.priceMode === 'fixed' ? 'fixed' : 'contact'
        const estimatedTotal =
          priceMode === 'fixed' && typeof body.estimatedTotalUsd === 'number' && Number.isFinite(body.estimatedTotalUsd)
            ? Math.max(0, body.estimatedTotalUsd)
            : null
        const attributionJson =
          body.attribution && typeof body.attribution === 'object'
            ? JSON.stringify(body.attribution).slice(0, 2000)
            : null
        const attrInfo = extractAttributionSource(attributionJson)

        const insertWithAttr = env.DB.prepare(
          `INSERT INTO bookings (
            id, booking_code, customer_id, service_type, tour_id, tour_name, travel_date,
            adults, children, vehicle_type, pickup_location, dropoff_location,
            flight_number, arrival_time, luggage_count, optional_services_json,
            customer_name, customer_email, customer_phone, customer_country,
            budget, notes, currency, price_mode, estimated_total_usd, status, lang,
            attribution_json, idempotency_key
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new_inquiry', ?, ?, ?)`
        ).bind(
          bookingId,
          bookingCode,
          customerId,
          serviceType,
          body.tourId ? String(body.tourId).slice(0, 80) : null,
          tourName,
          body.travelDate ? String(body.travelDate).slice(0, 20) : null,
          Math.max(1, Math.min(100, Number(body.adults) || 1)),
          Math.max(0, Math.min(100, Number(body.children) || 0)),
          String(body.vehicleType || '4 seats').slice(0, 40),
          body.pickupLocation ? String(body.pickupLocation).trim().slice(0, 240) : null,
          body.dropoffLocation ? String(body.dropoffLocation).trim().slice(0, 240) : null,
          body.flightNumber ? String(body.flightNumber).trim().slice(0, 40) : null,
          body.arrivalTime ? String(body.arrivalTime).trim().slice(0, 40) : null,
          body.luggageCount !== undefined && body.luggageCount !== null ? Math.max(0, Number(body.luggageCount) || 0) : null,
          JSON.stringify(Array.isArray(body.optionalServices) ? body.optionalServices.slice(0, 20) : []),
          customerName,
          customerEmail,
          customerPhone,
          body.customerCountry ? String(body.customerCountry).trim().slice(0, 80) : null,
          body.budget ? String(body.budget).trim().slice(0, 80) : null,
          body.notes ? String(body.notes).trim().slice(0, 1500) : null,
          body.currency === 'VND' ? 'VND' : 'USD',
          priceMode,
          estimatedTotal,
          body.lang === 'vi' ? 'vi' : 'en',
          attributionJson,
          idempotencyKey
        )

        const historyNote =
          attrInfo.source !== 'direct / organic'
            ? `Submitted via website (${attrInfo.source}${attrInfo.campaign ? ` / ${attrInfo.campaign}` : ''})`
            : 'Submitted via website booking engine'

        try {
          await env.DB.batch([
            insertWithAttr,
            env.DB.prepare(
              'INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, NULL, ?, ?, ?)'
            ).bind(bookingId, 'new_inquiry', 'website', historyNote),
          ])
        } catch (err) {
          const msg = String(err instanceof Error ? err.message : err ?? '').toLowerCase()
          if (idempotencyKey && msg.includes('unique constraint failed')) {
            const dup = await env.DB.prepare('SELECT id, booking_code AS bookingCode, status FROM bookings WHERE idempotency_key = ? LIMIT 1')
              .bind(idempotencyKey)
              .first<{ id: string; bookingCode: string; status: string }>()
            if (dup) {
              return jsonResponse({ id: dup.id, bookingCode: dup.bookingCode, status: dup.status, deduplicated: true }, 200, cors)
            }
          }
          throw err
        }

        await sendOptionalWebhook(env, {
          event: 'new_booking',
          bookingCode,
          tourName,
          customerName,
          serviceType,
          source: attrInfo.source,
        })

        return jsonResponse({ id: bookingId, bookingCode, status: 'new_inquiry' }, 201, cors)
      }

      // ------------------------------------------------------------------
      // PUBLIC: SECURE CUSTOMER BOOKING LOOKUP (bookingCode + email OR phone)
      // ------------------------------------------------------------------
      if (path === '/api/bookings/lookup' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `lookup:${clientIp}`, 15, 600)
        if (!ok) return jsonResponse({ error: 'Too many lookup attempts. Please wait 10 minutes.' }, 429, cors)

        const body = await readJsonLimited<{ bookingCode?: string; contact?: string }>(request, 10_000)
        const bookingCode = String(body?.bookingCode || '').trim().toUpperCase()
        const contact = String(body?.contact || '').trim()
        if (!bookingCode || !contact) {
          return jsonResponse({ error: 'Booking code and matching email or phone are required.' }, 400, cors)
        }

        const row = await env.DB.prepare('SELECT * FROM bookings WHERE UPPER(booking_code) = ? AND archived_at IS NULL LIMIT 1')
          .bind(bookingCode)
          .first<Record<string, unknown>>()
        if (!row) return jsonResponse({ error: 'No booking found matching those details.' }, 404, cors)

        const emailMatch =
          row.customer_email && contact.toLowerCase() === String(row.customer_email).toLowerCase()
        const inputDigits = normalizePhoneDigits(contact)
        const storedDigits = normalizePhoneDigits(String(row.customer_phone || ''))
        const phoneMatch =
          inputDigits.length >= 6 &&
          storedDigits.length >= 6 &&
          (inputDigits === storedDigits || storedDigits.endsWith(inputDigits.slice(-8)))

        if (!emailMatch && !phoneMatch) {
          return jsonResponse({ error: 'No booking found matching those details.' }, 404, cors)
        }

        const [historyRows, quoteRows] = await Promise.all([
          env.DB.prepare(
            'SELECT old_status AS oldStatus, new_status AS newStatus, note, created_at AS createdAt FROM booking_status_history WHERE booking_id = ? ORDER BY id DESC LIMIT 30'
          )
            .bind(String(row.id))
            .all(),
          queryOptional(
            () =>
              env.DB.prepare('SELECT * FROM quotations WHERE booking_id = ? ORDER BY version DESC, created_at DESC LIMIT 10')
                .bind(String(row.id))
                .all<Record<string, unknown>>(),
            { results: [] as Record<string, unknown>[] }
          ),
        ])

        // Only expose customer-safe subset (NEVER internalNotes or assignedTo email)
        return jsonResponse(
          {
            booking: {
              bookingCode: row.booking_code,
              status: row.status,
              serviceType: row.service_type,
              tourName: row.tour_name,
              travelDate: row.travel_date,
              adults: row.adults,
              children: row.children,
              vehicleType: row.vehicle_type,
              pickupLocation: row.pickup_location,
              dropoffLocation: row.dropoff_location,
              optionalServices: safeJsonParse(row.optional_services_json, []),
              customerName: row.customer_name,
              currency: row.currency,
              priceMode: row.price_mode,
              estimatedTotalUsd: row.estimated_total_usd,
              quotedTotalUsd: row.quoted_total_usd,
              notes: row.notes,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
            },
            statusHistory: historyRows.results ?? [],
            quotations: (quoteRows.results ?? [])
              .map(mapQuotationRow)
              .filter(q => q.status !== 'draft'),
          },
          200,
          cors
        )
      }

      // Customer action on looked-up booking (accept/reject quote, request edit/cancel)
      if (path === '/api/bookings/lookup/action' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `lookup-act:${clientIp}`, 10, 600)
        if (!ok) return jsonResponse({ error: 'Too many requests. Please try again later.' }, 429, cors)

        const body = await readJsonLimited<{
          bookingCode?: string
          contact?: string
          action?: 'accept_quote' | 'reject_quote' | 'request_change' | 'request_cancel'
          message?: string
        }>(request, 20_000)

        const bookingCode = String(body?.bookingCode || '').trim().toUpperCase()
        const contact = String(body?.contact || '').trim()
        const action = body?.action
        const message = String(body?.message || '').trim().slice(0, 600)
        if (!bookingCode || !contact || !action) {
          return jsonResponse({ error: 'Missing required fields.' }, 400, cors)
        }

        const row = await env.DB.prepare('SELECT id, status, customer_email, customer_phone FROM bookings WHERE UPPER(booking_code) = ? AND archived_at IS NULL LIMIT 1')
          .bind(bookingCode)
          .first<{ id: string; status: string; customer_email: string | null; customer_phone: string }>()
        if (!row) return jsonResponse({ error: 'Verification failed.' }, 404, cors)

        const emailMatch = row.customer_email && contact.toLowerCase() === row.customer_email.toLowerCase()
        const inputDigits = normalizePhoneDigits(contact)
        const storedDigits = normalizePhoneDigits(row.customer_phone)
        const phoneMatch =
          inputDigits.length >= 6 &&
          storedDigits.length >= 6 &&
          (inputDigits === storedDigits || storedDigits.endsWith(inputDigits.slice(-8)))
        if (!emailMatch && !phoneMatch) return jsonResponse({ error: 'Verification failed.' }, 404, cors)

        if (['completed', 'cancelled'].includes(row.status)) {
          return jsonResponse({ error: 'This booking can no longer be modified online.' }, 400, cors)
        }

        let nextStatus = row.status
        let note = ''
        if (action === 'accept_quote' || action === 'reject_quote') {
          const activeQuote = await env.DB.prepare(
            "SELECT id, status, valid_until FROM quotations WHERE booking_id = ? AND status = 'sent' ORDER BY version DESC, created_at DESC LIMIT 1"
          )
            .bind(row.id)
            .first<{ id: string; status: string; valid_until: string | null }>()

          if (!activeQuote) {
            const alreadyAccepted = await env.DB.prepare(
              "SELECT id FROM quotations WHERE booking_id = ? AND status = 'accepted' LIMIT 1"
            )
              .bind(row.id)
              .first()
            if (action === 'accept_quote' && alreadyAccepted) {
              return jsonResponse({ error: 'This quotation has already been accepted.' }, 409, cors)
            }
            return jsonResponse({ error: 'No active sent quotation is available for this booking.' }, 400, cors)
          }

          if (action === 'accept_quote' && activeQuote.valid_until) {
            const today = new Date().toISOString().slice(0, 10)
            if (String(activeQuote.valid_until).slice(0, 10) < today) {
              await env.DB.prepare("UPDATE quotations SET status = 'expired', updated_at = datetime('now') WHERE id = ?")
                .bind(activeQuote.id)
                .run()
              return jsonResponse({ error: 'This quotation has expired. Please request a revised quote.' }, 400, cors)
            }
          }

          if (action === 'accept_quote') {
            nextStatus = 'confirmed'
            note = message ? `Customer accepted quotation: ${message}` : 'Customer accepted quotation online.'
            await env.DB.prepare("UPDATE quotations SET status = 'accepted', responded_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
              .bind(activeQuote.id)
              .run()
          } else {
            nextStatus = 'awaiting_confirmation'
            note = message ? `Customer requested quotation revision: ${message}` : 'Customer declined quotation online.'
            await env.DB.prepare("UPDATE quotations SET status = 'rejected', responded_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
              .bind(activeQuote.id)
              .run()
          }
        } else if (action === 'request_change') {
          nextStatus = 'pending'
          note = message ? `Customer requested change: ${message}` : 'Customer requested itinerary change.'
        } else if (action === 'request_cancel') {
          nextStatus = 'pending'
          note = message ? `Customer requested cancellation: ${message}` : 'Customer requested cancellation online.'
        } else {
          return jsonResponse({ error: 'Invalid action.' }, 400, cors)
        }

        await env.DB.batch([
          env.DB.prepare("UPDATE bookings SET status = ?, updated_at = datetime('now') WHERE id = ?").bind(nextStatus, row.id),
          env.DB.prepare('INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)').bind(
            row.id,
            row.status,
            nextStatus,
            'customer',
            note
          ),
        ])
        await logAudit(env.DB, null, `CUSTOMER_${action.toUpperCase()}`, 'booking', bookingCode, { note })
        return jsonResponse({ ok: true, status: nextStatus, note }, 200, cors)
      }

      // ------------------------------------------------------------------
      // PUBLIC: NEWSLETTER
      // ------------------------------------------------------------------
      if (path === '/api/newsletter' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `newsletter:${clientIp}`, 10, 600)
        if (!ok) return jsonResponse({ error: 'Too many requests.' }, 429, cors)
        const body = await readJsonLimited<{ email?: string; lang?: string; source?: string }>(request, 10_000)
        const email = normalizeEmail(body?.email)
        if (!email || !isValidEmail(email)) {
          return jsonResponse({ error: 'Valid email is required' }, 400, cors)
        }
        await env.DB.prepare(
          "INSERT INTO newsletter_subscribers (id, email, lang, status, source) VALUES (?, ?, ?, 'active', ?) ON CONFLICT(email) DO UPDATE SET status = 'active', lang = excluded.lang"
        )
          .bind(crypto.randomUUID(), email, body?.lang === 'vi' ? 'vi' : 'en', String(body?.source || 'footer').slice(0, 40))
          .run()
        return jsonResponse({ subscribed: true }, 201, cors)
      }

      // ------------------------------------------------------------------
      // AUTH
      // ------------------------------------------------------------------
      if (path === '/api/auth/login' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `login:${clientIp}`, 10, 600)
        if (!ok) return jsonResponse({ error: 'Too many login attempts. Wait 10 minutes.' }, 429, cors)

        const body = await readJsonLimited<{ email?: string; password?: string; rememberMe?: boolean }>(request, 10_000)
        const email = normalizeEmail(body?.email)
        const password = String(body?.password || '')
        const ttlSeconds = body?.rememberMe === true ? SESSION_REMEMBER_TTL_SECONDS : SESSION_TTL_SECONDS
        if (!email || !password) return jsonResponse({ error: 'Email and password required' }, 400, cors)

        const user = await env.DB.prepare(
          'SELECT id, email, name, role, active, password_hash FROM users WHERE lower(email) = ?'
        )
          .bind(email)
          .first<SessionUser & { password_hash: string }>()

        if (!user || !user.active || !(await verifyPassword(password, user.password_hash))) {
          await logAudit(env.DB, null, 'LOGIN_FAILED', 'session', email)
          return jsonResponse({ error: 'Invalid credentials' }, 401, cors)
        }

        const rawToken = randomToken(32)
        const tokenHash = await sha256Hex(rawToken)
        const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString().replace('T', ' ').slice(0, 19)

        await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)')
          .bind(crypto.randomUUID(), user.id, tokenHash, expiresAt)
          .run()

        await logAudit(env.DB, user, 'LOGIN', 'session', user.id)

        return jsonResponse(
          { user: { id: user.id, email: user.email, name: user.name, role: user.role, active: user.active } },
          200,
          { ...cors, 'Set-Cookie': buildCookieString(rawToken, ttlSeconds, request.url) }
        )
      }

      if (path === '/api/auth/logout' && request.method === 'POST') {
        const cookies = parseCookies(request.headers.get('Cookie'))
        const token = cookies[SESSION_COOKIE]
        if (token) {
          await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256Hex(token)).run()
        }
        return jsonResponse(
          { ok: true },
          200,
          { ...cors, 'Set-Cookie': buildCookieString('', 0, request.url) }
        )
      }

      if (path === '/api/auth/me' && request.method === 'GET') {
        const user = await getSessionUser(request, env.DB)
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401, cors)
        return jsonResponse({ user }, 200, cors)
      }

      // ------------------------------------------------------------------
      // PROTECTED ADMIN ROUTES (ALL REQUIRE AUTH + RBAC PERMISSION CHECK)
      // ------------------------------------------------------------------
      if (path.startsWith('/api/admin/')) {
        const user = await getSessionUser(request, env.DB)
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401, cors)

        const imagekit: ImageKitConfig = {
          privateKey: env.IMAGEKIT_PRIVATE_KEY,
          urlEndpoint: env.IMAGEKIT_URL_ENDPOINT,
          uploadFolder: env.IMAGEKIT_UPLOAD_FOLDER,
        }

        // Delegate extended CMS/CRM/Ops/Finance/Users/Quotations/Reports endpoints
        const delegated = await handleExtendedAdminRoutes({
          request,
          url,
          path,
          method: request.method,
          db: env.DB,
          imagekit,
          user,
          cors,
          json: (data, status = 200, extra) => jsonResponse(data, status, { ...cors, ...(extra ?? {}) }),
          readJson: maxBytes => readJsonLimited(request, maxBytes),
          audit: (action, entityType, entityId, details) => logAudit(env.DB, user, action, entityType, entityId, details),
        })
        if (delegated) return delegated

        // --- DASHBOARD ---
        if (path === '/api/admin/dashboard' && request.method === 'GET') {
          if (!hasPermission(user.role, 'dashboard:read')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const canBookings = hasPermission(user.role, 'bookings:read')
          const canFinance = hasPermission(user.role, 'finance:read')
          const canCustomers = hasPermission(user.role, 'customers:read')
          const canNewsletter = hasPermission(user.role, 'newsletter:read')
          const canAudit = hasPermission(user.role, 'audit:read')

          const [totals, popular, activities, custCnt, subCnt, attrRows, alertRows, trafficTotals, onlineTraffic, visitOffsetRow] = await Promise.all([
            canBookings || canFinance
              ? env.DB.prepare(`
                  SELECT
                    COUNT(*) AS totalBookings,
                    SUM(CASE WHEN status = 'new_inquiry' THEN 1 ELSE 0 END) AS newInquiries,
                    SUM(CASE WHEN status IN ('pending','quotation_sent','awaiting_confirmation') THEN 1 ELSE 0 END) AS pendingBookings,
                    SUM(CASE WHEN status IN ('confirmed','in_progress') THEN 1 ELSE 0 END) AS confirmedBookings,
                    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedTours,
                    SUM(CASE WHEN status IN ('cancelled','rejected') THEN 1 ELSE 0 END) AS cancelledBookings,
                    COALESCE(SUM(CASE WHEN status IN ('confirmed','in_progress','completed') THEN COALESCE(quoted_total_usd, estimated_total_usd, 0) ELSE 0 END), 0) AS revenueUsd,
                    COALESCE(SUM(CASE WHEN status IN ('new_inquiry','pending','quotation_sent','awaiting_confirmation') THEN COALESCE(quoted_total_usd, estimated_total_usd, 0) ELSE 0 END), 0) AS pipelineUsd
                  FROM bookings WHERE archived_at IS NULL
                `).first<Record<string, number>>()
              : Promise.resolve(null),
            canBookings
              ? env.DB.prepare(
                  'SELECT tour_name AS tourName, COUNT(*) AS count FROM bookings WHERE archived_at IS NULL GROUP BY tour_name ORDER BY count DESC LIMIT 6'
                ).all()
              : Promise.resolve({ results: [] }),
            canAudit
              ? env.DB.prepare(
                  'SELECT id, user_id AS userId, user_email AS userEmail, action, entity_type AS entityType, entity_id AS entityId, details, created_at AS createdAt FROM audit_logs ORDER BY id DESC LIMIT 20'
                ).all()
              : Promise.resolve({ results: [] }),
            canCustomers
              ? env.DB.prepare('SELECT COUNT(*) AS cnt FROM customers').first<{ cnt: number }>()
              : Promise.resolve({ cnt: 0 }),
            canNewsletter
              ? env.DB.prepare("SELECT COUNT(*) AS cnt FROM newsletter_subscribers WHERE status = 'active'").first<{ cnt: number }>()
              : Promise.resolve({ cnt: 0 }),
            canBookings
              ? queryOptional(
                  () => env.DB.prepare('SELECT attribution_json FROM bookings WHERE archived_at IS NULL').all<{ attribution_json: string | null }>(),
                  { results: [] as { attribution_json: string | null }[] }
                )
              : Promise.resolve({ results: [] as { attribution_json: string | null }[] }),
            canBookings
              ? env.DB.prepare(
                  "SELECT booking_code AS bookingCode, tour_name AS tourName, status, travel_date AS travelDate, created_at AS createdAt FROM bookings WHERE archived_at IS NULL AND status IN ('new_inquiry','pending','awaiting_confirmation') ORDER BY created_at ASC LIMIT 8"
                ).all()
              : Promise.resolve({ results: [] }),
            queryOptional(
              () =>
                env.DB.prepare(`
                  SELECT
                    SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) AS totalVisits,
                    SUM(CASE WHEN event_type = 'page_view' AND date(created_at) = date('now') THEN 1 ELSE 0 END) AS todayVisits,
                    SUM(CASE WHEN event_type = 'contact_whatsapp' THEN 1 ELSE 0 END) AS whatsappClicks,
                    COUNT(DISTINCT CASE WHEN event_type = 'page_view' THEN visitor_hash END) AS uniqueVisitors
                  FROM site_visits
                `).first<{
                  totalVisits: number | null
                  todayVisits: number | null
                  whatsappClicks: number | null
                  uniqueVisitors: number | null
                }>(),
              null
            ),
            queryOptional(
              () =>
                env.DB.prepare(
                  "SELECT COUNT(DISTINCT visitor_hash) AS cnt FROM site_visits WHERE created_at >= datetime('now', '-5 minutes')"
                ).first<{ cnt: number }>(),
              { cnt: 0 }
            ),
            queryOptional(
              () =>
                env.DB.prepare("SELECT value FROM site_settings WHERE key = 'visit_count_offset' LIMIT 1").first<{
                  value: string
                }>(),
              null
            ),
          ])

          const sourceMap = new Map<string, number>()
          for (const r of attrRows.results ?? []) {
            const { source } = extractAttributionSource(r.attribution_json)
            sourceMap.set(source, (sourceMap.get(source) ?? 0) + 1)
          }

          const totalBookings = canBookings ? Number(totals?.totalBookings ?? 0) : 0
          const confirmedBookings = canBookings ? Number(totals?.confirmedBookings ?? 0) : 0
          const completedTours = canBookings ? Number(totals?.completedTours ?? 0) : 0
          const visitOffset = Math.max(0, Math.floor(Number(visitOffsetRow?.value || 0) || 0))

          return jsonResponse(
            {
              totalBookings,
              newInquiries: canBookings ? Number(totals?.newInquiries ?? 0) : 0,
              pendingBookings: canBookings ? Number(totals?.pendingBookings ?? 0) : 0,
              confirmedBookings,
              completedTours,
              cancelledBookings: canBookings ? Number(totals?.cancelledBookings ?? 0) : 0,
              revenueUsd: canFinance ? Number(totals?.revenueUsd ?? 0) : 0,
              pipelineUsd: canFinance ? Number(totals?.pipelineUsd ?? 0) : 0,
              customerCount: canCustomers ? Number(custCnt?.cnt ?? 0) : 0,
              subscriberCount: canNewsletter ? Number(subCnt?.cnt ?? 0) : 0,
              conversionRate:
                canBookings && totalBookings > 0
                  ? Math.round(((confirmedBookings + completedTours) / totalBookings) * 100)
                  : 0,
              popularTours: canBookings ? popular.results ?? [] : [],
              sourceBreakdown: canBookings
                ? Array.from(sourceMap.entries())
                    .map(([source, count]) => ({ source, count }))
                    .sort((a, b) => b.count - a.count)
                : [],
              alerts: canBookings ? alertRows.results ?? [] : [],
              recentActivities: canAudit ? activities.results ?? [] : [],
              siteTraffic: {
                totalVisits: Number(trafficTotals?.totalVisits ?? 0) + visitOffset,
                todayVisits: Number(trafficTotals?.todayVisits ?? 0),
                uniqueVisitors: Number(trafficTotals?.uniqueVisitors ?? 0),
                onlineNow: Number(onlineTraffic?.cnt ?? 0),
                whatsappClicks: Number(trafficTotals?.whatsappClicks ?? 0),
              },
            },
            200,
            cors
          )
        }

        // --- EXPORT BOOKINGS CSV ---
        if (path === '/api/admin/bookings/export.csv' && request.method === 'GET') {
          if (!hasPermission(user.role, 'bookings:export')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const rows = await env.DB.prepare(
            'SELECT booking_code, status, service_type, tour_name, travel_date, adults, children, vehicle_type, customer_name, customer_phone, customer_email, assigned_to, price_mode, estimated_total_usd, quoted_total_usd, attribution_json, created_at FROM bookings WHERE archived_at IS NULL ORDER BY created_at DESC'
          ).all<Record<string, unknown>>()
          const headers = [
            'booking_code', 'status', 'service_type', 'tour_name', 'travel_date',
            'adults', 'children', 'vehicle_type', 'customer_name', 'customer_phone',
            'customer_email', 'assigned_to', 'price_mode', 'estimated_total_usd', 'quoted_total_usd',
            'source', 'created_at',
          ]
          const lines = [headers.join(',')]
          for (const r of rows.results ?? []) {
            const { source } = extractAttributionSource(r.attribution_json ? String(r.attribution_json) : null)
            lines.push(headers.map(h => csvCell(h === 'source' ? source : r[h])).join(','))
          }
          await logAudit(env.DB, user, 'EXPORT_BOOKINGS_CSV', 'booking', null, { rows: rows.results?.length ?? 0 })
          return new Response(`\uFEFF${lines.join('\n')}`, {
            status: 200,
            headers: {
              ...cors,
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="dad-explore-bookings.csv"',
              'Cache-Control': 'no-store',
            },
          })
        }

        // --- EXPORT CUSTOMERS CSV ---
        if (path === '/api/admin/customers/export.csv' && request.method === 'GET') {
          if (!hasPermission(user.role, 'customers:export')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const rows = await env.DB.prepare(`
            SELECT c.name, c.email, c.phone, c.country, c.segment, COUNT(b.id) AS booking_count,
                   COALESCE(SUM(CASE WHEN b.status IN ('confirmed','in_progress','completed') THEN COALESCE(b.quoted_total_usd, b.estimated_total_usd, 0) ELSE 0 END), 0) AS total_spent_usd,
                   c.created_at
            FROM customers c LEFT JOIN bookings b ON b.customer_id = c.id
            GROUP BY c.id ORDER BY c.created_at DESC
          `).all<Record<string, unknown>>()
          const headers = ['name', 'email', 'phone', 'country', 'segment', 'booking_count', 'total_spent_usd', 'created_at']
          const lines = [headers.join(',')]
          for (const r of rows.results ?? []) lines.push(headers.map(h => csvCell(r[h])).join(','))
          await logAudit(env.DB, user, 'EXPORT_CUSTOMERS_CSV', 'customer', null, { rows: rows.results?.length ?? 0 })
          return new Response(`\uFEFF${lines.join('\n')}`, {
            status: 200,
            headers: {
              ...cors,
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="dad-explore-customers.csv"',
              'Cache-Control': 'no-store',
            },
          })
        }

        // --- LIST BOOKINGS (server-side filters, pagination, hydrated history + latest quotation) ---
        if (path === '/api/admin/bookings' && request.method === 'GET') {
          if (!hasPermission(user.role, 'bookings:read')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const where: string[] = []
          const binds: unknown[] = []
          if (url.searchParams.get('includeArchived') !== '1') {
            where.push('archived_at IS NULL')
          }
          const statusFilter = url.searchParams.get('status')
          if (statusFilter && VALID_STATUSES.has(statusFilter)) {
            where.push('status = ?')
            binds.push(statusFilter)
          }
          const serviceFilter = url.searchParams.get('serviceType')
          if (serviceFilter && ['tour', 'private_car', 'airport_transfer', 'custom'].includes(serviceFilter)) {
            where.push('service_type = ?')
            binds.push(serviceFilter)
          }
          const assignedFilter = url.searchParams.get('assignedTo')
          if (assignedFilter) {
            where.push('assigned_to = ?')
            binds.push(assignedFilter)
          }
          const dateFrom = url.searchParams.get('dateFrom')
          if (dateFrom) {
            where.push('COALESCE(travel_date, substr(created_at, 1, 10)) >= ?')
            binds.push(dateFrom)
          }
          const dateTo = url.searchParams.get('dateTo')
          if (dateTo) {
            where.push('COALESCE(travel_date, substr(created_at, 1, 10)) <= ?')
            binds.push(dateTo)
          }
          const q = (url.searchParams.get('q') || '').trim().toLowerCase()
          if (q) {
            where.push('(LOWER(booking_code) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ? OR LOWER(tour_name) LIKE ? OR LOWER(COALESCE(customer_email, \'\')) LIKE ?)')
            const pattern = `%${q}%`
            binds.push(pattern, pattern, pattern, pattern, pattern)
          }

          // Staff scope: optional strict limit or full view of assigned + unassigned new
          const page = Math.max(1, Number(url.searchParams.get('page')) || 1)
          const pageSize = Math.min(200, Math.max(10, Number(url.searchParams.get('pageSize')) || 50))
          const offset = (page - 1) * pageSize
          const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''

          const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM bookings ${whereSql}`).bind(...binds).first<{ cnt: number }>()
          const rows = await env.DB.prepare(`SELECT * FROM bookings ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
            .bind(...binds, pageSize, offset)
            .all<Record<string, unknown>>()

          const list = (rows.results ?? []).map(mapBookingRow)
          const ids = list.map(b => b.id)

          const historyMap = new Map<string, unknown[]>()
          const quoteMap = new Map<string, unknown>()
          if (ids.length > 0 && ids.length <= 100) {
            const placeholders = ids.map(() => '?').join(',')
            const [histRows, qtRows] = await Promise.all([
              env.DB.prepare(
                `SELECT booking_id AS bookingId, old_status AS oldStatus, new_status AS newStatus, changed_by AS changedBy, note, created_at AS createdAt
                 FROM booking_status_history WHERE booking_id IN (${placeholders}) ORDER BY id DESC`
              ).bind(...ids).all<Record<string, unknown>>(),
              queryOptional(
                () =>
                  env.DB.prepare(
                    `SELECT * FROM quotations WHERE booking_id IN (${placeholders}) ORDER BY version DESC, created_at DESC`
                  ).bind(...ids).all<Record<string, unknown>>(),
                { results: [] as Record<string, unknown>[] }
              ),
            ])
            for (const h of histRows.results ?? []) {
              const k = String(h.bookingId)
              const arr = historyMap.get(k) ?? []
              arr.push({ oldStatus: h.oldStatus, newStatus: h.newStatus, changedBy: h.changedBy || 'system', note: h.note || undefined, createdAt: h.createdAt })
              historyMap.set(k, arr)
            }
            for (const qr of qtRows.results ?? []) {
              const k = String(qr.booking_id)
              if (!quoteMap.has(k)) quoteMap.set(k, mapQuotationRow(qr))
            }
          }

          return jsonResponse(
            {
              bookings: list.map(b => ({
                ...b,
                statusHistory: historyMap.get(b.id) ?? [],
                quotation: quoteMap.get(b.id) ?? null,
              })),
              total: Number(countRow?.cnt ?? list.length),
              page,
              pageSize,
            },
            200,
            cors
          )
        }

        // --- CREATE MANUAL BOOKING ---
        if (path === '/api/admin/bookings' && request.method === 'POST') {
          if (!hasPermission(user.role, 'bookings:create')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const body = await readJsonLimited<Record<string, unknown>>(request, 64_000)
          if (!body) return jsonResponse({ error: 'Invalid JSON' }, 400, cors)
          const customerName = String(body.customerName || '').trim()
          const rawCustomerPhone = String(body.customerPhone || '').trim()
          const customerPhone = normalizePhone(rawCustomerPhone)
          const tourName = String(body.tourName || '').trim()
          if (!customerName || !rawCustomerPhone || !tourName) {
            return jsonResponse({ error: 'customerName, customerPhone, and tourName are required' }, 400, cors)
          }
          if (!isValidPhone(rawCustomerPhone)) {
            return jsonResponse({ error: 'Invalid phone number format' }, 400, cors)
          }
          const customerEmail = normalizeEmail(body.customerEmail)
          const existingCust = await findMatchingCustomer(env.DB, customerPhone, customerEmail)
          const customerId = existingCust?.id ?? `cust-${crypto.randomUUID().slice(0, 12)}`
          if (!existingCust) {
            await env.DB.prepare('INSERT INTO customers (id, name, email, phone, country, segment) VALUES (?, ?, ?, ?, ?, ?)')
              .bind(customerId, customerName, customerEmail, customerPhone, body.customerCountry ? String(body.customerCountry) : null, 'lead')
              .run()
          }
          const id = crypto.randomUUID()
          const bookingCode = generateBookingCode()
          const status = body.status && VALID_STATUSES.has(String(body.status)) ? String(body.status) : 'new_inquiry'
          await env.DB.batch([
            env.DB.prepare(
              `INSERT INTO bookings (
                id, booking_code, customer_id, service_type, tour_id, tour_name, travel_date,
                adults, children, vehicle_type, pickup_location, dropoff_location,
                customer_name, customer_email, customer_phone, customer_country,
                notes, currency, price_mode, estimated_total_usd, quoted_total_usd, status, assigned_to, lang
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            ).bind(
              id,
              bookingCode,
              customerId,
              ['tour', 'private_car', 'airport_transfer', 'custom'].includes(String(body.serviceType)) ? String(body.serviceType) : 'tour',
              body.tourId ? String(body.tourId) : null,
              tourName,
              body.travelDate ? String(body.travelDate) : null,
              Math.max(1, Number(body.adults) || 1),
              Math.max(0, Number(body.children) || 0),
              String(body.vehicleType || '4 seats'),
              body.pickupLocation ? String(body.pickupLocation) : null,
              body.dropoffLocation ? String(body.dropoffLocation) : null,
              customerName,
              customerEmail,
              customerPhone,
              body.customerCountry ? String(body.customerCountry) : null,
              body.notes ? String(body.notes) : null,
              body.currency === 'VND' ? 'VND' : 'USD',
              body.priceMode === 'fixed' ? 'fixed' : 'contact',
              typeof body.estimatedTotalUsd === 'number' ? body.estimatedTotalUsd : null,
              typeof body.quotedTotalUsd === 'number' ? body.quotedTotalUsd : null,
              status,
              body.assignedTo ? String(body.assignedTo) : user.email,
              body.lang === 'vi' ? 'vi' : 'en'
            ),
            env.DB.prepare('INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, NULL, ?, ?, ?)').bind(
              id,
              status,
              user.email,
              'Manual booking created in Admin'
            ),
          ])
          await logAudit(env.DB, user, 'CREATE_BOOKING_MANUAL', 'booking', bookingCode, { tourName })
          const saved = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<Record<string, unknown>>()
          return jsonResponse({ ok: true, booking: saved ? mapBookingRow(saved) : null }, 201, cors)
        }

        // --- UPDATE BOOKING (explicit field clearing + statusNote) ---
        if (path.startsWith('/api/admin/bookings/') && request.method === 'PATCH') {
          if (!hasPermission(user.role, 'bookings:write')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const id = decodeURIComponent(path.slice('/api/admin/bookings/'.length))
          const existing = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<Record<string, unknown>>()
          if (!existing) return jsonResponse({ error: 'Booking not found' }, 404, cors)

          const body = await readJsonLimited<Record<string, unknown>>(request, 40_000)
          if (!body) return jsonResponse({ error: 'Invalid JSON' }, 400, cors)

          const has = (k: string) => Object.prototype.hasOwnProperty.call(body, k)
          const currentStatus = String(existing.status)
          let nextStatus = currentStatus
          if (typeof body.status === 'string') {
            if (!VALID_STATUSES.has(body.status)) {
              return jsonResponse({ error: `Invalid booking status: ${body.status}` }, 400, cors)
            }
            if (!isValidBookingTransition(currentStatus, body.status)) {
              return jsonResponse({ error: `Cannot change booking status from ${currentStatus} to ${body.status}` }, 400, cors)
            }
            nextStatus = body.status
          }
          const nextAssigned = has('assignedTo') ? (body.assignedTo ? String(body.assignedTo).trim() : null) : existing.assigned_to
          const nextInternal = has('internalNotes') ? (body.internalNotes !== null ? String(body.internalNotes) : null) : existing.internal_notes
          let nextQuoted = existing.quoted_total_usd
          if (has('quotedTotalUsd')) {
            if (body.quotedTotalUsd === null || body.quotedTotalUsd === '') {
              nextQuoted = null
            } else {
              const parsed = Number(body.quotedTotalUsd)
              if (!Number.isFinite(parsed) || parsed < 0) {
                return jsonResponse({ error: 'quotedTotalUsd must be a finite non-negative number' }, 400, cors)
              }
              nextQuoted = Math.round(parsed * 100) / 100
            }
          }
          const nextTravelDate = has('travelDate') ? (body.travelDate ? String(body.travelDate) : null) : existing.travel_date
          const nextVehicle = has('vehicleType') && body.vehicleType ? String(body.vehicleType) : existing.vehicle_type
          const nextAdults = has('adults') ? Math.max(1, Number(body.adults) || 1) : existing.adults
          const nextChildren = has('children') ? Math.max(0, Number(body.children) || 0) : existing.children
          const nextPickup = has('pickupLocation') ? (body.pickupLocation ? String(body.pickupLocation) : null) : existing.pickup_location
          const nextDropoff = has('dropoffLocation') ? (body.dropoffLocation ? String(body.dropoffLocation) : null) : existing.dropoff_location
          const statusNote = body.statusNote ? String(body.statusNote).trim().slice(0, 500) : null

          await env.DB.prepare(
            `UPDATE bookings
             SET status = ?, assigned_to = ?, internal_notes = ?, quoted_total_usd = ?,
                 travel_date = ?, vehicle_type = ?, adults = ?, children = ?,
                 pickup_location = ?, dropoff_location = ?, updated_at = datetime('now')
             WHERE id = ?`
          )
            .bind(nextStatus, nextAssigned, nextInternal, nextQuoted, nextTravelDate, nextVehicle, nextAdults, nextChildren, nextPickup, nextDropoff, id)
            .run()

          if (nextStatus !== existing.status || statusNote) {
            await env.DB.prepare(
              'INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)'
            )
              .bind(id, String(existing.status), nextStatus, user.email, statusNote)
              .run()
          }
          await logAudit(env.DB, user, 'UPDATE_BOOKING', 'booking', String(existing.booking_code), {
            status: nextStatus,
            quotedTotalUsd: nextQuoted,
          })
          const updated = await env.DB.prepare('SELECT * FROM bookings WHERE id = ?').bind(id).first<Record<string, unknown>>()
          const history = await env.DB.prepare(
            'SELECT old_status AS oldStatus, new_status AS newStatus, changed_by AS changedBy, note, created_at AS createdAt FROM booking_status_history WHERE booking_id = ? ORDER BY id DESC LIMIT 30'
          ).bind(id).all()
          return jsonResponse(
            { ok: true, status: nextStatus, booking: updated ? { ...mapBookingRow(updated), statusHistory: history.results ?? [] } : null },
            200,
            cors
          )
        }

        // --- ARCHIVE / DELETE BOOKING ---
        if (path.startsWith('/api/admin/bookings/') && request.method === 'DELETE') {
          if (!hasPermission(user.role, 'bookings:delete')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const id = decodeURIComponent(path.slice('/api/admin/bookings/'.length))
          const existing = await env.DB.prepare('SELECT id, booking_code FROM bookings WHERE id = ?')
            .bind(id)
            .first<{ id: string; booking_code: string }>()
          if (!existing) return jsonResponse({ error: 'Booking not found' }, 404, cors)
          const permanent = url.searchParams.get('permanent') === '1'
          if (permanent) {
            if (user.role !== 'super_admin') {
              return jsonResponse({ error: 'Forbidden: permanent deletion requires super_admin' }, 403, cors)
            }
            await env.DB.prepare('DELETE FROM bookings WHERE id = ?').bind(id).run()
            await logAudit(env.DB, user, 'DELETE_BOOKING_PERMANENT', 'booking', existing.booking_code)
            return jsonResponse({ ok: true, deleted: true }, 200, cors)
          }
          await env.DB.prepare("UPDATE bookings SET archived_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").bind(id).run()
          await logAudit(env.DB, user, 'ARCHIVE_BOOKING', 'booking', existing.booking_code)
          return jsonResponse({ ok: true, archived: true }, 200, cors)
        }

        // --- CUSTOMERS LIST (with accurate totalSpentUsd) ---
        if (path === '/api/admin/customers' && request.method === 'GET') {
          if (!hasPermission(user.role, 'customers:read')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const rows = await env.DB.prepare(`
            SELECT c.id, c.name, c.email, c.phone, c.country, c.segment, c.notes, c.created_at AS createdAt,
                   COUNT(b.id) AS bookingCount,
                   COALESCE(SUM(CASE WHEN b.status IN ('confirmed','in_progress','completed') THEN COALESCE(b.quoted_total_usd, b.estimated_total_usd, 0) ELSE 0 END), 0) AS totalSpentUsd
            FROM customers c
            LEFT JOIN bookings b ON b.customer_id = c.id AND b.archived_at IS NULL
            GROUP BY c.id
            ORDER BY c.created_at DESC
            LIMIT 500
          `).all()
          return jsonResponse({ customers: rows.results ?? [] }, 200, cors)
        }

        if (path.startsWith('/api/admin/customers/') && request.method === 'PATCH') {
          if (!hasPermission(user.role, 'customers:write')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const id = decodeURIComponent(path.slice('/api/admin/customers/'.length))
          const exists = await env.DB.prepare('SELECT id FROM customers WHERE id = ?').bind(id).first()
          if (!exists) return jsonResponse({ error: 'Customer not found' }, 404, cors)
          const body = await readJsonLimited<{ segment?: string; notes?: string; name?: string; email?: string; phone?: string; country?: string }>(request, 20_000)
          if (!body) return jsonResponse({ error: 'Invalid JSON' }, 400, cors)
          let nextSegment: string | null = null
          if (body.segment !== undefined) {
            const seg = String(body.segment).trim().toLowerCase()
            if (!isValidCustomerSegment(seg)) return jsonResponse({ error: 'Invalid customer segment' }, 400, cors)
            nextSegment = seg
          }
          let nextEmail: string | null = null
          if (body.email !== undefined && body.email !== '') {
            const norm = normalizeEmail(body.email)
            if (!norm || !isValidEmail(norm)) return jsonResponse({ error: 'Invalid email address' }, 400, cors)
            nextEmail = norm
          }
          let nextPhone: string | null = null
          if (body.phone !== undefined && String(body.phone).trim() !== '') {
            const rawPhone = String(body.phone).trim()
            if (!isValidPhone(rawPhone)) return jsonResponse({ error: 'Invalid phone number format' }, 400, cors)
            nextPhone = normalizePhone(rawPhone)
          }
          await env.DB.prepare(
            "UPDATE customers SET segment = COALESCE(?, segment), notes = COALESCE(?, notes), name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone), country = COALESCE(?, country), updated_at = datetime('now') WHERE id = ?"
          )
            .bind(nextSegment, body.notes ?? null, body.name ? String(body.name).trim() : null, nextEmail, nextPhone, body.country ?? null, id)
            .run()
          await logAudit(env.DB, user, 'UPDATE_CUSTOMER', 'customer', id, { segment: nextSegment })
          return jsonResponse({ ok: true }, 200, cors)
        }

        // --- PRICING ---
        if (path === '/api/admin/pricing' && request.method === 'GET') {
          if (!hasPermission(user.role, 'pricing:read')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const rows = await env.DB.prepare('SELECT * FROM pricing_rules ORDER BY entity_type, entity_id').all<Record<string, unknown>>()
          const items = (rows.results ?? []).map(r => ({
            entityType: r.entity_type,
            entityId: r.entity_id,
            updatedAt: r.updated_at,
            pricing: {
              mode: r.pricing_mode,
              unit: r.unit,
              amountUsd: r.amount_usd ?? undefined,
              originalAmountUsd: r.original_amount_usd ?? undefined,
              overrideVnd: r.override_vnd ?? undefined,
              childMultiplier: r.child_multiplier ?? 1,
              weekendSurchargePct: r.weekend_surcharge_pct ?? 0,
              holidaySurchargePct: r.holiday_surcharge_pct ?? 0,
              needsConfirmation: Boolean(r.needs_confirmation),
              noteEn: r.note_en ?? undefined,
              noteVi: r.note_vi ?? undefined,
            },
          }))
          return jsonResponse({ items }, 200, cors)
        }

        if (path === '/api/admin/pricing' && request.method === 'PUT') {
          if (!hasPermission(user.role, 'pricing:write')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const body = await readJsonLimited<{
            entityType: 'tour' | 'vehicle'
            entityId: string
            pricing: Record<string, unknown>
          }>(request, 20_000)
          if (!body || !body.entityId || !['tour', 'vehicle'].includes(body.entityType)) {
            return jsonResponse({ error: 'Valid entityType and entityId required' }, 400, cors)
          }
          const p = body.pricing ?? {}
          const mode = p.mode === 'fixed' ? 'fixed' : 'contact'
          const id = `${body.entityType}-${body.entityId}`
          await env.DB.prepare(
            `INSERT INTO pricing_rules (
               id, entity_type, entity_id, pricing_mode, unit, amount_usd, original_amount_usd,
               child_multiplier, weekend_surcharge_pct, holiday_surcharge_pct, needs_confirmation, note_en, note_vi, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(entity_type, entity_id) DO UPDATE SET
               pricing_mode = excluded.pricing_mode, unit = excluded.unit, amount_usd = excluded.amount_usd,
               original_amount_usd = excluded.original_amount_usd, child_multiplier = excluded.child_multiplier,
               weekend_surcharge_pct = excluded.weekend_surcharge_pct, holiday_surcharge_pct = excluded.holiday_surcharge_pct,
               needs_confirmation = excluded.needs_confirmation, note_en = excluded.note_en, note_vi = excluded.note_vi,
               updated_at = datetime('now')`
          )
            .bind(
              id,
              body.entityType,
              body.entityId,
              mode,
              ['per_person', 'per_vehicle', 'package'].includes(String(p.unit)) ? String(p.unit) : 'per_person',
              mode === 'fixed' && typeof p.amountUsd === 'number' ? p.amountUsd : null,
              mode === 'fixed' && typeof p.originalAmountUsd === 'number' ? p.originalAmountUsd : null,
              typeof p.childMultiplier === 'number' ? p.childMultiplier : 1,
              typeof p.weekendSurchargePct === 'number' ? p.weekendSurchargePct : 0,
              typeof p.holidaySurchargePct === 'number' ? p.holidaySurchargePct : 0,
              p.needsConfirmation === false ? 0 : 1,
              p.noteEn ? String(p.noteEn) : null,
              p.noteVi ? String(p.noteVi) : null
            )
            .run()

          await logAudit(env.DB, user, 'UPDATE_PRICING', body.entityType, body.entityId, { mode, amountUsd: p.amountUsd })
          return jsonResponse({ ok: true }, 200, cors)
        }

        // --- SETTINGS ---
        if (path === '/api/admin/settings' && request.method === 'GET') {
          if (!hasPermission(user.role, 'settings:read')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const rows = await env.DB.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>()
          const settings: Record<string, string> = {}
          for (const r of rows.results ?? []) settings[r.key] = r.value
          return jsonResponse({ settings }, 200, cors)
        }

        if (path === '/api/admin/settings' && request.method === 'PUT') {
          const body = await readJsonLimited<{ settings: Record<string, string> }>(request, 256_000)
          if (!body?.settings || typeof body.settings !== 'object') {
            return jsonResponse({ error: 'settings object required' }, 400, cors)
          }
          const LARGE_CMS_KEY_RE = /^(policy_(booking|payment|cancellation|refund|terms|privacy)_json|hero_slides_json)$/
          const entries = Object.entries(body.settings).filter(([k]) => /^[a-z0-9_]{1,64}$/.test(k))
          const isCmsOnly = entries.length > 0 && entries.every(([k]) => LARGE_CMS_KEY_RE.test(k))
          const allowed = isCmsOnly
            ? hasPermission(user.role, 'settings:write') || hasPermission(user.role, 'cms:write')
            : hasPermission(user.role, 'settings:write')
          if (!allowed) return jsonResponse({ error: 'Forbidden' }, 403, cors)

          const stmts = entries.map(([k, v]) => {
            const maxLen = LARGE_CMS_KEY_RE.test(k) ? 40_000 : 2_000
            return env.DB.prepare(
              "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
            ).bind(k, String(v ?? '').slice(0, maxLen))
          })
          if (stmts.length > 0) await env.DB.batch(stmts)
          await logAudit(env.DB, user, 'UPDATE_SETTINGS', 'site_settings', null, Object.keys(body.settings))
          return jsonResponse({ ok: true }, 200, cors)
        }

        // --- MEDIA UPLOAD -> IMAGEKIT (magic bytes verification!) ---
        if (path === '/api/admin/media' && request.method === 'POST') {
          if (!hasPermission(user.role, 'media:upload')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          if (!isImageKitConfigured(imagekit)) {
            return jsonResponse(
              { error: 'ImageKit is not configured. Set IMAGEKIT_PRIVATE_KEY in Cloudflare Workers Secrets.' },
              503,
              cors
            )
          }
          const form = await request.formData()
          const file = form.get('file')
          if (!(file instanceof File)) return jsonResponse({ error: 'No file provided' }, 400, cors)
          if (file.size === 0 || file.size > 5 * 1024 * 1024) {
            return jsonResponse({ error: 'File must be between 1 byte and 5MB' }, 400, cors)
          }
          const buffer = await file.arrayBuffer()
          const detected = detectImageMimeFromBytes(new Uint8Array(buffer))
          if (!detected) {
            return jsonResponse({ error: 'Invalid image file signature (allow verified jpg/png/webp/avif)' }, 400, cors)
          }
          const altEn = String(form.get('altEn') || '').trim().slice(0, 240) || null
          const altVi = String(form.get('altVi') || '').trim().slice(0, 240) || null
          const category = String(form.get('category') || 'general').trim().slice(0, 40)
          const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${detected.ext}`
          const uploaded = await uploadToImageKit(imagekit, {
            buffer,
            mime: detected.mime,
            fileName,
            folder: imagekit.uploadFolder,
            tags: ['dad-explore', category],
          })
          if (!uploaded.ok) {
            return jsonResponse({ error: uploaded.error }, uploaded.status, cors)
          }
          const id = crypto.randomUUID()
          const key = uploaded.data.filePath.replace(/^\/+/, '')
          await env.DB.prepare(
            'INSERT INTO media_assets (id, r2_key, imagekit_file_id, url, provider, content_type, size_bytes, alt_en, alt_vi, category, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
            .bind(
              id,
              key,
              uploaded.data.fileId,
              uploaded.data.url,
              'imagekit',
              detected.mime,
              uploaded.data.size || file.size,
              altEn,
              altVi,
              category,
              user.email
            )
            .run()
          await logAudit(env.DB, user, 'UPLOAD_MEDIA', 'media', key, {
            provider: 'imagekit',
            fileId: uploaded.data.fileId,
            size: file.size,
            mime: detected.mime,
          })
          return jsonResponse(
            {
              id,
              url: uploaded.data.url,
              key,
              fileId: uploaded.data.fileId,
              provider: 'imagekit',
              contentType: detected.mime,
              sizeBytes: uploaded.data.size || file.size,
            },
            201,
            cors
          )
        }

        // --- AUDIT LOGS ---
        if (path === '/api/admin/audit-logs' && request.method === 'GET') {
          if (!hasPermission(user.role, 'audit:read')) return jsonResponse({ error: 'Forbidden' }, 403, cors)
          const rows = await env.DB.prepare(
            'SELECT id, user_id AS userId, user_email AS userEmail, action, entity_type AS entityType, entity_id AS entityId, details, created_at AS createdAt FROM audit_logs ORDER BY id DESC LIMIT 150'
          ).all()
          return jsonResponse({ logs: rows.results ?? [] }, 200, cors)
        }

        return jsonResponse({ error: 'Admin endpoint not found' }, 404, cors)
      }

      return jsonResponse({ error: 'API endpoint not found' }, 404, cors)
    } catch (err) {
      console.error('Worker API error:', err)
      return jsonResponse({ error: 'Internal server error' }, 500, cors)
    }
  },
} satisfies ExportedHandler<Env>
