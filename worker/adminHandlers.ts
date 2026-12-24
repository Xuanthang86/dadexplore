import { hashPassword } from './crypto'
import {
  deleteFromImageKit,
  ImageKitConfig,
  isImageKitConfigured,
  resolveMediaUrl,
} from './imagekit'
import {
  AdminRole,
  Permission,
  canManageRole,
  extractAttributionSource,
  hasPermission,
  isSafeUrl,
  isValidCustomerSegment,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
  normalizePhone,
  safeJsonParse,
  sanitizeSlug,
} from './utils'

function isUniqueConstraintError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err ?? '').toLowerCase()
  return msg.includes('unique constraint failed') || msg.includes('sqlite_constraint_unique')
}

export interface WorkerSessionUser {
  id: string
  email: string
  name: string
  role: AdminRole
  active: number
}

export interface HandlerCtx {
  request: Request
  url: URL
  path: string
  method: string
  db: D1Database
  imagekit?: ImageKitConfig
  user: WorkerSessionUser
  cors: Record<string, string>
  json: (data: unknown, status?: number, extra?: Record<string, string>) => Response
  readJson: <T = Record<string, unknown>>(maxBytes?: number) => Promise<T | null>
  audit: (action: string, entityType: string, entityId: string | null, details?: unknown) => Promise<void>
}

const VALID_ROLES = new Set<AdminRole>(['super_admin', 'manager', 'staff', 'editor'])
const VALID_QUOTATION_STATUSES = new Set(['draft', 'sent', 'accepted', 'rejected', 'expired'])

function requirePerm(ctx: HandlerCtx, perm: Permission): Response | null {
  if (!hasPermission(ctx.user.role, perm)) {
    return ctx.json({ error: `Forbidden: requires ${perm}` }, 403)
  }
  return null
}

function mapTourRow(r: Record<string, unknown>) {
  const seo = safeJsonParse<Record<string, string>>(r.seo_json, {})
  const summary = String(r.summary)
  const summaryVi = String(r.summary_vi)
  const pickup = r.pickup_en ? String(r.pickup_en) : ''
  const pickupVi = r.pickup_vi ? String(r.pickup_vi) : ''
  return {
    id: String(r.id),
    slug: String(r.slug),
    category: String(r.category),
    name: String(r.name),
    nameVi: String(r.name_vi),
    summary,
    summaryVi,
    description: seo.descriptionEn || summary,
    descriptionVi: seo.descriptionVi || summaryVi,
    duration: String(r.duration_en),
    durationVi: String(r.duration_vi),
    departureTime: seo.departureTime || 'Flexible (07:30 - 09:00)',
    departureTimeVi: seo.departureTimeVi || 'Linh hoạt (07:30 - 09:00)',
    groupSize: seo.groupSize || 'Private (1-16 guests)',
    groupSizeVi: seo.groupSizeVi || 'Riêng tư (1-16 khách)',
    vehicle: seo.vehicle || 'Private A/C car (4-16 seats)',
    vehicleVi: seo.vehicleVi || 'Xe riêng máy lạnh (4-16 chỗ)',
    stops: safeJsonParse<string[]>(r.stops_json, []),
    stopsVi: safeJsonParse<string[]>(r.stops_vi_json, []),
    itinerary: safeJsonParse<unknown[]>(r.itinerary_json, []),
    itineraryVi: safeJsonParse<unknown[]>(r.itinerary_vi_json, []),
    included: safeJsonParse<string[]>(r.included_json, []),
    includedVi: safeJsonParse<string[]>(r.included_vi_json, []),
    excluded: safeJsonParse<string[]>(r.excluded_json, []),
    excludedVi: safeJsonParse<string[]>(r.excluded_vi_json, []),
    optionalServices: safeJsonParse<unknown[]>(r.optional_services_json, []),
    optionalServicesVi: safeJsonParse<unknown[]>(r.optional_services_vi_json, []),
    pickup,
    pickupEn: pickup,
    pickupVi,
    cancellationPolicyEn: seo.cancellationPolicyEn || 'Free cancellation up to 24 hours before departure.',
    cancellationPolicyVi: seo.cancellationPolicyVi || 'Miễn phí hủy trước 24 giờ khởi hành.',
    destinations: safeJsonParse<string[]>(seo.destinationsJson, []),
    faqs: safeJsonParse<unknown[]>(seo.faqsJson, []),
    image: String(r.image),
    imageAlt: r.image_alt ? String(r.image_alt) : '',
    imageAltVi: seo.imageAltVi || (r.image_alt ? String(r.image_alt) : ''),
    gallery: safeJsonParse<string[]>(r.gallery_json, []),
    pricing: safeJsonParse<Record<string, unknown>>(r.pricing_json, { mode: 'contact', unit: 'per_person' }),
    seo,
    featured: Boolean(r.featured),
    active: Boolean(r.active),
    sortOrder: Number(r.sort_order ?? 0),
    updatedAt: r.updated_at ? String(r.updated_at) : undefined,
  }
}

function mapVehicleRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    slug: String(r.slug),
    nameEn: String(r.name_en),
    nameVi: String(r.name_vi),
    seats: Number(r.seats) as 4 | 7 | 9 | 16,
    passengersLabel: String(r.passengers_label),
    passengersLabelVi: String(r.passengers_label_vi),
    luggageEn: String(r.luggage_en),
    luggageVi: String(r.luggage_vi),
    examplesEn: r.examples_en ? String(r.examples_en) : '',
    examplesVi: r.examples_vi ? String(r.examples_vi) : '',
    image: String(r.image),
    imageAlt: r.image_alt ? String(r.image_alt) : '',
    serviceAreasEn: safeJsonParse<string[]>(r.service_areas_en_json, []),
    serviceAreasVi: safeJsonParse<string[]>(r.service_areas_vi_json, []),
    featuresEn: safeJsonParse<string[]>(r.features_en_json, []),
    featuresVi: safeJsonParse<string[]>(r.features_vi_json, []),
    pricing: safeJsonParse<Record<string, unknown>>(r.pricing_json, { mode: 'contact', unit: 'per_vehicle' }),
    active: Boolean(r.active),
    sortOrder: Number(r.sort_order ?? 0),
  }
}

function mapDestinationRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    slug: String(r.slug),
    nameEn: String(r.name_en),
    nameVi: String(r.name_vi),
    subtitleEn: r.subtitle_en ? String(r.subtitle_en) : '',
    subtitleVi: r.subtitle_vi ? String(r.subtitle_vi) : '',
    descriptionEn: String(r.description_en),
    descriptionVi: String(r.description_vi),
    highlights: safeJsonParse<string[]>(r.highlights_json, []),
    image: String(r.image),
    imageAlt: r.image_alt ? String(r.image_alt) : '',
    imageAltVi: r.image_alt_vi ? String(r.image_alt_vi) : '',
    relatedTourSlug: r.related_tour_slug ? String(r.related_tour_slug) : '',
    published: Boolean(r.published),
    sortOrder: Number(r.sort_order ?? 0),
  }
}

function mapBlogRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    slug: String(r.slug),
    titleEn: String(r.title_en),
    titleVi: String(r.title_vi),
    excerptEn: String(r.excerpt_en),
    excerptVi: String(r.excerpt_vi),
    contentEn: String(r.content_en),
    contentVi: String(r.content_vi),
    category: String(r.category || 'Travel Guide'),
    coverImage: r.cover_image ? String(r.cover_image) : '',
    coverAlt: r.cover_alt ? String(r.cover_alt) : '',
    author: String(r.author || 'DAD Explore Team'),
    seo: safeJsonParse<Record<string, string>>(r.seo_json, {}),
    published: Boolean(r.published),
    publishedAt: r.published_at ? String(r.published_at) : null,
    createdAt: r.created_at ? String(r.created_at) : '',
    updatedAt: r.updated_at ? String(r.updated_at) : '',
  }
}

function mapPressRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    outlet: String(r.outlet),
    titleEn: String(r.title_en),
    titleVi: String(r.title_vi),
    summaryEn: r.summary_en ? String(r.summary_en) : '',
    summaryVi: r.summary_vi ? String(r.summary_vi) : '',
    url: r.url ? String(r.url) : '',
    image: r.image ? String(r.image) : '',
    publishedDate: r.published_date ? String(r.published_date) : '',
    published: Boolean(r.published),
    sortOrder: Number(r.sort_order ?? 0),
  }
}

function mapQuotationRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    bookingId: String(r.booking_id),
    version: Number(r.version ?? 1),
    items: safeJsonParse<{ label: string; qty: number; unitPriceUsd: number }[]>(r.line_items_json, []),
    discountUsd: Number(r.discount_usd ?? 0),
    totalUsd: Number(r.total_usd ?? 0),
    currency: String(r.currency || 'USD'),
    status: String(r.status || 'draft'),
    validUntil: r.valid_until ? String(r.valid_until) : undefined,
    notes: r.notes ? String(r.notes) : undefined,
    sentAt: r.sent_at ? String(r.sent_at) : null,
    respondedAt: r.responded_at ? String(r.responded_at) : null,
    createdBy: r.created_by ? String(r.created_by) : null,
    createdAt: String(r.created_at || ''),
  }
}

