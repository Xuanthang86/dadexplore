import { generateBookingCode, randomToken, sha256Hex, verifyPassword } from './crypto'

export interface Env {
  ASSETS: Fetcher
  DB: D1Database
  MEDIA?: R2Bucket
  SITE_URL?: string
  ALLOWED_ORIGINS?: string
}

interface SessionUser {
  id: string
  email: string
  name: string
  role: 'super_admin' | 'manager' | 'staff' | 'editor'
  active: number
}

const SESSION_COOKIE = 'dad_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7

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

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {}
  if (!header) return out
  header.split(';').forEach(pair => {
    const idx = pair.indexOf('=')
    if (idx === -1) return
    const key = pair.slice(0, idx).trim()
    const val = pair.slice(idx + 1).trim()
    out[key] = decodeURIComponent(val)
  })
  return out
}

function csvCell(val: unknown): string {
  const str = String(val ?? '')
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str
  return `"${safe.replace(/"/g, '""')}"`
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
  const allowed = new Set(
    [
      (env.SITE_URL || '').replace(/\/+$/, ''),
      ...(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim().replace(/\/+$/, '')),
    ].filter(Boolean)
  )
  const reqUrl = new URL(request.url)
  if (origin === reqUrl.origin || allowed.has(origin)) {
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

function buildSitemapXml(siteUrl: string): string {
  const base = siteUrl.replace(/\/+$/, '')
  const paths = [
    { path: '/', priority: '1.0', freq: 'weekly' },
    { path: '/tours/da-nang-city-tour', priority: '0.9', freq: 'weekly' },
    { path: '/tours/ba-na-hills-day-tour', priority: '0.9', freq: 'weekly' },
    { path: '/tours/da-nang-hue-hai-van-pass', priority: '0.9', freq: 'weekly' },
    { path: '/tours/hoi-an-ancient-town-tour', priority: '0.9', freq: 'weekly' },
    { path: '/tours/central-vietnam-combo-tour', priority: '0.8', freq: 'monthly' },
    { path: '/tours/customized-central-vietnam-tour', priority: '0.8', freq: 'monthly' },
    { path: '/contact', priority: '0.7', freq: 'monthly' },
    { path: '/privacy', priority: '0.4', freq: 'yearly' },
    { path: '/terms', priority: '0.4', freq: 'yearly' },
    { path: '/cancellation', priority: '0.4', freq: 'yearly' },
    { path: '/payment', priority: '0.4', freq: 'yearly' },
    { path: '/refund', priority: '0.4', freq: 'yearly' },
    { path: '/booking-policy', priority: '0.4', freq: 'yearly' },
  ]
  const urls = paths
    .map(
      p =>
        `  <url>\n    <loc>${base}${p.path}</loc>\n    <changefreq>${p.freq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const siteUrl = (env.SITE_URL || url.origin).replace(/\/+$/, '')

    if (path === '/robots.txt') {
      return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      })
    }

    if (path === '/sitemap.xml') {
      return new Response(buildSitemapXml(siteUrl), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      })
    }

    if (path.startsWith('/api/media/') && request.method === 'GET') {
      if (!env.MEDIA) return jsonResponse({ error: 'R2 storage not configured' }, 503)
      const key = path.slice('/api/media/'.length)
      const obj = await env.MEDIA.get(key)
      if (!obj) return new Response('Not found', { status: 404 })
      const headers = new Headers()
      obj.writeHttpMetadata(headers)
      headers.set('Cache-Control', 'public, max-age=31536000, immutable')
      return new Response(obj.body, { headers })
    }

    if (!path.startsWith('/api/')) {
      return env.ASSETS.fetch(request)
    }

    const cors = getCorsHeaders(request, env)
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown'

    try {
      // --- PUBLIC PRICING OVERRIDES ---
      if (path === '/api/public/pricing' && request.method === 'GET') {
        const rows = await env.DB.prepare('SELECT * FROM pricing_rules').all<{
          entity_type: string
          entity_id: string
          pricing_mode: 'fixed' | 'contact'
          unit: 'per_person' | 'per_vehicle' | 'package'
          amount_usd: number | null
          original_amount_usd: number | null
          override_vnd: number | null
          child_multiplier: number | null
          weekend_surcharge_pct: number | null
          holiday_surcharge_pct: number | null
          needs_confirmation: number
          note_en: string | null
          note_vi: string | null
        }>()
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

      // --- PUBLIC BOOTSTRAP (settings / published faqs / published reviews) ---
      if (path === '/api/public/bootstrap' && request.method === 'GET') {
        const [settingsRows, faqRows, reviewRows] = await Promise.all([
          env.DB.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>(),
          env.DB.prepare('SELECT id, topic, q_en, q_vi, a_en, a_vi FROM faqs WHERE published = 1 ORDER BY sort_order ASC').all(),
          env.DB.prepare('SELECT id, name, country, category, text_en, text_vi, is_sample FROM reviews WHERE published = 1 ORDER BY created_at DESC').all(),
        ])
        const settings: Record<string, string> = {}
        for (const r of settingsRows.results ?? []) settings[r.key] = r.value
        return jsonResponse(
          {
            settings,
            faqs: (faqRows.results ?? []).map((f: Record<string, unknown>) => ({
              id: f.id,
              topic: f.topic,
              qEn: f.q_en,
              qVi: f.q_vi,
              aEn: f.a_en,
              aVi: f.a_vi,
            })),
            reviews: (reviewRows.results ?? []).map((r: Record<string, unknown>) => ({
              id: r.id,
              name: r.name,
              country: r.country,
              category: r.category,
              text: r.text_en,
              textVi: r.text_vi,
              isSample: Boolean(r.is_sample),
            })),
          },
          200,
          cors
        )
      }

      // --- CREATE BOOKING ---
      if (path === '/api/bookings' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `booking:${clientIp}`, 20, 600)
        if (!ok) return jsonResponse({ error: 'Too many requests. Please try again shortly.' }, 429, cors)

        const body = (await request.json()) as Record<string, unknown>
        const customerName = String(body.customerName || '').trim()
        const customerPhone = String(body.customerPhone || '').trim()
        const tourName = String(body.tourName || '').trim()
        if (!customerName || !customerPhone || !tourName) {
          return jsonResponse({ error: 'customerName, customerPhone, and tourName are required' }, 400, cors)
        }

        const serviceType = ['tour', 'private_car', 'airport_transfer', 'custom'].includes(String(body.serviceType))
          ? String(body.serviceType)
          : 'custom'
        const customerEmail = body.customerEmail ? String(body.customerEmail).trim().toLowerCase() : null

        const existingCust = await env.DB.prepare(
          'SELECT id FROM customers WHERE phone = ? OR (? IS NOT NULL AND email = ?) LIMIT 1'
        )
          .bind(customerPhone, customerEmail, customerEmail)
          .first<{ id: string }>()

        const customerId = existingCust?.id ?? crypto.randomUUID()
        if (!existingCust) {
          await env.DB.prepare(
            'INSERT INTO customers (id, name, email, phone, country, segment) VALUES (?, ?, ?, ?, ?, ?)'
          )
            .bind(
              customerId,
              customerName,
              customerEmail,
              customerPhone,
              body.customerCountry ? String(body.customerCountry).trim() : null,
              'lead'
            )
            .run()
        } else {
          await env.DB.prepare("UPDATE customers SET name = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(customerName, customerId)
            .run()
        }

        const bookingId = crypto.randomUUID()
        const bookingCode = generateBookingCode()
        const priceMode = body.priceMode === 'fixed' ? 'fixed' : 'contact'
        const estimatedTotal =
          priceMode === 'fixed' && typeof body.estimatedTotalUsd === 'number' ? body.estimatedTotalUsd : null

        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO bookings (
              id, booking_code, customer_id, service_type, tour_id, tour_name, travel_date,
              adults, children, vehicle_type, pickup_location, dropoff_location,
              flight_number, arrival_time, luggage_count, optional_services_json,
              customer_name, customer_email, customer_phone, customer_country,
              budget, notes, currency, price_mode, estimated_total_usd, status, lang
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new_inquiry', ?)`
          ).bind(
            bookingId,
            bookingCode,
            customerId,
            serviceType,
            body.tourId ? String(body.tourId) : null,
            tourName,
            body.travelDate ? String(body.travelDate) : null,
            Math.max(1, Number(body.adults) || 1),
            Math.max(0, Number(body.children) || 0),
            String(body.vehicleType || '4 seats'),
            body.pickupLocation ? String(body.pickupLocation).trim() : null,
            body.dropoffLocation ? String(body.dropoffLocation).trim() : null,
            body.flightNumber ? String(body.flightNumber).trim() : null,
            body.arrivalTime ? String(body.arrivalTime).trim() : null,
            body.luggageCount !== undefined ? Number(body.luggageCount) : null,
            JSON.stringify(Array.isArray(body.optionalServices) ? body.optionalServices : []),
            customerName,
            customerEmail,
            customerPhone,
            body.customerCountry ? String(body.customerCountry).trim() : null,
            body.budget ? String(body.budget).trim() : null,
            body.notes ? String(body.notes).trim() : null,
            body.currency === 'VND' ? 'VND' : 'USD',
            priceMode,
            estimatedTotal,
            body.lang === 'vi' ? 'vi' : 'en'
          ),
          env.DB.prepare(
            'INSERT INTO booking_status_history (booking_id, old_status, new_status, note) VALUES (?, NULL, ?, ?)'
          ).bind(bookingId, 'new_inquiry', 'Submitted via website booking engine'),
        ])

        return jsonResponse({ id: bookingId, bookingCode, status: 'new_inquiry' }, 201, cors)
      }

      // --- NEWSLETTER ---
      if (path === '/api/newsletter' && request.method === 'POST') {
        const body = (await request.json()) as { email?: string; lang?: string }
        const email = String(body.email || '').trim().toLowerCase()
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          return jsonResponse({ error: 'Valid email is required' }, 400, cors)
        }
        await env.DB.prepare(
          'INSERT INTO newsletter_subscribers (id, email, lang) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING'
        )
          .bind(crypto.randomUUID(), email, body.lang === 'vi' ? 'vi' : 'en')
          .run()
        return jsonResponse({ subscribed: true }, 201, cors)
      }

      // --- AUTH ---
      if (path === '/api/auth/login' && request.method === 'POST') {
        const ok = await checkRateLimit(env.DB, `login:${clientIp}`, 10, 600)
        if (!ok) return jsonResponse({ error: 'Too many login attempts. Wait 10 minutes.' }, 429, cors)

        const body = (await request.json()) as { email?: string; password?: string }
        const email = String(body.email || '').trim().toLowerCase()
        const password = String(body.password || '')
        if (!email || !password) return jsonResponse({ error: 'Email and password required' }, 400, cors)

        const user = await env.DB.prepare(
          'SELECT id, email, name, role, active, password_hash FROM users WHERE email = ?'
        )
          .bind(email)
          .first<SessionUser & { password_hash: string }>()

        if (!user || !user.active || !(await verifyPassword(password, user.password_hash))) {
          return jsonResponse({ error: 'Invalid credentials' }, 401, cors)
        }

        const rawToken = randomToken(32)
        const tokenHash = await sha256Hex(rawToken)
        const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString().replace('T', ' ').slice(0, 19)

        await env.DB.prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)')
          .bind(crypto.randomUUID(), user.id, tokenHash, expiresAt)
          .run()

        await logAudit(env.DB, user, 'LOGIN', 'session', user.id)

        const cookie = `${SESSION_COOKIE}=${encodeURIComponent(rawToken)}; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=${SESSION_TTL_SECONDS}`
        return jsonResponse(
          { user: { id: user.id, email: user.email, name: user.name, role: user.role, active: user.active } },
          200,
          { ...cors, 'Set-Cookie': cookie }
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
          { ...cors, 'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0` }
        )
      }

      if (path === '/api/auth/me' && request.method === 'GET') {
        const user = await getSessionUser(request, env.DB)
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401, cors)
        return jsonResponse({ user }, 200, cors)
      }

      // --- PROTECTED ADMIN ROUTES ---
      if (path.startsWith('/api/admin/')) {
        const user = await getSessionUser(request, env.DB)
        if (!user) return jsonResponse({ error: 'Unauthorized' }, 401, cors)

        if (path === '/api/admin/dashboard' && request.method === 'GET') {
          const [totals, popular, activities] = await Promise.all([
            env.DB.prepare(`
              SELECT
                COUNT(*) AS totalBookings,
                SUM(CASE WHEN status = 'new_inquiry' THEN 1 ELSE 0 END) AS newInquiries,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmedBookings,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedTours,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledBookings,
                COALESCE(SUM(CASE WHEN status IN ('confirmed','in_progress','completed') THEN COALESCE(quoted_total_usd, estimated_total_usd, 0) ELSE 0 END), 0) AS revenueUsd
              FROM bookings
            `).first<Record<string, number>>(),
            env.DB.prepare(
              'SELECT tour_name AS tourName, COUNT(*) AS count FROM bookings GROUP BY tour_name ORDER BY count DESC LIMIT 5'
            ).all(),
            env.DB.prepare(
              'SELECT id, user_id AS userId, user_email AS userEmail, action, entity_type AS entityType, entity_id AS entityId, details, created_at AS createdAt FROM audit_logs ORDER BY id DESC LIMIT 15'
            ).all(),
          ])

          return jsonResponse(
            {
              totalBookings: Number(totals?.totalBookings ?? 0),
              newInquiries: Number(totals?.newInquiries ?? 0),
              confirmedBookings: Number(totals?.confirmedBookings ?? 0),
              completedTours: Number(totals?.completedTours ?? 0),
              cancelledBookings: Number(totals?.cancelledBookings ?? 0),
              revenueUsd: Number(totals?.revenueUsd ?? 0),
              popularTours: popular.results ?? [],
              recentActivities: activities.results ?? [],
            },
            200,
            cors
          )
        }

        if (path === '/api/admin/bookings/export.csv' && request.method === 'GET') {
          const rows = await env.DB.prepare(
            'SELECT booking_code, status, service_type, tour_name, travel_date, adults, children, vehicle_type, customer_name, customer_phone, customer_email, price_mode, estimated_total_usd, quoted_total_usd, created_at FROM bookings ORDER BY created_at DESC'
          ).all<Record<string, unknown>>()
          const headers = [
            'booking_code',
            'status',
            'service_type',
            'tour_name',
            'travel_date',
            'adults',
            'children',
            'vehicle_type',
            'customer_name',
            'customer_phone',
            'customer_email',
            'price_mode',
            'estimated_total_usd',
            'quoted_total_usd',
            'created_at',
          ]
          const lines = [headers.join(',')]
          for (const r of rows.results ?? []) {
            lines.push(headers.map(h => csvCell(r[h])).join(','))
          }
          await logAudit(env.DB, user, 'EXPORT_BOOKINGS_CSV', 'booking', null, { rows: rows.results?.length ?? 0 })
          return new Response(lines.join('\n'), {
            status: 200,
            headers: {
              ...cors,
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': 'attachment; filename="dad-explore-bookings.csv"',
              'Cache-Control': 'no-store',
            },
          })
        }

        if (path === '/api/admin/bookings' && request.method === 'GET') {
          const statusFilter = url.searchParams.get('status')
          const stmt =
            statusFilter && VALID_STATUSES.has(statusFilter)
              ? env.DB.prepare('SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC LIMIT 200').bind(statusFilter)
              : env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 200')
          const rows = await stmt.all<Record<string, unknown>>()
          const bookings = (rows.results ?? []).map(r => ({
            id: r.id,
            bookingCode: r.booking_code,
            serviceType: r.service_type,
            tourId: r.tour_id,
            tourName: r.tour_name,
            travelDate: r.travel_date,
            adults: r.adults,
            children: r.children,
            vehicleType: r.vehicle_type,
            pickupLocation: r.pickup_location,
            dropoffLocation: r.dropoff_location,
            flightNumber: r.flight_number,
            arrivalTime: r.arrival_time,
            luggageCount: r.luggage_count,
            optionalServices: JSON.parse(String(r.optional_services_json || '[]')),
            customerName: r.customer_name,
            customerEmail: r.customer_email,
            customerPhone: r.customer_phone,
            customerCountry: r.customer_country,
            budget: r.budget,
            notes: r.notes,
            currency: r.currency,
            priceMode: r.price_mode,
            estimatedTotalUsd: r.estimated_total_usd,
            quotedTotalUsd: r.quoted_total_usd,
            status: r.status,
            assignedTo: r.assigned_to,
            internalNotes: r.internal_notes,
            lang: r.lang,
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }))
          return jsonResponse({ bookings }, 200, cors)
        }

        if (path.startsWith('/api/admin/bookings/') && request.method === 'PATCH') {
          const id = decodeURIComponent(path.slice('/api/admin/bookings/'.length))
          const existing = await env.DB.prepare('SELECT status FROM bookings WHERE id = ?').bind(id).first<{ status: string }>()
          if (!existing) return jsonResponse({ error: 'Booking not found' }, 404, cors)

          const body = (await request.json()) as {
            status?: string
            assignedTo?: string
            internalNotes?: string
            quotedTotalUsd?: number | null
          }
          const nextStatus = body.status && VALID_STATUSES.has(body.status) ? body.status : existing.status
          await env.DB.prepare(
            `UPDATE bookings
             SET status = ?, assigned_to = COALESCE(?, assigned_to), internal_notes = COALESCE(?, internal_notes),
                 quoted_total_usd = COALESCE(?, quoted_total_usd), updated_at = datetime('now')
             WHERE id = ?`
          )
            .bind(
              nextStatus,
              body.assignedTo ?? null,
              body.internalNotes ?? null,
              body.quotedTotalUsd === undefined ? null : body.quotedTotalUsd,
              id
            )
            .run()

          if (nextStatus !== existing.status) {
            await env.DB.prepare(
              'INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by) VALUES (?, ?, ?, ?)'
            )
              .bind(id, existing.status, nextStatus, user.email)
              .run()
          }
          await logAudit(env.DB, user, 'UPDATE_BOOKING', 'booking', id, { status: nextStatus })
          return jsonResponse({ ok: true, status: nextStatus }, 200, cors)
        }

        if (path === '/api/admin/customers' && request.method === 'GET') {
          const rows = await env.DB.prepare(`
            SELECT c.id, c.name, c.email, c.phone, c.country, c.segment, c.notes, c.created_at AS createdAt,
                   COUNT(b.id) AS bookingCount
            FROM customers c
            LEFT JOIN bookings b ON b.customer_id = c.id
            GROUP BY c.id
            ORDER BY c.created_at DESC
            LIMIT 200
          `).all()
          return jsonResponse({ customers: rows.results ?? [] }, 200, cors)
        }

        if (path.startsWith('/api/admin/customers/') && request.method === 'PATCH') {
          const id = decodeURIComponent(path.slice('/api/admin/customers/'.length))
          const body = (await request.json()) as { segment?: string; notes?: string }
          await env.DB.prepare(
            "UPDATE customers SET segment = COALESCE(?, segment), notes = COALESCE(?, notes), updated_at = datetime('now') WHERE id = ?"
          )
            .bind(body.segment ?? null, body.notes ?? null, id)
            .run()
          await logAudit(env.DB, user, 'UPDATE_CUSTOMER', 'customer', id, body)
          return jsonResponse({ ok: true }, 200, cors)
        }

        if (path === '/api/admin/pricing' && request.method === 'GET') {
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
          if (!['super_admin', 'manager'].includes(user.role)) {
            return jsonResponse({ error: 'Forbidden: manager or super_admin role required' }, 403, cors)
          }
          const body = (await request.json()) as {
            entityType: 'tour' | 'vehicle'
            entityId: string
            pricing: {
              mode: 'fixed' | 'contact'
              unit: 'per_person' | 'per_vehicle' | 'package'
              amountUsd?: number
              originalAmountUsd?: number
              childMultiplier?: number
              weekendSurchargePct?: number
              holidaySurchargePct?: number
              needsConfirmation?: boolean
              noteEn?: string
              noteVi?: string
            }
          }
          const mode = body.pricing?.mode === 'fixed' ? 'fixed' : 'contact'
          const id = `${body.entityType}-${body.entityId}`
          await env.DB.prepare(
            `INSERT INTO pricing_rules (
               id, entity_type, entity_id, pricing_mode, unit, amount_usd, original_amount_usd,
               child_multiplier, weekend_surcharge_pct, holiday_surcharge_pct, needs_confirmation, note_en, note_vi, updated_at
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(entity_type, entity_id) DO UPDATE SET
               pricing_mode = excluded.pricing_mode,
               unit = excluded.unit,
               amount_usd = excluded.amount_usd,
               original_amount_usd = excluded.original_amount_usd,
               child_multiplier = excluded.child_multiplier,
               weekend_surcharge_pct = excluded.weekend_surcharge_pct,
               holiday_surcharge_pct = excluded.holiday_surcharge_pct,
               needs_confirmation = excluded.needs_confirmation,
               note_en = excluded.note_en,
               note_vi = excluded.note_vi,
               updated_at = datetime('now')`
          )
            .bind(
              id,
              body.entityType,
              body.entityId,
              mode,
              body.pricing?.unit ?? 'per_person',
              mode === 'fixed' && typeof body.pricing?.amountUsd === 'number' ? body.pricing.amountUsd : null,
              mode === 'fixed' && typeof body.pricing?.originalAmountUsd === 'number' ? body.pricing.originalAmountUsd : null,
              body.pricing?.childMultiplier ?? 1,
              body.pricing?.weekendSurchargePct ?? 0,
              body.pricing?.holidaySurchargePct ?? 0,
              body.pricing?.needsConfirmation ? 1 : 0,
              body.pricing?.noteEn ?? null,
              body.pricing?.noteVi ?? null
            )
            .run()

          await logAudit(env.DB, user, 'UPDATE_PRICING', body.entityType, body.entityId, { mode, amountUsd: body.pricing?.amountUsd })
          return jsonResponse({ ok: true }, 200, cors)
        }

        if (path === '/api/admin/settings' && request.method === 'GET') {
          const rows = await env.DB.prepare('SELECT key, value FROM site_settings').all<{ key: string; value: string }>()
          const settings: Record<string, string> = {}
          for (const r of rows.results ?? []) settings[r.key] = r.value
          return jsonResponse({ settings }, 200, cors)
        }

        if (path === '/api/admin/settings' && request.method === 'PUT') {
          if (!['super_admin', 'manager'].includes(user.role)) {
            return jsonResponse({ error: 'Forbidden' }, 403, cors)
          }
          const body = (await request.json()) as { settings: Record<string, string> }
          const stmts = Object.entries(body.settings ?? {}).map(([k, v]) =>
            env.DB.prepare(
              "INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')"
            ).bind(k, String(v))
          )
          if (stmts.length > 0) await env.DB.batch(stmts)
          await logAudit(env.DB, user, 'UPDATE_SETTINGS', 'site_settings', null, Object.keys(body.settings ?? {}))
          return jsonResponse({ ok: true }, 200, cors)
        }

        if (path === '/api/admin/media' && request.method === 'POST') {
          if (!env.MEDIA) return jsonResponse({ error: 'R2 bucket MEDIA not configured' }, 503, cors)
          const form = await request.formData()
          const file = form.get('file')
          if (!(file instanceof File)) return jsonResponse({ error: 'No file provided' }, 400, cors)
          const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
          if (!allowedTypes.has(file.type)) {
            return jsonResponse({ error: 'Unsupported media type (allow jpg/png/webp/avif)' }, 400, cors)
          }
          if (file.size > 5 * 1024 * 1024) {
            return jsonResponse({ error: 'File exceeds 5MB limit' }, 400, cors)
          }
          const ext = file.type.split('/')[1]
          const key = `uploads/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`
          await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } })
          await env.DB.prepare(
            'INSERT INTO media_assets (id, r2_key, content_type, size_bytes, uploaded_by) VALUES (?, ?, ?, ?, ?)'
          )
            .bind(crypto.randomUUID(), key, file.type, file.size, user.email)
            .run()
          await logAudit(env.DB, user, 'UPLOAD_MEDIA', 'media', key, { size: file.size })
          return jsonResponse({ url: `/api/media/${key}`, key }, 201, cors)
        }

        if (path === '/api/admin/audit-logs' && request.method === 'GET') {
          const rows = await env.DB.prepare(
            'SELECT id, user_id AS userId, user_email AS userEmail, action, entity_type AS entityType, entity_id AS entityId, details, created_at AS createdAt FROM audit_logs ORDER BY id DESC LIMIT 100'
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