export async function handleExtendedAdminRoutes(ctx: HandlerCtx): Promise<Response | null> {
  const { path, method, db, url } = ctx

  // ------------------------------------------------------------------
  // 1. TOURS CMS CRUD
  // ------------------------------------------------------------------
  if (path === '/api/admin/tours' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM tours ORDER BY sort_order ASC, created_at ASC').all<Record<string, unknown>>()
    return ctx.json({ tours: (rows.results ?? []).map(mapTourRow) })
  }

  if (path === '/api/admin/tours' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(512_000)
    if (!body) return ctx.json({ error: 'Invalid JSON payload' }, 400)
    const id = String(body.id || '').trim() || `tour-${crypto.randomUUID().slice(0, 8)}`
    const slug = sanitizeSlug(String(body.slug || body.name || id))
    const name = String(body.name || '').trim()
    const nameVi = String(body.nameVi || name).trim()
    if (!slug || !name) return ctx.json({ error: 'Tour name and slug are required' }, 400)
    const image = String(body.image || '/images/danang-city.webp').trim()
    if (!isSafeUrl(image)) return ctx.json({ error: 'Invalid image URL' }, 400)

    const existing = await db.prepare('SELECT slug FROM tours WHERE id = ?').bind(id).first<{ slug: string }>()
    // Auto-record SEO redirect when slug changes
    if (existing && existing.slug !== slug) {
      await db
        .prepare(
          'INSERT INTO slug_redirects (id, entity_type, old_slug, new_slug) VALUES (?, ?, ?, ?) ON CONFLICT(entity_type, old_slug) DO UPDATE SET new_slug = excluded.new_slug'
        )
        .bind(crypto.randomUUID(), 'tour', existing.slug, slug)
        .run()
    }

    const pickupEnVal = body.pickupEn ?? body.pickup
    try {
      await db
        .prepare(
          `INSERT INTO tours (
            id, slug, category, name, name_vi, summary, summary_vi, duration_en, duration_vi,
            stops_json, stops_vi_json, itinerary_json, itinerary_vi_json,
            included_json, included_vi_json, excluded_json, excluded_vi_json,
            optional_services_json, optional_services_vi_json,
            pickup_en, pickup_vi, image, image_alt, gallery_json, pricing_json, seo_json,
            featured, active, sort_order, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            slug = excluded.slug, category = excluded.category, name = excluded.name, name_vi = excluded.name_vi,
            summary = excluded.summary, summary_vi = excluded.summary_vi, duration_en = excluded.duration_en, duration_vi = excluded.duration_vi,
            stops_json = excluded.stops_json, stops_vi_json = excluded.stops_vi_json,
            itinerary_json = excluded.itinerary_json, itinerary_vi_json = excluded.itinerary_vi_json,
            included_json = excluded.included_json, included_vi_json = excluded.included_vi_json,
            excluded_json = excluded.excluded_json, excluded_vi_json = excluded.excluded_vi_json,
            optional_services_json = excluded.optional_services_json, optional_services_vi_json = excluded.optional_services_vi_json,
            pickup_en = excluded.pickup_en, pickup_vi = excluded.pickup_vi, image = excluded.image, image_alt = excluded.image_alt,
            gallery_json = excluded.gallery_json, pricing_json = excluded.pricing_json, seo_json = excluded.seo_json,
            featured = excluded.featured, active = excluded.active, sort_order = excluded.sort_order, updated_at = datetime('now')`
        )
        .bind(
          id,
          slug,
          String(body.category || 'City Tours'),
          name,
          nameVi,
          String(body.summary || ''),
          String(body.summaryVi || body.summary || ''),
          String(body.duration || 'Full day'),
          String(body.durationVi || body.duration || 'Cả ngày'),
          JSON.stringify(Array.isArray(body.stops) ? body.stops : []),
          JSON.stringify(Array.isArray(body.stopsVi) ? body.stopsVi : []),
          JSON.stringify(Array.isArray(body.itinerary) ? body.itinerary : []),
          JSON.stringify(Array.isArray(body.itineraryVi) ? body.itineraryVi : []),
          JSON.stringify(Array.isArray(body.included) ? body.included : []),
          JSON.stringify(Array.isArray(body.includedVi) ? body.includedVi : []),
          JSON.stringify(Array.isArray(body.excluded) ? body.excluded : []),
          JSON.stringify(Array.isArray(body.excludedVi) ? body.excludedVi : []),
          JSON.stringify(Array.isArray(body.optionalServices) ? body.optionalServices : []),
          JSON.stringify(Array.isArray(body.optionalServicesVi) ? body.optionalServicesVi : []),
          pickupEnVal ? String(pickupEnVal) : null,
          body.pickupVi ? String(body.pickupVi) : null,
          image,
          body.imageAlt ? String(body.imageAlt) : null,
          JSON.stringify(Array.isArray(body.gallery) ? body.gallery : []),
          JSON.stringify(body.pricing ?? { mode: 'contact', unit: 'per_person' }),
          JSON.stringify({
            ...(body.seo && typeof body.seo === 'object' ? (body.seo as Record<string, string>) : { title: `${name} | DAD Explore`, description: String(body.summary || '') }),
            ...(body.description ? { descriptionEn: String(body.description) } : {}),
            ...(body.descriptionVi ? { descriptionVi: String(body.descriptionVi) } : {}),
            ...(body.departureTime ? { departureTime: String(body.departureTime) } : {}),
            ...(body.departureTimeVi ? { departureTimeVi: String(body.departureTimeVi) } : {}),
            ...(body.groupSize ? { groupSize: String(body.groupSize) } : {}),
            ...(body.groupSizeVi ? { groupSizeVi: String(body.groupSizeVi) } : {}),
            ...(body.vehicle ? { vehicle: String(body.vehicle) } : {}),
            ...(body.vehicleVi ? { vehicleVi: String(body.vehicleVi) } : {}),
            ...(body.cancellationPolicyEn ? { cancellationPolicyEn: String(body.cancellationPolicyEn) } : {}),
            ...(body.cancellationPolicyVi ? { cancellationPolicyVi: String(body.cancellationPolicyVi) } : {}),
            ...(body.imageAltVi ? { imageAltVi: String(body.imageAltVi) } : {}),
            ...(Array.isArray(body.destinations) ? { destinationsJson: JSON.stringify(body.destinations) } : {}),
            ...(Array.isArray(body.faqs) ? { faqsJson: JSON.stringify(body.faqs) } : {}),
          }),
          body.featured ? 1 : 0,
          body.active === false ? 0 : 1,
          Number(body.sortOrder ?? 0)
        )
        .run()
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return ctx.json({ error: `Tour slug "${slug}" is already in use.` }, 409)
      }
      throw err
    }

    // Keep pricing_rules synced if manager/super_admin edits tour pricing
    if (body.pricing && hasPermission(ctx.user.role, 'pricing:write')) {
      const p = body.pricing as Record<string, unknown>
      const mode = p.mode === 'fixed' ? 'fixed' : 'contact'
      await db
        .prepare(
          `INSERT INTO pricing_rules (
            id, entity_type, entity_id, pricing_mode, unit, amount_usd, original_amount_usd,
            child_multiplier, weekend_surcharge_pct, holiday_surcharge_pct, needs_confirmation, note_en, note_vi, updated_at
          ) VALUES (?, 'tour', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(entity_type, entity_id) DO UPDATE SET
            pricing_mode = excluded.pricing_mode, unit = excluded.unit, amount_usd = excluded.amount_usd,
            original_amount_usd = excluded.original_amount_usd, child_multiplier = excluded.child_multiplier,
            weekend_surcharge_pct = excluded.weekend_surcharge_pct, holiday_surcharge_pct = excluded.holiday_surcharge_pct,
            needs_confirmation = excluded.needs_confirmation, note_en = excluded.note_en, note_vi = excluded.note_vi, updated_at = datetime('now')`
        )
        .bind(
          `tour-${id}`,
          id,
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
    }

    await ctx.audit(existing ? 'UPDATE_TOUR' : 'CREATE_TOUR', 'tour', id, { slug, name })
    const saved = await db.prepare('SELECT * FROM tours WHERE id = ?').bind(id).first<Record<string, unknown>>()
    return ctx.json({ ok: true, tour: saved ? mapTourRow(saved) : null }, existing ? 200 : 201)
  }

  if (path.startsWith('/api/admin/tours/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/tours/'.length))
    const bookingCount = await db
      .prepare('SELECT COUNT(*) AS cnt FROM bookings WHERE tour_id = ?')
      .bind(id)
      .first<{ cnt: number }>()
    const force = url.searchParams.get('force') === '1'
    if (Number(bookingCount?.cnt ?? 0) > 0 && !force) {
      // Safely archive (hide) instead of deleting referenced tour
      await db.prepare("UPDATE tours SET active = 0, updated_at = datetime('now') WHERE id = ?").bind(id).run()
      await ctx.audit('ARCHIVE_TOUR', 'tour', id, { linkedBookings: bookingCount?.cnt })
      return ctx.json({ ok: true, archived: true, linkedBookings: bookingCount?.cnt })
    }
    await db.prepare('DELETE FROM tours WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_TOUR', 'tour', id)
    return ctx.json({ ok: true, deleted: true })
  }

  // ------------------------------------------------------------------
  // 2. VEHICLES CMS CRUD
  // ------------------------------------------------------------------
  if (path === '/api/admin/vehicles' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM vehicles ORDER BY sort_order ASC, seats ASC').all<Record<string, unknown>>()
    return ctx.json({ vehicles: (rows.results ?? []).map(mapVehicleRow) })
  }

  if (path === '/api/admin/vehicles' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(200_000)
    if (!body) return ctx.json({ error: 'Invalid JSON' }, 400)
    const id = String(body.id || '').trim() || `veh-${crypto.randomUUID().slice(0, 8)}`
    const slug = sanitizeSlug(String(body.slug || body.nameEn || id))
    const nameEn = String(body.nameEn || '').trim()
    if (!nameEn || !slug) return ctx.json({ error: 'Vehicle name and slug required' }, 400)
    const image = String(body.image || '/images/fleet-cars.webp').trim()
    if (!isSafeUrl(image)) return ctx.json({ error: 'Invalid image URL' }, 400)

    await db
      .prepare(
        `INSERT INTO vehicles (
          id, slug, name_en, name_vi, seats, passengers_label, passengers_label_vi,
          luggage_en, luggage_vi, examples_en, examples_vi, image, image_alt,
          service_areas_en_json, service_areas_vi_json, features_en_json, features_vi_json,
          pricing_json, active, sort_order, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(id) DO UPDATE SET
          slug = excluded.slug, name_en = excluded.name_en, name_vi = excluded.name_vi, seats = excluded.seats,
          passengers_label = excluded.passengers_label, passengers_label_vi = excluded.passengers_label_vi,
          luggage_en = excluded.luggage_en, luggage_vi = excluded.luggage_vi,
          examples_en = excluded.examples_en, examples_vi = excluded.examples_vi,
          image = excluded.image, image_alt = excluded.image_alt,
          service_areas_en_json = excluded.service_areas_en_json, service_areas_vi_json = excluded.service_areas_vi_json,
          features_en_json = excluded.features_en_json, features_vi_json = excluded.features_vi_json,
          pricing_json = excluded.pricing_json, active = excluded.active, sort_order = excluded.sort_order, updated_at = datetime('now')`
      )
      .bind(
        id,
        slug,
        nameEn,
        String(body.nameVi || nameEn),
        Math.max(1, Number(body.seats) || 4),
        String(body.passengersLabel || ''),
        String(body.passengersLabelVi || body.passengersLabel || ''),
        String(body.luggageEn || ''),
        String(body.luggageVi || body.luggageEn || ''),
        body.examplesEn ? String(body.examplesEn) : null,
        body.examplesVi ? String(body.examplesVi) : null,
        image,
        body.imageAlt ? String(body.imageAlt) : null,
        JSON.stringify(Array.isArray(body.serviceAreasEn) ? body.serviceAreasEn : []),
        JSON.stringify(Array.isArray(body.serviceAreasVi) ? body.serviceAreasVi : []),
        JSON.stringify(Array.isArray(body.featuresEn) ? body.featuresEn : []),
        JSON.stringify(Array.isArray(body.featuresVi) ? body.featuresVi : []),
        JSON.stringify(body.pricing ?? { mode: 'contact', unit: 'per_vehicle' }),
        body.active === false ? 0 : 1,
        Number(body.sortOrder ?? 0)
      )
      .run()
    await ctx.audit('SAVE_VEHICLE', 'vehicle', id, { nameEn })
    const saved = await db.prepare('SELECT * FROM vehicles WHERE id = ?').bind(id).first<Record<string, unknown>>()
    return ctx.json({ ok: true, vehicle: saved ? mapVehicleRow(saved) : null })
  }

  if (path.startsWith('/api/admin/vehicles/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/vehicles/'.length))
    await db.prepare('DELETE FROM vehicles WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_VEHICLE', 'vehicle', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 3. DESTINATIONS CMS CRUD
  // ------------------------------------------------------------------
  if (path === '/api/admin/destinations' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM destinations ORDER BY sort_order ASC').all<Record<string, unknown>>()
    return ctx.json({ destinations: (rows.results ?? []).map(mapDestinationRow) })
  }

  if (path === '/api/admin/destinations' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(200_000)
    if (!body) return ctx.json({ error: 'Invalid JSON' }, 400)
    const id = String(body.id || '').trim() || `dest-${crypto.randomUUID().slice(0, 8)}`
    const slug = sanitizeSlug(String(body.slug || body.nameEn || id))
    const nameEn = String(body.nameEn || '').trim()
    if (!nameEn || !slug) return ctx.json({ error: 'Destination name and slug required' }, 400)
    const image = String(body.image || '/images/danang-city.webp').trim()
    if (!isSafeUrl(image)) return ctx.json({ error: 'Invalid image URL' }, 400)

    const existingDest = await db.prepare('SELECT slug FROM destinations WHERE id = ?').bind(id).first<{ slug: string }>()
    if (existingDest && existingDest.slug !== slug) {
      await db
        .prepare(
          'INSERT INTO slug_redirects (id, entity_type, old_slug, new_slug) VALUES (?, ?, ?, ?) ON CONFLICT(entity_type, old_slug) DO UPDATE SET new_slug = excluded.new_slug'
        )
        .bind(crypto.randomUUID(), 'destination', existingDest.slug, slug)
        .run()
    }

    try {
      await db
        .prepare(
          `INSERT INTO destinations (
            id, slug, name_en, name_vi, subtitle_en, subtitle_vi, description_en, description_vi,
            highlights_json, image, image_alt, image_alt_vi, related_tour_slug, published, sort_order, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            slug = excluded.slug, name_en = excluded.name_en, name_vi = excluded.name_vi,
            subtitle_en = excluded.subtitle_en, subtitle_vi = excluded.subtitle_vi,
            description_en = excluded.description_en, description_vi = excluded.description_vi,
            highlights_json = excluded.highlights_json, image = excluded.image,
            image_alt = excluded.image_alt, image_alt_vi = excluded.image_alt_vi,
            related_tour_slug = excluded.related_tour_slug, published = excluded.published,
            sort_order = excluded.sort_order, updated_at = datetime('now')`
        )
        .bind(
          id,
          slug,
          nameEn,
          String(body.nameVi || nameEn),
          body.subtitleEn ? String(body.subtitleEn) : null,
          body.subtitleVi ? String(body.subtitleVi) : null,
          String(body.descriptionEn || ''),
          String(body.descriptionVi || body.descriptionEn || ''),
          JSON.stringify(Array.isArray(body.highlights) ? body.highlights : []),
          image,
          body.imageAlt ? String(body.imageAlt) : null,
          body.imageAltVi ? String(body.imageAltVi) : null,
          body.relatedTourSlug ? String(body.relatedTourSlug) : null,
          body.published === false ? 0 : 1,
          Number(body.sortOrder ?? 0)
        )
        .run()
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return ctx.json({ error: `Destination slug "${slug}" is already in use.` }, 409)
      }
      throw err
    }
    await ctx.audit('SAVE_DESTINATION', 'destination', id, { nameEn })
    return ctx.json({ ok: true, id, slug })
  }

  if (path.startsWith('/api/admin/destinations/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/destinations/'.length))
    await db.prepare('DELETE FROM destinations WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_DESTINATION', 'destination', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 4. REVIEWS & FAQS & CMS SECTIONS
  // ------------------------------------------------------------------
  if (path === '/api/admin/reviews' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db
      .prepare('SELECT * FROM reviews ORDER BY is_highlight DESC, created_at DESC')
      .all<Record<string, unknown>>()
      .catch(() => db.prepare('SELECT * FROM reviews ORDER BY created_at DESC').all<Record<string, unknown>>())
    return ctx.json({
      reviews: (rows.results ?? []).map(r => ({
        id: r.id,
        name: r.name,
        country: r.country,
        category: r.category,
        text: r.text_en,
        textVi: r.text_vi,
        isSample: Boolean(r.is_sample),
        published: Boolean(r.published),
        rating: Number(r.rating) >= 1 && Number(r.rating) <= 5 ? Number(r.rating) : 5,
        imageUrl: typeof r.image_url === 'string' && r.image_url.trim() ? r.image_url : undefined,
        isHighlight: Boolean(r.is_highlight),
        channel: typeof r.channel === 'string' && r.channel.trim() ? r.channel : undefined,
        sourceLang: typeof r.source_lang === 'string' && r.source_lang.trim() ? r.source_lang : undefined,
      })),
    })
  }

  if (path === '/api/admin/reviews' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(50_000)
    if (!body || !String(body.name || '').trim()) return ctx.json({ error: 'Reviewer name required' }, 400)
    const id = String(body.id || '').trim() || `rev-${crypto.randomUUID().slice(0, 8)}`
    const ratingNum = Math.min(5, Math.max(1, Math.round(Number(body.rating) || 5)))
    const rawImageUrl = typeof body.imageUrl === 'string' && body.imageUrl.trim() ? body.imageUrl.trim().slice(0, 1000) : null
    if (rawImageUrl && !isSafeUrl(rawImageUrl)) {
      return ctx.json({ error: 'Invalid image URL' }, 400)
    }
    const imageUrl = rawImageUrl
    const isHighlight = body.isHighlight ? 1 : 0
    const channel = typeof body.channel === 'string' && body.channel.trim() ? body.channel.trim().slice(0, 60) : null
    const sourceLang = typeof body.sourceLang === 'string' && body.sourceLang.trim() ? body.sourceLang.trim().slice(0, 16) : null
    try {
      await db
        .prepare(
          `INSERT INTO reviews (id, name, country, category, text_en, text_vi, is_sample, published, rating, image_url, is_highlight, channel, source_lang)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name = excluded.name, country = excluded.country, category = excluded.category,
             text_en = excluded.text_en, text_vi = excluded.text_vi, is_sample = excluded.is_sample, published = excluded.published,
             rating = excluded.rating, image_url = excluded.image_url, is_highlight = excluded.is_highlight,
             channel = excluded.channel, source_lang = excluded.source_lang`
        )
        .bind(
          id,
          String(body.name).trim(),
          String(body.country || 'International').trim(),
          String(body.category || 'City Tours').trim(),
          String(body.text || ''),
          String(body.textVi || body.text || ''),
          body.isSample ? 1 : 0,
          body.published === false ? 0 : 1,
          ratingNum,
          imageUrl,
          isHighlight,
          channel,
          sourceLang
        )
        .run()
    } catch {
      await db
        .prepare(
          `INSERT INTO reviews (id, name, country, category, text_en, text_vi, is_sample, published)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name = excluded.name, country = excluded.country, category = excluded.category,
             text_en = excluded.text_en, text_vi = excluded.text_vi, is_sample = excluded.is_sample, published = excluded.published`
        )
        .bind(
          id,
          String(body.name).trim(),
          String(body.country || 'International').trim(),
          String(body.category || 'City Tours').trim(),
          String(body.text || ''),
          String(body.textVi || body.text || ''),
          body.isSample ? 1 : 0,
          body.published === false ? 0 : 1
        )
        .run()
    }
    await ctx.audit('SAVE_REVIEW', 'review', id, { name: body.name, isHighlight: Boolean(isHighlight) })
    return ctx.json({ ok: true, id })
  }

  if (path.startsWith('/api/admin/reviews/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/reviews/'.length))
    await db.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_REVIEW', 'review', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/faqs' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC').all<Record<string, unknown>>()
    return ctx.json({
      faqs: (rows.results ?? []).map(f => ({
        id: f.id,
        topic: f.topic,
        qEn: f.q_en,
        qVi: f.q_vi,
        aEn: f.a_en,
        aVi: f.a_vi,
        sortOrder: Number(f.sort_order ?? 0),
        published: Boolean(f.published),
      })),
    })
  }

  if (path === '/api/admin/faqs' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(50_000)
    if (!body || !String(body.qEn || '').trim()) return ctx.json({ error: 'Question (EN) required' }, 400)
    const id = String(body.id || '').trim() || `faq-${crypto.randomUUID().slice(0, 8)}`
    await db
      .prepare(
        `INSERT INTO faqs (id, topic, q_en, q_vi, a_en, a_vi, sort_order, published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           topic = excluded.topic, q_en = excluded.q_en, q_vi = excluded.q_vi,
           a_en = excluded.a_en, a_vi = excluded.a_vi, sort_order = excluded.sort_order, published = excluded.published`
      )
      .bind(
        id,
        String(body.topic || 'General').trim(),
        String(body.qEn).trim(),
        String(body.qVi || body.qEn).trim(),
        String(body.aEn || '').trim(),
        String(body.aVi || body.aEn || '').trim(),
        Number(body.sortOrder ?? 0),
        body.published === false ? 0 : 1
      )
      .run()
    await ctx.audit('SAVE_FAQ', 'faq', id, { topic: body.topic })
    return ctx.json({ ok: true, id })
  }

  if (path.startsWith('/api/admin/faqs/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/faqs/'.length))
    await db.prepare('DELETE FROM faqs WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_FAQ', 'faq', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/cms-sections' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM cms_sections ORDER BY slug ASC').all<Record<string, unknown>>()
    return ctx.json({
      sections: (rows.results ?? []).map(s => ({
        id: s.id,
        slug: s.slug,
        titleEn: s.title_en,
        titleVi: s.title_vi,
        content: safeJsonParse(s.content_json, {}),
        updatedAt: s.updated_at,
      })),
    })
  }

  if (path === '/api/admin/cms-sections' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(200_000)
    const slug = sanitizeSlug(String(body?.slug || ''))
    if (!body || !slug) return ctx.json({ error: 'Section slug required' }, 400)
    const id = String(body.id || slug)
    await db
      .prepare(
        `INSERT INTO cms_sections (id, slug, title_en, title_vi, content_json, updated_at)
         VALUES (?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(slug) DO UPDATE SET
           title_en = excluded.title_en, title_vi = excluded.title_vi,
           content_json = excluded.content_json, updated_at = datetime('now')`
      )
      .bind(id, slug, String(body.titleEn || ''), String(body.titleVi || ''), JSON.stringify(body.content ?? {}))
      .run()
    await ctx.audit('SAVE_CMS_SECTION', 'cms_section', slug)
    return ctx.json({ ok: true, slug })
  }

  // ------------------------------------------------------------------
  // 5. BLOGS & PRESS MEDIA & SLUG REDIRECTS
  // ------------------------------------------------------------------
  if (path === '/api/admin/blogs' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM blogs ORDER BY created_at DESC').all<Record<string, unknown>>()
    return ctx.json({ blogs: (rows.results ?? []).map(mapBlogRow) })
  }

  if (path === '/api/admin/blogs' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(512_000)
    if (!body || !String(body.titleEn || '').trim()) return ctx.json({ error: 'Blog title (EN) required' }, 400)
    const id = String(body.id || '').trim() || `blog-${crypto.randomUUID().slice(0, 8)}`
    const slug = sanitizeSlug(String(body.slug || body.titleEn || id))
    const published = body.published ? 1 : 0
    const existingBlog = await db.prepare('SELECT slug FROM blogs WHERE id = ?').bind(id).first<{ slug: string }>()
    if (existingBlog && existingBlog.slug !== slug) {
      await db
        .prepare(
          'INSERT INTO slug_redirects (id, entity_type, old_slug, new_slug) VALUES (?, ?, ?, ?) ON CONFLICT(entity_type, old_slug) DO UPDATE SET new_slug = excluded.new_slug'
        )
        .bind(crypto.randomUUID(), 'blog', existingBlog.slug, slug)
        .run()
    }

    try {
      await db
        .prepare(
          `INSERT INTO blogs (
            id, slug, title_en, title_vi, excerpt_en, excerpt_vi, content_en, content_vi,
            category, cover_image, cover_alt, author, seo_json, published, published_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            slug = excluded.slug, title_en = excluded.title_en, title_vi = excluded.title_vi,
            excerpt_en = excluded.excerpt_en, excerpt_vi = excluded.excerpt_vi,
            content_en = excluded.content_en, content_vi = excluded.content_vi,
            category = excluded.category, cover_image = excluded.cover_image, cover_alt = excluded.cover_alt,
            author = excluded.author, seo_json = excluded.seo_json, published = excluded.published,
            published_at = COALESCE(blogs.published_at, excluded.published_at), updated_at = datetime('now')`
        )
        .bind(
          id,
          slug,
          String(body.titleEn).trim(),
          String(body.titleVi || body.titleEn).trim(),
          String(body.excerptEn || ''),
          String(body.excerptVi || body.excerptEn || ''),
          String(body.contentEn || ''),
          String(body.contentVi || body.contentEn || ''),
          String(body.category || 'Travel Guide'),
          body.coverImage && isSafeUrl(String(body.coverImage)) ? String(body.coverImage) : null,
          body.coverAlt ? String(body.coverAlt) : null,
          String(body.author || 'DAD Explore Team'),
          JSON.stringify(body.seo ?? {}),
          published,
          published ? new Date().toISOString().slice(0, 10) : null
        )
        .run()
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return ctx.json({ error: `Blog slug "${slug}" is already in use.` }, 409)
      }
      throw err
    }
    await ctx.audit('SAVE_BLOG', 'blog', id, { slug, published })
    return ctx.json({ ok: true, id, slug })
  }

  if (path.startsWith('/api/admin/blogs/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/blogs/'.length))
    await db.prepare('DELETE FROM blogs WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_BLOG', 'blog', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/press-media' && method === 'GET') {
    const deny = requirePerm(ctx, 'cms:read')
    if (deny) return deny
    const rows = await db.prepare('SELECT * FROM press_media ORDER BY sort_order ASC, created_at DESC').all<Record<string, unknown>>()
    return ctx.json({ items: (rows.results ?? []).map(mapPressRow) })
  }

  if (path === '/api/admin/press-media' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'cms:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(50_000)
    if (!body || !String(body.outlet || '').trim()) return ctx.json({ error: 'Outlet name required' }, 400)
    const id = String(body.id || '').trim() || `press-${crypto.randomUUID().slice(0, 8)}`
    if (body.url && !isSafeUrl(String(body.url))) return ctx.json({ error: 'Invalid URL' }, 400)
    await db
      .prepare(
        `INSERT INTO press_media (id, outlet, title_en, title_vi, summary_en, summary_vi, url, image, published_date, published, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           outlet = excluded.outlet, title_en = excluded.title_en, title_vi = excluded.title_vi,
           summary_en = excluded.summary_en, summary_vi = excluded.summary_vi, url = excluded.url,
           image = excluded.image, published_date = excluded.published_date, published = excluded.published, sort_order = excluded.sort_order`
      )
      .bind(
        id,
        String(body.outlet).trim(),
        String(body.titleEn || '').trim(),
        String(body.titleVi || body.titleEn || '').trim(),
        body.summaryEn ? String(body.summaryEn) : null,
        body.summaryVi ? String(body.summaryVi) : null,
        body.url ? String(body.url) : null,
        body.image && isSafeUrl(String(body.image)) ? String(body.image) : null,
        body.publishedDate ? String(body.publishedDate) : null,
        body.published === false ? 0 : 1,
        Number(body.sortOrder ?? 0)
      )
      .run()
    await ctx.audit('SAVE_PRESS_MEDIA', 'press_media', id)
    return ctx.json({ ok: true, id })
  }

  if (path.startsWith('/api/admin/press-media/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'cms:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/press-media/'.length))
    await db.prepare('DELETE FROM press_media WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_PRESS_MEDIA', 'press_media', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 6. MEDIA LIBRARY (IMAGEKIT - LIST, UPDATE ALT/CATEGORY, DELETE WITH USAGE CHECK)
  // ------------------------------------------------------------------
  if (path === '/api/admin/media' && method === 'GET') {
    const deny = requirePerm(ctx, 'media:read')
    if (deny) return deny
    const rows = await db
      .prepare(
        'SELECT id, r2_key AS key, imagekit_file_id AS fileId, url, provider, content_type AS contentType, size_bytes AS sizeBytes, alt_en AS altEn, alt_vi AS altVi, category, uploaded_by AS uploadedBy, created_at AS createdAt FROM media_assets ORDER BY created_at DESC LIMIT 300'
      )
      .all<Record<string, unknown>>()
    return ctx.json({
      storageProvider: 'imagekit',
      configured: Boolean(ctx.imagekit && isImageKitConfigured(ctx.imagekit)),
      items: (rows.results ?? []).map(r => ({
        ...r,
        provider: String(r.provider || 'imagekit'),
        url: resolveMediaUrl(
          { key: String(r.key), url: r.url ? String(r.url) : null },
          ctx.imagekit?.urlEndpoint
        ),
      })),
    })
  }

  if (path.startsWith('/api/admin/media/') && method === 'PATCH') {
    const deny = requirePerm(ctx, 'media:upload')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/media/'.length))
    const body = await ctx.readJson<{ altEn?: string; altVi?: string; category?: string }>(20_000)
    if (!body) return ctx.json({ error: 'Invalid JSON' }, 400)
    await db
      .prepare('UPDATE media_assets SET alt_en = ?, alt_vi = ?, category = ? WHERE id = ?')
      .bind(body.altEn ?? null, body.altVi ?? null, body.category ?? 'general', id)
      .run()
    await ctx.audit('UPDATE_MEDIA', 'media', id)
    return ctx.json({ ok: true })
  }

  if (path.startsWith('/api/admin/media/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'media:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/media/'.length))
    const asset = await db
      .prepare('SELECT id, r2_key, imagekit_file_id, url FROM media_assets WHERE id = ?')
      .bind(id)
      .first<{ id: string; r2_key: string; imagekit_file_id?: string | null; url?: string | null }>()
    if (!asset) return ctx.json({ error: 'Media asset not found' }, 404)
    const legacyUrl = `/api/media/${asset.r2_key}`
    const primaryUrl = resolveMediaUrl({ key: asset.r2_key, url: asset.url }, ctx.imagekit?.urlEndpoint)
    const likePrimary = `%${primaryUrl}%`
    const likeLegacy = `%${legacyUrl}%`
    const [tourRef, vehRef, destRef, blogRef, pressRef, settingsRef] = await Promise.all([
      db
        .prepare('SELECT COUNT(*) AS cnt FROM tours WHERE image IN (?, ?) OR gallery_json LIKE ? OR gallery_json LIKE ?')
        .bind(primaryUrl, legacyUrl, likePrimary, likeLegacy)
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM vehicles WHERE image IN (?, ?)')
        .bind(primaryUrl, legacyUrl)
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM destinations WHERE image IN (?, ?)')
        .bind(primaryUrl, legacyUrl)
        .first<{ cnt: number }>(),
      db
        .prepare(
          'SELECT COUNT(*) AS cnt FROM blogs WHERE cover_image IN (?, ?) OR content_en LIKE ? OR content_en LIKE ? OR content_vi LIKE ? OR content_vi LIKE ?'
        )
        .bind(primaryUrl, legacyUrl, likePrimary, likeLegacy, likePrimary, likeLegacy)
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM press_media WHERE image IN (?, ?)')
        .bind(primaryUrl, legacyUrl)
        .first<{ cnt: number }>(),
      db
        .prepare('SELECT COUNT(*) AS cnt FROM site_settings WHERE value LIKE ? OR value LIKE ?')
        .bind(likePrimary, likeLegacy)
        .first<{ cnt: number }>(),
    ])
    const usages =
      Number(tourRef?.cnt ?? 0) +
      Number(vehRef?.cnt ?? 0) +
      Number(destRef?.cnt ?? 0) +
      Number(blogRef?.cnt ?? 0) +
      Number(pressRef?.cnt ?? 0) +
      Number(settingsRef?.cnt ?? 0)
    const force = url.searchParams.get('force') === '1'
    if (usages > 0 && !force) {
      return ctx.json({ error: 'Media is currently in use by published content.', inUseCount: usages }, 409)
    }
    if (asset.imagekit_file_id && ctx.imagekit?.privateKey) {
      const delRes = await deleteFromImageKit(ctx.imagekit.privateKey, asset.imagekit_file_id)
      if (!delRes.ok) {
        return ctx.json({ error: delRes.error }, 502)
      }
    }
    await db.prepare('DELETE FROM media_assets WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_MEDIA', 'media', asset.r2_key, {
      provider: 'imagekit',
      fileId: asset.imagekit_file_id ?? null,
      force,
      usages,
    })
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 7. NEWSLETTER CRUD
  // ------------------------------------------------------------------
  if (path === '/api/admin/newsletter' && method === 'GET') {
    const deny = requirePerm(ctx, 'newsletter:read')
    if (deny) return deny
    const rows = await db
      .prepare('SELECT id, email, lang, status, source, created_at AS createdAt FROM newsletter_subscribers ORDER BY created_at DESC LIMIT 500')
      .all()
    return ctx.json({ subscribers: rows.results ?? [] })
  }

  if (path === '/api/admin/newsletter' && method === 'POST') {
    const deny = requirePerm(ctx, 'newsletter:write')
    if (deny) return deny
    const body = await ctx.readJson<{ email?: string; lang?: string; source?: string }>(10_000)
    const email = normalizeEmail(body?.email)
    if (!email || !isValidEmail(email)) return ctx.json({ error: 'Valid email required' }, 400)
    const id = crypto.randomUUID()
    await db
      .prepare(
        "INSERT INTO newsletter_subscribers (id, email, lang, status, source) VALUES (?, ?, ?, 'active', ?) ON CONFLICT(email) DO UPDATE SET status = 'active', lang = excluded.lang"
      )
      .bind(id, email, body?.lang === 'vi' ? 'vi' : 'en', String(body?.source || 'admin'))
      .run()
    await ctx.audit('ADD_SUBSCRIBER', 'newsletter', email)
    return ctx.json({ ok: true, email }, 201)
  }

  if (path.startsWith('/api/admin/newsletter/') && method === 'PATCH') {
    const deny = requirePerm(ctx, 'newsletter:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/newsletter/'.length))
    const body = await ctx.readJson<{ status?: string }>(10_000)
    const status = body?.status === 'unsubscribed' ? 'unsubscribed' : 'active'
    await db.prepare('UPDATE newsletter_subscribers SET status = ? WHERE id = ?').bind(status, id).run()
    await ctx.audit('UPDATE_SUBSCRIBER', 'newsletter', id, { status })
    return ctx.json({ ok: true, status })
  }

  if (path.startsWith('/api/admin/newsletter/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'newsletter:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/newsletter/'.length))
    await db.prepare('DELETE FROM newsletter_subscribers WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_SUBSCRIBER', 'newsletter', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 8. QUOTATIONS (MULTI-VERSION, LINKED TO D1 `quotations` TABLE)
  // ------------------------------------------------------------------
  const quoteMatch = path.match(/^\/api\/admin\/bookings\/([^/]+)\/quotations$/)
  if (quoteMatch && method === 'GET') {
    const deny = requirePerm(ctx, 'bookings:read')
    if (deny) return deny
    const bookingId = decodeURIComponent(quoteMatch[1])
    const rows = await db
      .prepare('SELECT * FROM quotations WHERE booking_id = ? ORDER BY version DESC, created_at DESC')
      .bind(bookingId)
      .all<Record<string, unknown>>()
    return ctx.json({ quotations: (rows.results ?? []).map(mapQuotationRow) })
  }

  if (quoteMatch && method === 'POST') {
    const deny = requirePerm(ctx, 'quotations:write')
    if (deny) return deny
    const bookingId = decodeURIComponent(quoteMatch[1])
    const booking = await db
      .prepare('SELECT id, booking_code, status, currency FROM bookings WHERE id = ?')
      .bind(bookingId)
      .first<{ id: string; booking_code: string; status: string; currency: string }>()
    if (!booking) return ctx.json({ error: 'Booking not found' }, 404)

    const body = await ctx.readJson<{
      items?: { label: string; qty: number; unitPriceUsd: number }[]
      discountUsd?: number
      validUntil?: string
      notes?: string
      status?: string
    }>(100_000)
    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      return ctx.json({ error: 'At least one line item is required' }, 400)
    }

    const cleanItems = body.items
      .map(it => {
        const qty = Number(it.qty)
        const unitPriceUsd = Number(it.unitPriceUsd)
        return {
          label: String(it.label || '').trim().slice(0, 200),
          qty: Number.isFinite(qty) && qty > 0 ? qty : 0,
          unitPriceUsd: Number.isFinite(unitPriceUsd) && unitPriceUsd >= 0 ? unitPriceUsd : -1,
        }
      })
      .filter(it => it.label && it.qty > 0 && it.unitPriceUsd >= 0)
    if (cleanItems.length === 0) return ctx.json({ error: 'Valid line items required' }, 400)

    const subtotal = cleanItems.reduce((sum, it) => sum + it.qty * it.unitPriceUsd, 0)
    const rawDiscount = body.discountUsd !== undefined ? Number(body.discountUsd) : 0
    if (!Number.isFinite(rawDiscount) || rawDiscount < 0) {
      return ctx.json({ error: 'Discount must be a finite non-negative number' }, 400)
    }
    const discountUsd = rawDiscount
    const totalUsd = Math.max(0, Math.round((subtotal - discountUsd) * 100) / 100)
    const maxVerRow = await db
      .prepare('SELECT COALESCE(MAX(version), 0) AS maxVer FROM quotations WHERE booking_id = ?')
      .bind(bookingId)
      .first<{ maxVer: number }>()
    const nextVersion = Number(maxVerRow?.maxVer ?? 0) + 1
    const qStatus = body.status && VALID_QUOTATION_STATUSES.has(body.status) ? body.status : 'sent'
    const id = `qt-${crypto.randomUUID().slice(0, 12)}`
    const shouldSyncBookingPrice = qStatus === 'sent' || qStatus === 'accepted'
    const nextBookingStatus =
      qStatus === 'sent' && ['new_inquiry', 'pending'].includes(booking.status)
        ? 'quotation_sent'
        : qStatus === 'accepted' && !['completed', 'cancelled'].includes(booking.status)
          ? 'confirmed'
          : booking.status

    const stmts: D1PreparedStatement[] = [
      db
        .prepare(
          `INSERT INTO quotations (
            id, booking_id, version, total_usd, discount_usd, currency, line_items_json,
            notes, valid_until, status, sent_at, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          bookingId,
          nextVersion,
          totalUsd,
          discountUsd,
          booking.currency || 'USD',
          JSON.stringify(cleanItems),
          body.notes ? String(body.notes).trim() : null,
          body.validUntil ? String(body.validUntil).trim() : null,
          qStatus,
          shouldSyncBookingPrice ? new Date().toISOString().replace('T', ' ').slice(0, 19) : null,
          ctx.user.email
        ),
      db
        .prepare(
          'INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)'
        )
        .bind(
          bookingId,
          booking.status,
          nextBookingStatus,
          ctx.user.email,
          `Quotation v${nextVersion} (${qStatus}): $${totalUsd.toFixed(2)}`
        ),
    ]

    if (shouldSyncBookingPrice) {
      stmts.push(
        db
          .prepare("UPDATE bookings SET quoted_total_usd = ?, status = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(totalUsd, nextBookingStatus, bookingId)
      )
    }

    await db.batch(stmts)

    await ctx.audit('CREATE_QUOTATION', 'quotation', id, { bookingCode: booking.booking_code, version: nextVersion, totalUsd, status: qStatus })
    const saved = await db.prepare('SELECT * FROM quotations WHERE id = ?').bind(id).first<Record<string, unknown>>()
    return ctx.json({ ok: true, quotation: saved ? mapQuotationRow(saved) : null, bookingStatus: nextBookingStatus }, 201)
  }

  if (path.startsWith('/api/admin/quotations/') && method === 'PATCH') {
    const deny = requirePerm(ctx, 'quotations:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/quotations/'.length))
    const body = await ctx.readJson<{ status?: string; notes?: string }>(20_000)
    if (!body?.status || !VALID_QUOTATION_STATUSES.has(body.status)) {
      return ctx.json({ error: 'Valid quotation status required' }, 400)
    }
    const existingQuote = await db
      .prepare('SELECT id, booking_id, version, total_usd, status FROM quotations WHERE id = ?')
      .bind(id)
      .first<{ id: string; booking_id: string; version: number; total_usd: number; status: string }>()
    if (!existingQuote) return ctx.json({ error: 'Quotation not found' }, 404)

    const stmts: D1PreparedStatement[] = [
      db
        .prepare(
          `UPDATE quotations
           SET status = ?, notes = COALESCE(?, notes),
               sent_at = CASE WHEN ? = 'sent' AND sent_at IS NULL THEN datetime('now') ELSE sent_at END,
               responded_at = CASE WHEN ? IN ('accepted','rejected') THEN datetime('now') ELSE responded_at END,
               updated_at = datetime('now')
           WHERE id = ?`
        )
        .bind(body.status, body.notes ?? null, body.status, body.status, id),
    ]

    if (body.status === 'sent' || body.status === 'accepted') {
      const booking = await db
        .prepare('SELECT id, status FROM bookings WHERE id = ?')
        .bind(existingQuote.booking_id)
        .first<{ id: string; status: string }>()
      if (booking) {
        const nextBookingStatus =
          body.status === 'sent' && ['new_inquiry', 'pending'].includes(booking.status)
            ? 'quotation_sent'
            : body.status === 'accepted' && !['completed', 'cancelled'].includes(booking.status)
              ? 'confirmed'
              : booking.status
        stmts.push(
          db
            .prepare("UPDATE bookings SET quoted_total_usd = ?, status = ?, updated_at = datetime('now') WHERE id = ?")
            .bind(existingQuote.total_usd, nextBookingStatus, booking.id),
          db
            .prepare('INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, note) VALUES (?, ?, ?, ?, ?)')
            .bind(
              booking.id,
              booking.status,
              nextBookingStatus,
              ctx.user.email,
              `Quotation v${existingQuote.version} marked ${body.status}: $${Number(existingQuote.total_usd).toFixed(2)}`
            )
        )
      }
    }

    await db.batch(stmts)
    await ctx.audit('UPDATE_QUOTATION_STATUS', 'quotation', id, { status: body.status })
    return ctx.json({ ok: true, status: body.status })
  }

  // ------------------------------------------------------------------
  // 9. CRM: CUSTOMER DETAIL, CREATE, DELETE, INTERACTIONS, MERGE
  // ------------------------------------------------------------------
  if (path === '/api/admin/customers/merge' && method === 'POST') {
    const deny = requirePerm(ctx, 'customers:write')
    if (deny) return deny
    const body = await ctx.readJson<{ primaryId?: string; duplicateId?: string }>(10_000)
    if (!body?.primaryId || !body?.duplicateId || body.primaryId === body.duplicateId) {
      return ctx.json({ error: 'Distinct primaryId and duplicateId required' }, 400)
    }
    const [primary, duplicate] = await Promise.all([
      db.prepare('SELECT id FROM customers WHERE id = ?').bind(body.primaryId).first(),
      db.prepare('SELECT id FROM customers WHERE id = ?').bind(body.duplicateId).first(),
    ])
    if (!primary || !duplicate) return ctx.json({ error: 'Primary or duplicate customer not found' }, 404)
    await db.batch([
      db.prepare('UPDATE bookings SET customer_id = ? WHERE customer_id = ?').bind(body.primaryId, body.duplicateId),
      db.prepare('UPDATE customer_interactions SET customer_id = ? WHERE customer_id = ?').bind(body.primaryId, body.duplicateId),
      db.prepare('DELETE FROM customers WHERE id = ?').bind(body.duplicateId),
    ])
    await ctx.audit('MERGE_CUSTOMERS', 'customer', body.primaryId, { mergedFrom: body.duplicateId })
    return ctx.json({ ok: true })
  }

  const custInteractMatch = path.match(/^\/api\/admin\/customers\/([^/]+)\/interactions$/)
  if (custInteractMatch && method === 'POST') {
    const deny = requirePerm(ctx, 'customers:write')
    if (deny) return deny
    const customerId = decodeURIComponent(custInteractMatch[1])
    const custExists = await db.prepare('SELECT id FROM customers WHERE id = ?').bind(customerId).first()
    if (!custExists) return ctx.json({ error: 'Customer not found' }, 404)
    const body = await ctx.readJson<{ channel?: string; summary?: string }>(20_000)
    const summary = String(body?.summary || '').trim()
    if (!summary) return ctx.json({ error: 'Interaction summary required' }, 400)
    const channel = ['whatsapp', 'email', 'phone', 'note', 'in_person'].includes(String(body?.channel))
      ? String(body?.channel)
      : 'note'
    const id = crypto.randomUUID()
    await db
      .prepare('INSERT INTO customer_interactions (id, customer_id, channel, summary, created_by) VALUES (?, ?, ?, ?, ?)')
      .bind(id, customerId, channel, summary, ctx.user.email)
      .run()
    await ctx.audit('ADD_CUSTOMER_INTERACTION', 'customer', customerId, { channel })
    return ctx.json({ ok: true, id }, 201)
  }

  if (path === '/api/admin/customers' && method === 'POST') {
    const deny = requirePerm(ctx, 'customers:write')
    if (deny) return deny
    const body = await ctx.readJson<Record<string, unknown>>(20_000)
    const name = String(body?.name || '').trim()
    const rawPhone = String(body?.phone || '').trim()
    const phone = normalizePhone(rawPhone)
    if (!name || !rawPhone) return ctx.json({ error: 'Name and phone required' }, 400)
    if (!isValidPhone(rawPhone)) return ctx.json({ error: 'Invalid phone number format' }, 400)
    const email = normalizeEmail(body?.email)
    if (email && !isValidEmail(email)) return ctx.json({ error: 'Invalid email format' }, 400)
    const segment = body?.segment ? String(body.segment).trim().toLowerCase() : 'lead'
    if (!isValidCustomerSegment(segment)) return ctx.json({ error: 'Invalid customer segment' }, 400)
    const explicitId = String(body?.id || '').trim()
    if (!explicitId) {
      const dup = email
        ? await db.prepare('SELECT id FROM customers WHERE phone = ? OR lower(email) = ? LIMIT 1').bind(phone, email).first<{ id: string }>()
        : await db.prepare('SELECT id FROM customers WHERE phone = ? LIMIT 1').bind(phone).first<{ id: string }>()
      if (dup) {
        return ctx.json({ error: 'A customer with this phone or email already exists.', existingId: dup.id }, 409)
      }
    }
    const id = explicitId || `cust-${crypto.randomUUID().slice(0, 10)}`
    await db
      .prepare(
        `INSERT INTO customers (id, name, email, phone, country, segment, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name, email = excluded.email, phone = excluded.phone,
           country = excluded.country, segment = excluded.segment, notes = excluded.notes, updated_at = datetime('now')`
      )
      .bind(
        id,
        name,
        email,
        phone,
        body?.country ? String(body.country).trim() : null,
        segment,
        body?.notes ? String(body.notes).trim() : null
      )
      .run()
    await ctx.audit('SAVE_CUSTOMER', 'customer', id, { name })
    return ctx.json({ ok: true, id }, explicitId ? 200 : 201)
  }

  if (path.startsWith('/api/admin/customers/') && method === 'GET') {
    const deny = requirePerm(ctx, 'customers:read')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/customers/'.length))
    const [customer, bookings, interactions] = await Promise.all([
      db.prepare('SELECT id, name, email, phone, country, segment, notes, created_at AS createdAt FROM customers WHERE id = ?').bind(id).first(),
      db.prepare('SELECT id, booking_code AS bookingCode, tour_name AS tourName, travel_date AS travelDate, status, quoted_total_usd AS quotedTotalUsd, estimated_total_usd AS estimatedTotalUsd, created_at AS createdAt FROM bookings WHERE customer_id = ? ORDER BY created_at DESC').bind(id).all(),
      db.prepare('SELECT id, channel, summary, created_by AS createdBy, created_at AS createdAt FROM customer_interactions WHERE customer_id = ? ORDER BY created_at DESC LIMIT 50').bind(id).all(),
    ])
    if (!customer) return ctx.json({ error: 'Customer not found' }, 404)
    return ctx.json({
      customer,
      bookings: bookings.results ?? [],
      interactions: interactions.results ?? [],
    })
  }

  if (path.startsWith('/api/admin/customers/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'customers:delete')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/customers/'.length))
    const exists = await db.prepare('SELECT id FROM customers WHERE id = ?').bind(id).first()
    if (!exists) return ctx.json({ error: 'Customer not found' }, 404)
    const bk = await db.prepare('SELECT COUNT(*) AS cnt FROM bookings WHERE customer_id = ?').bind(id).first<{ cnt: number }>()
    if (Number(bk?.cnt ?? 0) > 0) {
      return ctx.json({ error: 'Cannot delete customer with existing bookings. Merge instead.' }, 409)
    }
    await db.prepare('DELETE FROM customers WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_CUSTOMER', 'customer', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 10. STAFF / RBAC MANAGEMENT
  // ------------------------------------------------------------------
  if (path === '/api/admin/users' && method === 'GET') {
    const deny = requirePerm(ctx, 'users:read')
    if (deny) return deny
    const rows = await db
      .prepare('SELECT id, email, name, role, active, created_at AS createdAt, updated_at AS updatedAt FROM users ORDER BY created_at ASC')
      .all<{ id: string; email: string; name: string; role: AdminRole; active: number; createdAt: string; updatedAt: string }>()
    const visible = (rows.results ?? []).filter(u =>
      ctx.user.role === 'super_admin' || canManageRole(ctx.user.role, u.role)
    )
    return ctx.json({ users: visible })
  }

  // Self-profile update for the currently authenticated admin user
  if (path === '/api/admin/me' && method === 'PATCH') {
    const body = await ctx.readJson<{ name?: string; email?: string; newPassword?: string }>(20_000)
    if (!body) return ctx.json({ error: 'Invalid JSON' }, 400)
    const nextName = body.name !== undefined ? String(body.name).trim() : ctx.user.name
    if (!nextName) return ctx.json({ error: 'Name is required' }, 400)
    let nextEmail = ctx.user.email
    if (body.email !== undefined && String(body.email).trim().length > 0) {
      const normalized = normalizeEmail(body.email)
      if (!normalized || !isValidEmail(normalized)) return ctx.json({ error: 'Valid email required' }, 400)
      if (normalized !== ctx.user.email.toLowerCase()) {
        const dup = await db.prepare('SELECT id FROM users WHERE lower(email) = ? AND id != ?').bind(normalized, ctx.user.id).first()
        if (dup) return ctx.json({ error: 'Email already exists' }, 409)
      }
      nextEmail = normalized
    }
    if (body.newPassword !== undefined && String(body.newPassword).length > 0) {
      if (String(body.newPassword).length < 8) return ctx.json({ error: 'Password must be at least 8 characters' }, 400)
      const pwHash = await hashPassword(String(body.newPassword))
      await db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(pwHash, ctx.user.id).run()
    }
    await db
      .prepare("UPDATE users SET name = ?, email = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextName, nextEmail, ctx.user.id)
      .run()
    await ctx.audit('UPDATE_SELF_PROFILE', 'user', nextEmail, { changedPassword: Boolean(body.newPassword) })
    return ctx.json({ ok: true, user: { id: ctx.user.id, email: nextEmail, name: nextName, role: ctx.user.role, active: ctx.user.active } })
  }

  if (path === '/api/admin/users' && method === 'POST') {
    const deny = requirePerm(ctx, 'users:write')
    if (deny) return deny
    const body = await ctx.readJson<{ email?: string; name?: string; role?: AdminRole; password?: string }>(20_000)
    const email = normalizeEmail(body?.email)
    const name = String(body?.name || '').trim()
    const password = String(body?.password || '')
    const requestedRole = body?.role === undefined ? 'staff' : body.role
    if (!VALID_ROLES.has(requestedRole as AdminRole)) {
      return ctx.json({ error: 'Invalid role' }, 400)
    }
    const role = requestedRole as AdminRole
    if (!canManageRole(ctx.user.role, role)) {
      return ctx.json({ error: 'You can only create accounts with equal or lower privileges than your role' }, 403)
    }
    if (!email || !isValidEmail(email) || !name) return ctx.json({ error: 'Valid email and name required' }, 400)
    if (password.length < 8) return ctx.json({ error: 'Password must be at least 8 characters' }, 400)
    const exists = await db.prepare('SELECT id FROM users WHERE lower(email) = ?').bind(email).first()
    if (exists) return ctx.json({ error: 'Email already exists' }, 409)
    const id = `usr-${crypto.randomUUID().slice(0, 10)}`
    const pwHash = await hashPassword(password)
    await db
      .prepare('INSERT INTO users (id, email, name, password_hash, role, active) VALUES (?, ?, ?, ?, ?, 1)')
      .bind(id, email, name, pwHash, role)
      .run()
    await ctx.audit('CREATE_USER', 'user', email, { role })
    return ctx.json({ ok: true, user: { id, email, name, role, active: 1 } }, 201)
  }

  const revokeMatch = path.match(/^\/api\/admin\/users\/([^/]+)\/revoke-sessions$/)
  if (revokeMatch && method === 'POST') {
    const deny = requirePerm(ctx, 'users:write')
    if (deny) return deny
    const id = decodeURIComponent(revokeMatch[1])
    const target = await db.prepare('SELECT id, role FROM users WHERE id = ?').bind(id).first<{ id: string; role: AdminRole }>()
    if (!target) return ctx.json({ error: 'User not found' }, 404)
    if (!canManageRole(ctx.user.role, target.role)) {
      return ctx.json({ error: 'Cannot manage an account with higher privileges than your role' }, 403)
    }
    if (target.role === 'super_admin' && target.id !== ctx.user.id) {
      return ctx.json({ error: 'Protected super_admin account cannot have its sessions revoked by another user' }, 403)
    }
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
    await ctx.audit('REVOKE_SESSIONS', 'user', id)
    return ctx.json({ ok: true })
  }

  if (path.startsWith('/api/admin/users/') && method === 'PATCH') {
    const deny = requirePerm(ctx, 'users:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/users/'.length))
    const target = await db
      .prepare('SELECT id, email, name, role, active FROM users WHERE id = ?')
      .bind(id)
      .first<{ id: string; email: string; name: string; role: AdminRole; active: number }>()
    if (!target) return ctx.json({ error: 'User not found' }, 404)

    const body = await ctx.readJson<{ name?: string; email?: string; role?: AdminRole; active?: number | boolean; newPassword?: string }>(20_000)
    if (!body) return ctx.json({ error: 'Invalid JSON' }, 400)

    const isSelf = id === ctx.user.id
    if (!canManageRole(ctx.user.role, target.role)) {
      return ctx.json({ error: 'Cannot modify an account with higher privileges than your role' }, 403)
    }
    // Strictly protect super_admin accounts from external modification/locking/demotion
    if (target.role === 'super_admin' && !isSelf) {
      return ctx.json({ error: 'Protected super_admin account can only be modified by its owner' }, 403)
    }

    if (body.role !== undefined && !VALID_ROLES.has(body.role as AdminRole)) {
      return ctx.json({ error: 'Invalid role' }, 400)
    }
    const nextRole = (body.role !== undefined ? body.role : target.role) as AdminRole
    const nextActive = body.active !== undefined ? (body.active ? 1 : 0) : target.active

    if (!canManageRole(ctx.user.role, nextRole)) {
      return ctx.json({ error: 'You can only assign roles equal to or lower than your own role' }, 403)
    }
    if (isSelf && nextActive === 0) {
      return ctx.json({ error: 'Cannot deactivate your own account' }, 400)
    }
    if (target.role === 'super_admin' && (nextRole !== 'super_admin' || nextActive === 0)) {
      return ctx.json({ error: 'Cannot disable or demote a protected super_admin account' }, 403)
    }

    let nextEmail = target.email
    if (body.email !== undefined && String(body.email).trim().length > 0) {
      const normalized = normalizeEmail(body.email)
      if (!normalized || !isValidEmail(normalized)) return ctx.json({ error: 'Valid email required' }, 400)
      if (normalized !== target.email.toLowerCase()) {
        const dup = await db.prepare('SELECT id FROM users WHERE lower(email) = ? AND id != ?').bind(normalized, id).first()
        if (dup) return ctx.json({ error: 'Email already exists' }, 409)
      }
      nextEmail = normalized
    }

    if (body.newPassword !== undefined && String(body.newPassword).length > 0) {
      if (String(body.newPassword).length < 8) return ctx.json({ error: 'Password must be at least 8 characters' }, 400)
      const pwHash = await hashPassword(String(body.newPassword))
      await db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(pwHash, id).run()
      if (!isSelf) {
        await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
      }
    }

    const roleChanged = nextRole !== target.role
    const nextName = body.name && String(body.name).trim() ? String(body.name).trim() : target.name
    await db
      .prepare("UPDATE users SET name = ?, email = ?, role = ?, active = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(nextName, nextEmail, nextRole, nextActive, id)
      .run()

    if (nextActive === 0 || (roleChanged && !isSelf)) {
      await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
    }
    await ctx.audit('UPDATE_USER', 'user', nextEmail, {
      previousRole: target.role,
      role: nextRole,
      roleChanged,
      active: nextActive,
      resetPassword: Boolean(body.newPassword),
    })
    return ctx.json({ ok: true, user: { id, email: nextEmail, name: nextName, role: nextRole, active: nextActive } })
  }

  if (path.startsWith('/api/admin/users/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'users:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/users/'.length))
    if (id === ctx.user.id) return ctx.json({ error: 'Cannot delete your own account' }, 400)
    const target = await db.prepare('SELECT id, email, role, active FROM users WHERE id = ?').bind(id).first<{ id: string; email: string; role: AdminRole; active: number }>()
    if (!target) return ctx.json({ error: 'User not found' }, 404)
    if (!canManageRole(ctx.user.role, target.role)) {
      return ctx.json({ error: 'Cannot delete an account with higher privileges than your role' }, 403)
    }
    if (target.role === 'super_admin') {
      return ctx.json({ error: 'Protected super_admin account cannot be deleted' }, 403)
    }
    await db.prepare('DELETE FROM users WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_USER', 'user', target.email)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 11. OPERATIONS: DRIVERS, GUIDES, FLEET UNITS, DISPATCH
  // ------------------------------------------------------------------
  if (path === '/api/admin/operations' && method === 'GET') {
    const deny = requirePerm(ctx, 'ops:read')
    if (deny) return deny
    const [drivers, guides, fleetUnits, assignments] = await Promise.all([
      db.prepare('SELECT id, name, phone, license_no AS licenseNo, languages, status, notes FROM drivers ORDER BY name ASC').all(),
      db.prepare('SELECT id, name, phone, languages, specialty, status, notes FROM guides ORDER BY name ASC').all(),
      db.prepare('SELECT id, plate_number AS plateNumber, model, seats, vehicle_type_id AS vehicleTypeId, owner_type AS ownerType, partner_name AS partnerName, status, notes FROM fleet_units ORDER BY seats ASC, plate_number ASC').all(),
      db.prepare(`
        SELECT d.id, d.booking_id AS bookingId, b.booking_code AS bookingCode, b.tour_name AS tourName,
               b.customer_name AS customerName, d.service_date AS serviceDate, d.fleet_unit_id AS fleetUnitId,
               f.plate_number AS plateNumber, d.driver_id AS driverId, dr.name AS driverName,
               d.guide_id AS guideId, g.name AS guideName, d.status, d.notes, d.assigned_by AS assignedBy
        FROM dispatch_assignments d
        LEFT JOIN bookings b ON b.id = d.booking_id
        LEFT JOIN fleet_units f ON f.id = d.fleet_unit_id
        LEFT JOIN drivers dr ON dr.id = d.driver_id
        LEFT JOIN guides g ON g.id = d.guide_id
        ORDER BY d.service_date DESC, d.created_at DESC LIMIT 200
      `).all(),
    ])
    return ctx.json({
      drivers: drivers.results ?? [],
      guides: guides.results ?? [],
      fleetUnits: fleetUnits.results ?? [],
      assignments: assignments.results ?? [],
    })
  }

  if (path === '/api/admin/drivers' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const b = await ctx.readJson<Record<string, unknown>>(20_000)
    if (!b?.name || !b?.phone) return ctx.json({ error: 'Driver name and phone required' }, 400)
    if (!isValidPhone(String(b.phone))) return ctx.json({ error: 'Invalid phone number format' }, 400)
    const id = String(b.id || '').trim() || `drv-${crypto.randomUUID().slice(0, 8)}`
    await db
      .prepare(
        `INSERT INTO drivers (id, name, phone, license_no, languages, status, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone, license_no=excluded.license_no,
         languages=excluded.languages, status=excluded.status, notes=excluded.notes, updated_at=datetime('now')`
      )
      .bind(id, String(b.name).trim(), normalizePhone(String(b.phone)), b.licenseNo ? String(b.licenseNo) : null, String(b.languages || 'Vietnamese'), String(b.status || 'active'), b.notes ? String(b.notes) : null)
      .run()
    await ctx.audit('SAVE_DRIVER', 'driver', id, { name: b.name })
    return ctx.json({ ok: true, id })
  }

  if (path.startsWith('/api/admin/drivers/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/drivers/'.length))
    await db.prepare('DELETE FROM drivers WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_DRIVER', 'driver', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/guides' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const b = await ctx.readJson<Record<string, unknown>>(20_000)
    if (!b?.name || !b?.phone) return ctx.json({ error: 'Guide name and phone required' }, 400)
    if (!isValidPhone(String(b.phone))) return ctx.json({ error: 'Invalid phone number format' }, 400)
    const id = String(b.id || '').trim() || `gd-${crypto.randomUUID().slice(0, 8)}`
    await db
      .prepare(
        `INSERT INTO guides (id, name, phone, languages, specialty, status, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone, languages=excluded.languages,
         specialty=excluded.specialty, status=excluded.status, notes=excluded.notes, updated_at=datetime('now')`
      )
      .bind(id, String(b.name).trim(), normalizePhone(String(b.phone)), String(b.languages || 'English, Vietnamese'), b.specialty ? String(b.specialty) : null, String(b.status || 'active'), b.notes ? String(b.notes) : null)
      .run()
    await ctx.audit('SAVE_GUIDE', 'guide', id, { name: b.name })
    return ctx.json({ ok: true, id })
  }

  if (path.startsWith('/api/admin/guides/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/guides/'.length))
    await db.prepare('DELETE FROM guides WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_GUIDE', 'guide', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/fleet-units' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const b = await ctx.readJson<Record<string, unknown>>(20_000)
    if (!b?.plateNumber || !b?.model) return ctx.json({ error: 'Plate number and model required' }, 400)
    const id = String(b.id || '').trim() || `flt-${crypto.randomUUID().slice(0, 8)}`
    await db
      .prepare(
        `INSERT INTO fleet_units (id, plate_number, model, seats, vehicle_type_id, owner_type, partner_name, status, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET plate_number=excluded.plate_number, model=excluded.model, seats=excluded.seats,
         vehicle_type_id=excluded.vehicle_type_id, owner_type=excluded.owner_type, partner_name=excluded.partner_name,
         status=excluded.status, notes=excluded.notes, updated_at=datetime('now')`
      )
      .bind(id, String(b.plateNumber).trim().toUpperCase(), String(b.model).trim(), Math.max(1, Number(b.seats) || 4), b.vehicleTypeId ? String(b.vehicleTypeId) : null, b.ownerType === 'partner' ? 'partner' : 'company', b.partnerName ? String(b.partnerName) : null, String(b.status || 'available'), b.notes ? String(b.notes) : null)
      .run()
    await ctx.audit('SAVE_FLEET_UNIT', 'fleet_unit', id, { plate: b.plateNumber })
    return ctx.json({ ok: true, id })
  }

  if (path.startsWith('/api/admin/fleet-units/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/fleet-units/'.length))
    await db.prepare('DELETE FROM fleet_units WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_FLEET_UNIT', 'fleet_unit', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/dispatch' && (method === 'POST' || method === 'PUT')) {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const b = await ctx.readJson<Record<string, unknown>>(20_000)
    const bookingId = String(b?.bookingId || '').trim()
    const serviceDate = String(b?.serviceDate || '').trim()
    if (!bookingId || !serviceDate) return ctx.json({ error: 'bookingId and serviceDate required' }, 400)
    const bookingExists = await db.prepare('SELECT id FROM bookings WHERE id = ?').bind(bookingId).first()
    if (!bookingExists) return ctx.json({ error: 'Booking not found' }, 404)

    const id = String(b?.id || '').trim() || `dsp-${crypto.randomUUID().slice(0, 8)}`
    const fleetUnitId = b?.fleetUnitId ? String(b.fleetUnitId) : null
    const driverId = b?.driverId ? String(b.driverId) : null
    const guideId = b?.guideId ? String(b.guideId) : null

    // Validate resource availability status
    if (fleetUnitId) {
      const unit = await db.prepare('SELECT status, plate_number FROM fleet_units WHERE id = ?').bind(fleetUnitId).first<{ status: string; plate_number: string }>()
      if (!unit) return ctx.json({ error: 'Fleet unit not found' }, 404)
      if (['maintenance', 'inactive'].includes(unit.status)) {
        return ctx.json({ error: `Vehicle ${unit.plate_number} is currently ${unit.status} and cannot be dispatched.` }, 409)
      }
    }
    if (driverId) {
      const drv = await db.prepare('SELECT status, name FROM drivers WHERE id = ?').bind(driverId).first<{ status: string; name: string }>()
      if (!drv) return ctx.json({ error: 'Driver not found' }, 404)
      if (drv.status === 'inactive') {
        return ctx.json({ error: `Driver ${drv.name} is inactive and cannot be dispatched.` }, 409)
      }
    }
    if (guideId) {
      const gd = await db.prepare('SELECT status, name FROM guides WHERE id = ?').bind(guideId).first<{ status: string; name: string }>()
      if (!gd) return ctx.json({ error: 'Guide not found' }, 404)
      if (gd.status === 'inactive') {
        return ctx.json({ error: `Guide ${gd.name} is inactive and cannot be dispatched.` }, 409)
      }
    }

    // Double-booking conflict check on same date
    const conflicts: string[] = []
    if (fleetUnitId) {
      const c = await db
        .prepare("SELECT id FROM dispatch_assignments WHERE service_date = ? AND fleet_unit_id = ? AND id != ? AND status != 'cancelled' LIMIT 1")
        .bind(serviceDate, fleetUnitId, id)
        .first()
      if (c) conflicts.push('Vehicle is already assigned to another trip on this date.')
    }
    if (driverId) {
      const c = await db
        .prepare("SELECT id FROM dispatch_assignments WHERE service_date = ? AND driver_id = ? AND id != ? AND status != 'cancelled' LIMIT 1")
        .bind(serviceDate, driverId, id)
        .first()
      if (c) conflicts.push('Driver is already assigned to another trip on this date.')
    }
    if (guideId) {
      const c = await db
        .prepare("SELECT id FROM dispatch_assignments WHERE service_date = ? AND guide_id = ? AND id != ? AND status != 'cancelled' LIMIT 1")
        .bind(serviceDate, guideId, id)
        .first()
      if (c) conflicts.push('Guide is already assigned to another trip on this date.')
    }
    if (conflicts.length > 0 && b?.allowConflict !== true) {
      return ctx.json({ error: conflicts.join(' '), conflicts }, 409)
    }

    await db
      .prepare(
        `INSERT INTO dispatch_assignments (id, booking_id, service_date, fleet_unit_id, driver_id, guide_id, status, notes, assigned_by, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
         ON CONFLICT(id) DO UPDATE SET booking_id=excluded.booking_id, service_date=excluded.service_date,
         fleet_unit_id=excluded.fleet_unit_id, driver_id=excluded.driver_id, guide_id=excluded.guide_id,
         status=excluded.status, notes=excluded.notes, updated_at=datetime('now')`
      )
      .bind(id, bookingId, serviceDate, fleetUnitId, driverId, guideId, String(b?.status || 'scheduled'), b?.notes ? String(b.notes) : null, ctx.user.email)
      .run()
    await ctx.audit('SAVE_DISPATCH', 'dispatch', id, { bookingId, serviceDate, warnings: conflicts })
    return ctx.json({ ok: true, id, warnings: conflicts })
  }

  if (path.startsWith('/api/admin/dispatch/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'ops:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/dispatch/'.length))
    await db.prepare('DELETE FROM dispatch_assignments WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_DISPATCH', 'dispatch', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 12. FINANCE: PAYMENTS, EXPENSES & SUMMARY
  // ------------------------------------------------------------------
  if (path === '/api/admin/finance' && method === 'GET') {
    const deny = requirePerm(ctx, 'finance:read')
    if (deny) return deny
    const [payments, expenses, payAgg, expAgg, revRow] = await Promise.all([
      db.prepare(`
        SELECT p.id, p.booking_id AS bookingId, b.booking_code AS bookingCode, b.customer_name AS customerName,
               p.payment_type AS paymentType, p.amount_usd AS amountUsd, p.currency, p.method,
               p.reference, p.status, p.paid_at AS paidAt, p.notes, p.recorded_by AS recordedBy, p.created_at AS createdAt
        FROM payments p
        LEFT JOIN bookings b ON b.id = p.booking_id
        ORDER BY p.created_at DESC LIMIT 200
      `).all<Record<string, unknown>>(),
      db.prepare(`
        SELECT e.id, e.booking_id AS bookingId, b.booking_code AS bookingCode, e.category,
               e.amount_usd AS amountUsd, e.description, e.incurred_date AS incurredDate,
               e.recorded_by AS recordedBy, e.created_at AS createdAt
        FROM expenses e
        LEFT JOIN bookings b ON b.id = e.booking_id
        ORDER BY e.incurred_date DESC, e.created_at DESC LIMIT 200
      `).all<Record<string, unknown>>(),
      db.prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN payment_type != 'refund' AND status = 'paid' THEN amount_usd ELSE 0 END), 0) AS collectedUsd,
          COALESCE(SUM(CASE WHEN payment_type = 'refund' AND status IN ('paid','refunded') THEN amount_usd ELSE 0 END), 0) AS refundedUsd
        FROM payments
      `).first<{ collectedUsd: number; refundedUsd: number }>(),
      db.prepare('SELECT COALESCE(SUM(amount_usd), 0) AS totalExpensesUsd FROM expenses').first<{ totalExpensesUsd: number }>(),
      db.prepare(`
        SELECT COALESCE(SUM(CASE WHEN status IN ('confirmed','in_progress','completed') THEN COALESCE(quoted_total_usd, estimated_total_usd, 0) ELSE 0 END), 0) AS recognizedRevenueUsd
        FROM bookings WHERE archived_at IS NULL
      `).first<{ recognizedRevenueUsd: number }>(),
    ])
    const pList = payments.results ?? []
    const eList = expenses.results ?? []
    const collectedUsd = Math.round(Number(payAgg?.collectedUsd ?? 0) * 100) / 100
    const refundedUsd = Math.round(Number(payAgg?.refundedUsd ?? 0) * 100) / 100
    const totalExpensesUsd = Math.round(Number(expAgg?.totalExpensesUsd ?? 0) * 100) / 100
    const recognizedRevenueUsd = Math.round(Number(revRow?.recognizedRevenueUsd ?? 0) * 100) / 100
    const outstandingUsd = Math.max(0, Math.round((recognizedRevenueUsd - (collectedUsd - refundedUsd)) * 100) / 100)
    return ctx.json({
      summary: {
        recognizedRevenueUsd,
        collectedUsd,
        refundedUsd,
        outstandingUsd,
        totalExpensesUsd,
        netProfitUsd: Math.round((recognizedRevenueUsd - refundedUsd - totalExpensesUsd) * 100) / 100,
      },
      payments: pList,
      expenses: eList,
    })
  }

  if (path === '/api/admin/payments' && method === 'POST') {
    const deny = requirePerm(ctx, 'finance:write')
    if (deny) return deny
    const b = await ctx.readJson<Record<string, unknown>>(20_000)
    const bookingId = String(b?.bookingId || '').trim()
    const amountUsd = Number(b?.amountUsd)
    if (!bookingId || !Number.isFinite(amountUsd) || amountUsd <= 0) {
      return ctx.json({ error: 'bookingId and positive amountUsd required' }, 400)
    }
    const bookingExists = await db.prepare('SELECT id FROM bookings WHERE id = ?').bind(bookingId).first()
    if (!bookingExists) return ctx.json({ error: 'Booking not found' }, 404)
    const id = `pay-${crypto.randomUUID().slice(0, 10)}`
    await db
      .prepare(
        `INSERT INTO payments (id, booking_id, payment_type, amount_usd, currency, method, reference, status, paid_at, notes, recorded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        bookingId,
        ['deposit', 'installment', 'final', 'refund'].includes(String(b?.paymentType)) ? String(b?.paymentType) : 'deposit',
        amountUsd,
        b?.currency === 'VND' ? 'VND' : 'USD',
        ['cash', 'bank_transfer', 'card', 'wise', 'paypal', 'other'].includes(String(b?.method)) ? String(b?.method) : 'bank_transfer',
        b?.reference ? String(b.reference).trim() : null,
        ['pending', 'paid', 'failed', 'refunded'].includes(String(b?.status)) ? String(b?.status) : 'paid',
        b?.paidAt ? String(b.paidAt) : new Date().toISOString().slice(0, 10),
        b?.notes ? String(b.notes).trim() : null,
        ctx.user.email
      )
      .run()
    await ctx.audit('RECORD_PAYMENT', 'payment', id, { bookingId, amountUsd, type: b?.paymentType })
    return ctx.json({ ok: true, id }, 201)
  }

  if (path.startsWith('/api/admin/payments/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'finance:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/payments/'.length))
    await db.prepare('DELETE FROM payments WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_PAYMENT', 'payment', id)
    return ctx.json({ ok: true })
  }

  if (path === '/api/admin/expenses' && method === 'POST') {
    const deny = requirePerm(ctx, 'finance:write')
    if (deny) return deny
    const b = await ctx.readJson<Record<string, unknown>>(20_000)
    const amountUsd = Number(b?.amountUsd)
    const description = String(b?.description || '').trim()
    if (!description || !Number.isFinite(amountUsd) || amountUsd <= 0) {
      return ctx.json({ error: 'Description and positive amountUsd required' }, 400)
    }
    const bookingId = b?.bookingId ? String(b.bookingId).trim() : null
    if (bookingId) {
      const bookingExists = await db.prepare('SELECT id FROM bookings WHERE id = ?').bind(bookingId).first()
      if (!bookingExists) return ctx.json({ error: 'Booking not found' }, 404)
    }
    const id = `exp-${crypto.randomUUID().slice(0, 10)}`
    await db
      .prepare(
        'INSERT INTO expenses (id, booking_id, category, amount_usd, description, incurred_date, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        id,
        bookingId,
        ['fuel', 'tickets', 'driver_fee', 'guide_fee', 'partner_car', 'toll_parking', 'meal', 'marketing', 'other'].includes(String(b?.category))
          ? String(b?.category)
          : 'other',
        amountUsd,
        description,
        b?.incurredDate ? String(b.incurredDate) : new Date().toISOString().slice(0, 10),
        ctx.user.email
      )
      .run()
    await ctx.audit('RECORD_EXPENSE', 'expense', id, { amountUsd, category: b?.category })
    return ctx.json({ ok: true, id }, 201)
  }

  if (path.startsWith('/api/admin/expenses/') && method === 'DELETE') {
    const deny = requirePerm(ctx, 'finance:write')
    if (deny) return deny
    const id = decodeURIComponent(path.slice('/api/admin/expenses/'.length))
    await db.prepare('DELETE FROM expenses WHERE id = ?').bind(id).run()
    await ctx.audit('DELETE_EXPENSE', 'expense', id)
    return ctx.json({ ok: true })
  }

  // ------------------------------------------------------------------
  // 13. BUSINESS REPORTS
  // ------------------------------------------------------------------
  if (path === '/api/admin/reports' && method === 'GET') {
    const deny = requirePerm(ctx, 'reports:read')
    if (deny) return deny
    const safeTotal = async (sql: string): Promise<number> => {
      try {
        const row = await db.prepare(sql).first<{ total: number }>()
        return Number(row?.total ?? 0)
      } catch {
        return 0
      }
    }
    const [allBookings, expensesRaw, refundedRaw, custStats] = await Promise.all([
      db.prepare('SELECT tour_name, status, quoted_total_usd, estimated_total_usd, assigned_to, attribution_json, created_at FROM bookings WHERE archived_at IS NULL').all<Record<string, unknown>>(),
      safeTotal('SELECT COALESCE(SUM(amount_usd), 0) AS total FROM expenses'),
      safeTotal("SELECT COALESCE(SUM(amount_usd), 0) AS total FROM payments WHERE payment_type = 'refund' AND status IN ('paid','refunded')"),
      db.prepare('SELECT COUNT(*) AS total, SUM(CASE WHEN cnt > 1 THEN 1 ELSE 0 END) AS returning_customers FROM (SELECT customer_id, COUNT(*) AS cnt FROM bookings WHERE archived_at IS NULL GROUP BY customer_id)').first<{ total: number; returning_customers: number | null }>(),
    ])
    const rows = allBookings.results ?? []
    const total = rows.length
    const confirmedOrDone = rows.filter(r => ['confirmed', 'in_progress', 'completed'].includes(String(r.status)))
    const cancelled = rows.filter(r => ['cancelled', 'rejected'].includes(String(r.status)))
    const revenueUsd = Math.round(confirmedOrDone.reduce((s, r) => s + Number(r.quoted_total_usd ?? r.estimated_total_usd ?? 0), 0) * 100) / 100
    const expensesUsd = Math.round(expensesRaw * 100) / 100
    const refundedUsd = Math.round(refundedRaw * 100) / 100

    const sourceMap = new Map<string, number>()
    const campaignMap = new Map<string, { bookings: number; revenue: number }>()
    const staffMap = new Map<string, { bookings: number; confirmed: number; revenue: number }>()
    const monthMap = new Map<string, { bookings: number; revenue: number }>()

    for (const r of rows) {
      const { source, campaign } = extractAttributionSource(r.attribution_json ? String(r.attribution_json) : null)
      sourceMap.set(source, (sourceMap.get(source) ?? 0) + 1)
      const val = ['confirmed', 'in_progress', 'completed'].includes(String(r.status))
        ? Number(r.quoted_total_usd ?? r.estimated_total_usd ?? 0)
        : 0
      if (campaign) {
        const cur = campaignMap.get(campaign) ?? { bookings: 0, revenue: 0 }
        cur.bookings++
        cur.revenue += val
        campaignMap.set(campaign, cur)
      }
      const staff = String(r.assigned_to || 'Unassigned')
      const sc = staffMap.get(staff) ?? { bookings: 0, confirmed: 0, revenue: 0 }
      sc.bookings++
      if (val > 0 || ['confirmed', 'in_progress', 'completed'].includes(String(r.status))) sc.confirmed++
      sc.revenue += val
      staffMap.set(staff, sc)
      const month = String(r.created_at || '').slice(0, 7) || 'unknown'
      const mc = monthMap.get(month) ?? { bookings: 0, revenue: 0 }
      mc.bookings++
      mc.revenue += val
      monthMap.set(month, mc)
    }

    const totalCustomers = Number(custStats?.total ?? 0)
    const returningCustomers = Number(custStats?.returning_customers ?? 0)

    return ctx.json({
      totalBookings: total,
      revenueUsd,
      refundedUsd,
      expensesUsd,
      profitUsd: Math.round((revenueUsd - refundedUsd - expensesUsd) * 100) / 100,
      conversionRate: total > 0 ? Math.round((confirmedOrDone.length / total) * 1000) / 10 : 0,
      cancelRate: total > 0 ? Math.round((cancelled.length / total) * 1000) / 10 : 0,
      returnCustomerRate: totalCustomers > 0 ? Math.round((returningCustomers / totalCustomers) * 1000) / 10 : 0,
      avgBookingValueUsd: confirmedOrDone.length > 0 ? Math.round((revenueUsd / confirmedOrDone.length) * 100) / 100 : 0,
      sourceBreakdown: Array.from(sourceMap.entries()).map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
      campaignBreakdown: Array.from(campaignMap.entries()).map(([campaign, v]) => ({ campaign, ...v })).sort((a, b) => b.bookings - a.bookings),
      staffPerformance: Array.from(staffMap.entries()).map(([staff, v]) => ({ staff, ...v })).sort((a, b) => b.revenue - a.revenue),
      monthlySeries: Array.from(monthMap.entries()).map(([month, v]) => ({ month, ...v })).sort((a, b) => a.month.localeCompare(b.month)),
    })
  }

  // ------------------------------------------------------------------
  // 14. WEBSITE ANALYTICS & MEASUREMENT
  // ------------------------------------------------------------------
  if (path === '/api/admin/analytics' && method === 'GET') {
    const deny = requirePerm(ctx, 'dashboard:read')
    if (deny) return deny

    const rangeParam = url.searchParams.get('range') || '30d'
    const rangeDays =
      rangeParam === '7d' ? 7 : rangeParam === '30d' ? 30 : rangeParam === '90d' ? 90 : null
    const dateCondition = rangeDays !== null ? "AND created_at >= datetime('now', ?)" : ''
    const dateBind = rangeDays !== null ? [`-${rangeDays} days`] : []

    const safeAll = async <T,>(sql: string, binds: unknown[] = []): Promise<T[]> => {
      try {
        const res = await db.prepare(sql).bind(...binds).all<T>()
        return res.results ?? []
      } catch {
        return []
      }
    }
    const safeFirst = async <T,>(sql: string, binds: unknown[] = []): Promise<T | null> => {
      try {
        return await db.prepare(sql).bind(...binds).first<T>()
      } catch {
        return null
      }
    }

    const [
      summaryRow,
      todayRow,
      onlineRow,
      dailyRows,
      topPageRows,
      topTourRows,
      sourceRows,
      deviceRows,
      countryRows,
      langRows,
      settingsRows,
    ] = await Promise.all([
      safeFirst<{
        totalVisits: number | null
        uniqueVisitors: number | null
        tourViews: number | null
        whatsappClicks: number | null
        bookingLeads: number | null
        newsletterSignups: number | null
      }>(
        `SELECT
          SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) AS totalVisits,
          COUNT(DISTINCT CASE WHEN event_type = 'page_view' THEN visitor_hash END) AS uniqueVisitors,
          SUM(CASE WHEN event_type = 'view_tour' THEN 1 ELSE 0 END) AS tourViews,
          SUM(CASE WHEN event_type = 'contact_whatsapp' THEN 1 ELSE 0 END) AS whatsappClicks,
          SUM(CASE WHEN event_type = 'generate_lead' THEN 1 ELSE 0 END) AS bookingLeads,
          SUM(CASE WHEN event_type = 'newsletter_signup' THEN 1 ELSE 0 END) AS newsletterSignups
        FROM site_visits
        WHERE 1 = 1 ${dateCondition}`,
        dateBind
      ),
      safeFirst<{ todayVisits: number | null; yesterdayVisits: number | null }>(
        `SELECT
          SUM(CASE WHEN event_type = 'page_view' AND date(created_at) = date('now') THEN 1 ELSE 0 END) AS todayVisits,
          SUM(CASE WHEN event_type = 'page_view' AND date(created_at) = date('now', '-1 day') THEN 1 ELSE 0 END) AS yesterdayVisits
        FROM site_visits`
      ),
      safeFirst<{ cnt: number | null }>(
        "SELECT COUNT(DISTINCT visitor_hash) AS cnt FROM site_visits WHERE created_at >= datetime('now', '-5 minutes')"
      ),
      safeAll<{ date: string; visits: number; uniqueVisitors: number; leads: number; whatsappClicks: number }>(
        `SELECT
          date(created_at) AS date,
          SUM(CASE WHEN event_type = 'page_view' THEN 1 ELSE 0 END) AS visits,
          COUNT(DISTINCT CASE WHEN event_type = 'page_view' THEN visitor_hash END) AS uniqueVisitors,
          SUM(CASE WHEN event_type = 'generate_lead' THEN 1 ELSE 0 END) AS leads,
          SUM(CASE WHEN event_type = 'contact_whatsapp' THEN 1 ELSE 0 END) AS whatsappClicks
        FROM site_visits
        WHERE 1 = 1 ${dateCondition}
        GROUP BY date(created_at)
        ORDER BY date ASC
        LIMIT 120`,
        dateBind
      ),
      safeAll<{ path: string; views: number; uniqueVisitors: number }>(
        `SELECT
          path,
          COUNT(*) AS views,
          COUNT(DISTINCT visitor_hash) AS uniqueVisitors
        FROM site_visits
        WHERE event_type = 'page_view' ${dateCondition}
        GROUP BY path
        ORDER BY views DESC
        LIMIT 10`,
        dateBind
      ),
      safeAll<{ label: string; views: number }>(
        `SELECT
          COALESCE(NULLIF(label, ''), path) AS label,
          COUNT(*) AS views
        FROM site_visits
        WHERE event_type = 'view_tour' ${dateCondition}
        GROUP BY COALESCE(NULLIF(label, ''), path)
        ORDER BY views DESC
        LIMIT 8`,
        dateBind
      ),
      safeAll<{ source: string; visits: number }>(
        `SELECT
          COALESCE(NULLIF(utm_source, ''), NULLIF(referrer_host, ''), 'direct') AS source,
          COUNT(*) AS visits
        FROM site_visits
        WHERE event_type = 'page_view' ${dateCondition}
        GROUP BY COALESCE(NULLIF(utm_source, ''), NULLIF(referrer_host, ''), 'direct')
        ORDER BY visits DESC
        LIMIT 8`,
        dateBind
      ),
      safeAll<{ device: string; visits: number }>(
        `SELECT device, COUNT(*) AS visits
        FROM site_visits
        WHERE event_type = 'page_view' ${dateCondition}
        GROUP BY device`,
        dateBind
      ),
      safeAll<{ country: string; visits: number }>(
        `SELECT country, COUNT(*) AS visits
        FROM site_visits
        WHERE event_type = 'page_view' ${dateCondition}
        GROUP BY country
        ORDER BY visits DESC
        LIMIT 8`,
        dateBind
      ),
      safeAll<{ lang: string; visits: number }>(
        `SELECT lang, COUNT(*) AS visits
        FROM site_visits
        WHERE event_type = 'page_view' ${dateCondition}
        GROUP BY lang`,
        dateBind
      ),
      safeAll<{ key: string; value: string }>(
        "SELECT key, value FROM site_settings WHERE key IN ('ga4_id','meta_pixel_id','gtm_id','gsc_verification','public_stats_enabled','visit_count_offset')"
      ),
    ])

    const settingsMap: Record<string, string> = {}
    for (const s of settingsRows) settingsMap[s.key] = s.value

    const totalVisits = Number(summaryRow?.totalVisits ?? 0)
    const uniqueVisitors = Number(summaryRow?.uniqueVisitors ?? 0)
    const whatsappClicks = Number(summaryRow?.whatsappClicks ?? 0)
    const bookingLeads = Number(summaryRow?.bookingLeads ?? 0)
    const conversionRate =
      uniqueVisitors > 0 ? Math.round(((bookingLeads + whatsappClicks) / uniqueVisitors) * 1000) / 10 : 0

    const devices = { mobile: 0, desktop: 0, tablet: 0 }
    for (const d of deviceRows) {
      if (d.device === 'mobile') devices.mobile = Number(d.visits ?? 0)
      else if (d.device === 'tablet') devices.tablet = Number(d.visits ?? 0)
      else devices.desktop += Number(d.visits ?? 0)
    }

    const languages = { vi: 0, en: 0 }
    for (const l of langRows) {
      if (l.lang === 'vi') languages.vi = Number(l.visits ?? 0)
      else languages.en += Number(l.visits ?? 0)
    }

    return ctx.json({
      range: rangeParam,
      summary: {
        totalVisits,
        uniqueVisitors,
        todayVisits: Number(todayRow?.todayVisits ?? 0),
        yesterdayVisits: Number(todayRow?.yesterdayVisits ?? 0),
        onlineNow: Number(onlineRow?.cnt ?? 0),
        tourViews: Number(summaryRow?.tourViews ?? 0),
        whatsappClicks,
        bookingLeads,
        newsletterSignups: Number(summaryRow?.newsletterSignups ?? 0),
        conversionRate,
      },
      dailySeries: dailyRows.map(d => ({
        date: String(d.date),
        visits: Number(d.visits ?? 0),
        uniqueVisitors: Number(d.uniqueVisitors ?? 0),
        leads: Number(d.leads ?? 0),
        whatsappClicks: Number(d.whatsappClicks ?? 0),
      })),
      topPages: topPageRows.map(p => ({
        path: String(p.path),
        views: Number(p.views ?? 0),
        uniqueVisitors: Number(p.uniqueVisitors ?? 0),
      })),
      topTours: topTourRows.map(t => ({
        label: String(t.label),
        views: Number(t.views ?? 0),
      })),
      sources: sourceRows.map(s => ({
        source: String(s.source),
        visits: Number(s.visits ?? 0),
      })),
      devices,
      countries: countryRows.map(c => ({
        country: String(c.country),
        visits: Number(c.visits ?? 0),
      })),
      languages,
      trackingConfig: {
        ga4Configured: Boolean((settingsMap.ga4_id || '').trim()),
        metaPixelConfigured: Boolean((settingsMap.meta_pixel_id || '').trim()),
        gtmConfigured: Boolean((settingsMap.gtm_id || '').trim()),
        gscConfigured: Boolean((settingsMap.gsc_verification || '').trim()),
        publicStatsEnabled: settingsMap.public_stats_enabled !== 'false',
        visitCountOffset: Math.max(0, Math.floor(Number(settingsMap.visit_count_offset || 0) || 0)),
      },
    })
  }

  return null
}

export { mapTourRow, mapVehicleRow, mapDestinationRow, mapBlogRow, mapPressRow, mapQuotationRow }
