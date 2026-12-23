import { SITE } from '../config'
import { faqs as defaultFaqs, FaqItem } from '../data/faqs'
import { reviews as defaultReviews, Review } from '../data/reviews'
import { Tour, tours as defaultTours } from '../data/tours'
import { Vehicle, vehicles as defaultVehicles } from '../data/vehicles'
import type { ServicePrice } from './pricing'
import type {
  AdminUser,
  AuditLogRecord,
  BookingPayload,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DashboardMetrics,
  NewsletterSubscriber,
  QuotationRecord,
} from './types'

const STORAGE_KEY = 'dad_explore_cms_store_v1'
const LOCAL_SESSION_KEY = 'dad_explore_local_admin_session'

export interface LocalStoreState {
  version: number
  bookings: BookingRecord[]
  customers: CustomerRecord[]
  tours: Tour[]
  vehicles: Vehicle[]
  reviews: (Review & { published?: boolean })[]
  faqs: (FaqItem & { published?: boolean })[]
  pricingOverrides: Record<string, ServicePrice>
  subscribers: NewsletterSubscriber[]
  settings: Record<string, string>
  staff: AdminUser[]
  auditLogs: AuditLogRecord[]
  nextAuditId: number
}

export function getDefaultSettings(): Record<string, string> {
  return {
    site_name: SITE.name,
    short_name: SITE.shortName,
    site_url: SITE.url,
    usd_to_vnd: String(SITE.usdToVnd),
    subscribers_label: SITE.subscribers,
    whatsapp_number: SITE.whatsapp,
    whatsapp_display: SITE.whatsappDisplay,
    contact_email: SITE.email,
    hours_en: SITE.hours.en,
    hours_vi: SITE.hours.vi,
    social_facebook: SITE.social.Facebook,
    social_instagram: SITE.social.Instagram,
    social_tiktok: SITE.social.TikTok,
    ga4_id: SITE.ga4Id,
    meta_pixel_id: SITE.metaPixelId,
    gtm_id: '',
    gsc_verification: SITE.gscVerification,
    public_stats_enabled: 'true',
    visit_count_offset: '0',
    default_seo_title: 'DAD Explore - Tour riêng tại Đà Nẵng, Hội An & Huế',
    default_seo_description:
      'Du lịch như người bản địa với xe riêng 4-16 chỗ, hướng dẫn viên tiếng Anh và giá minh bạch tại Đà Nẵng, Hội An và Huế.',
    promo_bar_enabled: 'true',
    promo_bar_en:
      'Private cars (4-16 seats) - Transparent pricing - Fast WhatsApp replies - Da Nang Airport (DAD) pickup & drop-off - 100% private tours for your group - Friendly local guides - Flexible schedules & photo stops - Pay comfortably after your trip',
    promo_bar_vi:
      'Xe riêng 4-16 chỗ - Giá minh bạch - Phản hồi nhanh qua WhatsApp - Đưa đón sân bay Đà Nẵng (DAD) đúng giờ - Tour riêng 100% không ghép đoàn - Tài xế & hướng dẫn viên bản địa thân thiện - Lịch trình linh hoạt, dừng chụp ảnh thoải mái - Thanh toán trực tiếp sau chuyến đi',
    hero_slides_json: '',
  }
}

function makeDefaultState(): LocalStoreState {
  return {
    version: 1,
    bookings: [],
    customers: [],
    tours: defaultTours.map(t => ({ ...t, active: t.active ?? true })),
    vehicles: defaultVehicles.map(v => ({ ...v })),
    reviews: defaultReviews.map(r => ({ ...r, published: true })),
    faqs: defaultFaqs.map(f => ({ ...f, published: true })),
    pricingOverrides: {},
    subscribers: [],
    settings: getDefaultSettings(),
    staff: [
      {
        id: 'owner-local',
        email: SITE.email,
        name: SITE.founder,
        role: 'super_admin',
        active: 1,
        createdAt: new Date().toISOString().slice(0, 10),
      },
    ],
    auditLogs: [],
    nextAuditId: 1,
  }
}

export function readLocalStore(): LocalStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return makeDefaultState()
    const parsed = JSON.parse(raw) as Partial<LocalStoreState>
    const base = makeDefaultState()
    const mergedSettings = { ...base.settings, ...(parsed.settings ?? {}) }
    if (
      mergedSettings.promo_bar_en ===
      'Private cars (4-16 seats) - Transparent pricing - Fast WhatsApp replies'
    ) {
      mergedSettings.promo_bar_en = base.settings.promo_bar_en
    }
    if (
      mergedSettings.promo_bar_vi ===
      'Xe riêng 4-16 chỗ - Giá minh bạch - Phản hồi nhanh qua WhatsApp'
    ) {
      mergedSettings.promo_bar_vi = base.settings.promo_bar_vi
    }
    if (mergedSettings.whatsapp_number === '84900000000') {
      mergedSettings.whatsapp_number = base.settings.whatsapp_number
    }
    if (mergedSettings.whatsapp_display === '+84 900 000 000') {
      mergedSettings.whatsapp_display = base.settings.whatsapp_display
    }

    const storedReviews = Array.isArray(parsed.reviews)
      ? parsed.reviews.filter(r => !r.isSample && !String(r.id).startsWith('sample-'))
      : []
    const hasSeededRealReviews = storedReviews.some(r =>
      String(r.id).startsWith('press-kosmo') || String(r.id).startsWith('photo-')
    )
    const mergedReviews = hasSeededRealReviews
      ? storedReviews
      : [
          ...base.reviews,
          ...storedReviews.filter(r => !base.reviews.some(br => br.id === r.id)),
        ]

    const storedTours =
      Array.isArray(parsed.tours) && parsed.tours.length > 0 ? parsed.tours : base.tours
    const hasMySonTour = storedTours.some(
      t => t.id === 'my-son-sanctuary' || t.slug === 'my-son-sanctuary-tour'
    )
    const mySonDefault = base.tours.find(t => t.id === 'my-son-sanctuary')
    const mergedTours = (
      hasMySonTour || !mySonDefault ? storedTours : [...storedTours, mySonDefault]
    ).map(t =>
      (t.id === 'my-son-sanctuary' || t.slug === 'my-son-sanctuary-tour') && t.category === 'Hoi An'
        ? { ...t, category: 'My Son Sanctuary' as const }
        : t
    )

    return {
      ...base,
      ...parsed,
      settings: mergedSettings,
      tours: mergedTours,
      vehicles: Array.isArray(parsed.vehicles) && parsed.vehicles.length > 0 ? parsed.vehicles : base.vehicles,
      reviews: mergedReviews,
      faqs: Array.isArray(parsed.faqs) ? parsed.faqs : base.faqs,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      staff: Array.isArray(parsed.staff) && parsed.staff.length > 0 ? parsed.staff : base.staff,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      pricingOverrides: parsed.pricingOverrides ?? {},
      nextAuditId: typeof parsed.nextAuditId === 'number' ? parsed.nextAuditId : 1,
    }
  } catch {
    return makeDefaultState()
  }
}

export function writeLocalStore(state: LocalStoreState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    window.dispatchEvent(new CustomEvent('dad-store-updated'))
  } catch {
    // ignore storage quota errors
  }
}

function nowIso(): string {
  return new Date().toISOString().replace('T', ' ').slice(0, 19)
}

function makeCode(): string {
  const now = new Date()
  const y = now.getUTCFullYear()
  const m = String(now.getUTCMonth() + 1).padStart(2, '0')
  const d = String(now.getUTCDate()).padStart(2, '0')
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `DAD-${y}${m}${d}-${suffix}`
}

function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function appendAudit(
  state: LocalStoreState,
  action: string,
  entityType: string,
  entityId: string | null,
  details?: unknown,
  actor?: AdminUser | null
): void {
  const user = actor ?? getLocalAdminSession()
  const entry: AuditLogRecord = {
    id: state.nextAuditId++,
    userId: user?.id ?? null,
    userEmail: user?.email ?? 'local-admin',
    action,
    entityType,
    entityId,
    details: details ? JSON.stringify(details) : null,
    createdAt: nowIso(),
  }
  state.auditLogs = [entry, ...state.auditLogs].slice(0, 250)
}

export function getLocalAdminSession(): AdminUser | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AdminUser
  } catch {
    return null
  }
}

export function setLocalAdminSession(user: AdminUser | null): void {
  try {
    if (!user) window.localStorage.removeItem(LOCAL_SESSION_KEY)
    else window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user))
  } catch {
    // ignore
  }
}

export function localCreateBooking(payload: BookingPayload, actor?: AdminUser | null): BookingRecord {
  const state = readLocalStore()
  const now = nowIso()
  const emailNorm = payload.customerEmail ? payload.customerEmail.trim().toLowerCase() : null
  let customer = state.customers.find(
    c => c.phone === payload.customerPhone || (emailNorm && c.email?.toLowerCase() === emailNorm)
  )
  if (!customer) {
    customer = {
      id: makeId('cust'),
      name: payload.customerName,
      email: emailNorm,
      phone: payload.customerPhone,
      country: payload.customerCountry ?? null,
      segment: 'lead',
      bookingCount: 1,
      totalSpentUsd: 0,
      notes: '',
      createdAt: now,
    }
    state.customers = [customer, ...state.customers]
  } else {
    customer.name = payload.customerName
    if (emailNorm) customer.email = emailNorm
    if (payload.customerCountry) customer.country = payload.customerCountry
  }

  const booking: BookingRecord = {
    ...payload,
    id: makeId('bk'),
    bookingCode: makeCode(),
    status: 'new_inquiry',
    assignedTo: null,
    internalNotes: '',
    quotedTotalUsd: null,
    statusHistory: [
      {
        oldStatus: null,
        newStatus: 'new_inquiry',
        changedBy: actor ? actor.email : 'Website Form',
        note: payload.attribution?.utm_source
          ? `Submitted via ${payload.attribution.utm_source}${payload.attribution.utm_campaign ? ` (${payload.attribution.utm_campaign})` : ''}`
          : 'Submitted via website booking form',
        createdAt: now,
      },
    ],
    quotation: null,
    createdAt: now,
    updatedAt: now,
  }
  state.bookings = [booking, ...state.bookings]
  recomputeCustomerStats(state)
  appendAudit(state, 'CREATE_BOOKING', 'booking', booking.bookingCode, { tour: booking.tourName }, actor)
  writeLocalStore(state)
  return booking
}

function recomputeCustomerStats(state: LocalStoreState) {
  for (const c of state.customers) {
    const matches = state.bookings.filter(
      b => b.customerPhone === c.phone || (c.email && b.customerEmail?.toLowerCase() === c.email.toLowerCase())
    )
    c.bookingCount = matches.length
    c.totalSpentUsd = matches
      .filter(b => ['confirmed', 'in_progress', 'completed'].includes(b.status))
      .reduce((sum, b) => sum + Number(b.quotedTotalUsd ?? b.estimatedTotalUsd ?? 0), 0)
  }
}

export function localUpdateBooking(
  id: string,
  patch: Partial<BookingRecord> & { statusNote?: string }
): BookingRecord | null {
  const state = readLocalStore()
  const idx = state.bookings.findIndex(b => b.id === id)
  if (idx === -1) return null
  const current = state.bookings[idx]
  const now = nowIso()
  const actor = getLocalAdminSession()
  const nextStatus = patch.status ?? current.status
  const history = [...(current.statusHistory ?? [])]
  if (nextStatus !== current.status) {
    history.unshift({
      oldStatus: current.status,
      newStatus: nextStatus,
      changedBy: actor?.email ?? 'admin',
      note: patch.statusNote || undefined,
      createdAt: now,
    })
  }
  const updated: BookingRecord = {
    ...current,
    ...patch,
    status: nextStatus,
    statusHistory: history,
    updatedAt: now,
  }
  delete (updated as Partial<BookingRecord> & { statusNote?: string }).statusNote
  state.bookings[idx] = updated
  recomputeCustomerStats(state)
  appendAudit(state, 'UPDATE_BOOKING', 'booking', updated.bookingCode, { status: nextStatus, quotedTotalUsd: updated.quotedTotalUsd })
  writeLocalStore(state)
  return updated
}

export function localSaveQuotation(bookingId: string, quote: Omit<QuotationRecord, 'id' | 'bookingId' | 'createdAt'>): BookingRecord | null {
  const state = readLocalStore()
  const idx = state.bookings.findIndex(b => b.id === bookingId)
  if (idx === -1) return null
  const now = nowIso()
  const q: QuotationRecord = {
    id: makeId('qt'),
    bookingId,
    items: quote.items,
    discountUsd: quote.discountUsd,
    totalUsd: quote.totalUsd,
    validUntil: quote.validUntil,
    notes: quote.notes,
    createdAt: now,
  }
  const current = state.bookings[idx]
  const nextStatus: BookingStatus = ['new_inquiry', 'pending'].includes(current.status) ? 'quotation_sent' : current.status
  const history = [...(current.statusHistory ?? [])]
  if (nextStatus !== current.status) {
    history.unshift({
      oldStatus: current.status,
      newStatus: nextStatus,
      changedBy: getLocalAdminSession()?.email ?? 'admin',
      note: `Quotation saved ($${q.totalUsd.toFixed(2)})`,
      createdAt: now,
    })
  }
  state.bookings[idx] = {
    ...current,
    quotation: q,
    quotedTotalUsd: q.totalUsd,
    status: nextStatus,
    statusHistory: history,
    updatedAt: now,
  }
  recomputeCustomerStats(state)
  appendAudit(state, 'SAVE_QUOTATION', 'booking', current.bookingCode, { totalUsd: q.totalUsd })
  writeLocalStore(state)
  return state.bookings[idx]
}

export function localDeleteBooking(id: string): void {
  const state = readLocalStore()
  const target = state.bookings.find(b => b.id === id)
  state.bookings = state.bookings.filter(b => b.id !== id)
  recomputeCustomerStats(state)
  appendAudit(state, 'DELETE_BOOKING', 'booking', target?.bookingCode ?? id)
  writeLocalStore(state)
}

export function localUpsertCustomer(cust: Partial<CustomerRecord> & { name: string; phone: string }): CustomerRecord {
  const state = readLocalStore()
  if (cust.id) {
    const idx = state.customers.findIndex(c => c.id === cust.id)
    if (idx !== -1) {
      state.customers[idx] = { ...state.customers[idx], ...cust }
      appendAudit(state, 'UPDATE_CUSTOMER', 'customer', cust.id, { segment: cust.segment })
      writeLocalStore(state)
      return state.customers[idx]
    }
  }
  const record: CustomerRecord = {
    id: makeId('cust'),
    name: cust.name,
    email: cust.email ?? null,
    phone: cust.phone,
    country: cust.country ?? null,
    segment: cust.segment ?? 'lead',
    bookingCount: 0,
    totalSpentUsd: 0,
    notes: cust.notes ?? '',
    createdAt: nowIso(),
  }
  state.customers = [record, ...state.customers]
  recomputeCustomerStats(state)
  appendAudit(state, 'CREATE_CUSTOMER', 'customer', record.id, { name: record.name })
  writeLocalStore(state)
  return record
}

export function localDeleteCustomer(id: string): void {
  const state = readLocalStore()
  state.customers = state.customers.filter(c => c.id !== id)
  appendAudit(state, 'DELETE_CUSTOMER', 'customer', id)
  writeLocalStore(state)
}

export function localSubscribeNewsletter(email: string, lang: 'en' | 'vi', source = 'footer'): NewsletterSubscriber {
  const state = readLocalStore()
  const normalized = email.trim().toLowerCase()
  const existing = state.subscribers.find(s => s.email === normalized)
  if (existing) {
    existing.status = 'active'
    existing.lang = lang
    writeLocalStore(state)
    return existing
  }
  const sub: NewsletterSubscriber = {
    id: makeId('sub'),
    email: normalized,
    lang,
    status: 'active',
    source,
    createdAt: nowIso(),
  }
  state.subscribers = [sub, ...state.subscribers]
  appendAudit(state, 'NEWSLETTER_SUBSCRIBE', 'subscriber', normalized)
  writeLocalStore(state)
  return sub
}

export function localUpdateSubscriber(id: string, status: 'active' | 'unsubscribed') {
  const state = readLocalStore()
  const s = state.subscribers.find(x => x.id === id)
  if (s) {
    s.status = status
    appendAudit(state, 'UPDATE_SUBSCRIBER', 'subscriber', s.email, { status })
    writeLocalStore(state)
  }
}

export function localDeleteSubscriber(id: string) {
  const state = readLocalStore()
  state.subscribers = state.subscribers.filter(x => x.id !== id)
  appendAudit(state, 'DELETE_SUBSCRIBER', 'subscriber', id)
  writeLocalStore(state)
}

export function localSavePricing(entityType: 'tour' | 'vehicle', entityId: string, pricing: ServicePrice) {
  const state = readLocalStore()
  state.pricingOverrides[`${entityType}:${entityId}`] = pricing
  if (entityType === 'tour') {
    const t = state.tours.find(x => x.id === entityId)
    if (t) t.pricing = pricing
  } else {
    const v = state.vehicles.find(x => x.id === entityId)
    if (v) v.pricing = pricing
  }
  appendAudit(state, 'UPDATE_PRICING', entityType, entityId, { mode: pricing.mode, amountUsd: pricing.amountUsd })
  writeLocalStore(state)
}

export function localSaveTour(tour: Tour) {
  const state = readLocalStore()
  const idx = state.tours.findIndex(t => t.id === tour.id)
  if (idx !== -1) state.tours[idx] = tour
  else state.tours = [...state.tours, tour]
  state.pricingOverrides[`tour:${tour.id}`] = tour.pricing
  appendAudit(state, idx !== -1 ? 'UPDATE_TOUR' : 'CREATE_TOUR', 'tour', tour.id, { name: tour.name })
  writeLocalStore(state)
}

export function localDeleteTour(id: string) {
  const state = readLocalStore()
  state.tours = state.tours.filter(t => t.id !== id)
  delete state.pricingOverrides[`tour:${id}`]
  appendAudit(state, 'DELETE_TOUR', 'tour', id)
  writeLocalStore(state)
}

export function localSaveVehicle(vehicle: Vehicle) {
  const state = readLocalStore()
  const idx = state.vehicles.findIndex(v => v.id === vehicle.id)
  if (idx !== -1) state.vehicles[idx] = vehicle
  else state.vehicles = [...state.vehicles, vehicle]
  state.pricingOverrides[`vehicle:${vehicle.id}`] = vehicle.pricing
  appendAudit(state, idx !== -1 ? 'UPDATE_VEHICLE' : 'CREATE_VEHICLE', 'vehicle', vehicle.id, { name: vehicle.nameEn })
  writeLocalStore(state)
}

export function localDeleteVehicle(id: string) {
  const state = readLocalStore()
  state.vehicles = state.vehicles.filter(v => v.id !== id)
  delete state.pricingOverrides[`vehicle:${id}`]
  appendAudit(state, 'DELETE_VEHICLE', 'vehicle', id)
  writeLocalStore(state)
}

export function localSaveReview(review: Review & { published?: boolean }) {
  const state = readLocalStore()
  const idx = state.reviews.findIndex(r => r.id === review.id)
  if (idx !== -1) state.reviews[idx] = review
  else state.reviews = [review, ...state.reviews]
  appendAudit(state, idx !== -1 ? 'UPDATE_REVIEW' : 'CREATE_REVIEW', 'review', review.id, { name: review.name })
  writeLocalStore(state)
}

export function localDeleteReview(id: string) {
  const state = readLocalStore()
  state.reviews = state.reviews.filter(r => r.id !== id)
  appendAudit(state, 'DELETE_REVIEW', 'review', id)
  writeLocalStore(state)
}

export function localSaveFaq(faq: FaqItem & { published?: boolean }) {
  const state = readLocalStore()
  const idx = state.faqs.findIndex(f => f.id === faq.id)
  if (idx !== -1) state.faqs[idx] = faq
  else state.faqs = [...state.faqs, faq]
  appendAudit(state, idx !== -1 ? 'UPDATE_FAQ' : 'CREATE_FAQ', 'faq', faq.id, { topic: faq.topic })
  writeLocalStore(state)
}

export function localDeleteFaq(id: string) {
  const state = readLocalStore()
  state.faqs = state.faqs.filter(f => f.id !== id)
  appendAudit(state, 'DELETE_FAQ', 'faq', id)
  writeLocalStore(state)
}

export function localSaveSettings(patch: Record<string, string>) {
  const state = readLocalStore()
  state.settings = { ...state.settings, ...patch }
  appendAudit(state, 'UPDATE_SETTINGS', 'site_settings', null, Object.keys(patch))
  writeLocalStore(state)
}

export function localSaveStaff(member: AdminUser) {
  const state = readLocalStore()
  const idx = state.staff.findIndex(s => s.id === member.id)
  if (idx !== -1) state.staff[idx] = member
  else state.staff = [...state.staff, member]
  appendAudit(state, idx !== -1 ? 'UPDATE_STAFF' : 'CREATE_STAFF', 'user', member.email, { role: member.role })
  writeLocalStore(state)
}

export function localDeleteStaff(id: string) {
  const state = readLocalStore()
  state.staff = state.staff.filter(s => s.id !== id)
  appendAudit(state, 'DELETE_STAFF', 'user', id)
  writeLocalStore(state)
}

export function localClearAuditLogs() {
  const state = readLocalStore()
  state.auditLogs = []
  writeLocalStore(state)
}

export function localLoadDemoData() {
  const state = readLocalStore()
  const today = new Date().toISOString().slice(0, 10)
  const samples: BookingPayload[] = [
    {
      serviceType: 'tour',
      tourId: 'bana-hills',
      tourName: 'Ba Na Hills Day Tour',
      travelDate: today,
      adults: 4,
      children: 1,
      vehicleType: '7 seats',
      pickupLocation: 'My Khe Beach Hotel',
      optionalServices: ['International Buffet Lunch'],
      customerName: 'Daniel Brooks',
      customerEmail: 'daniel.demo@example.com',
      customerPhone: '+61400111222',
      customerCountry: 'Australia',
      notes: 'Early pickup preferred for Golden Bridge photos',
      currency: 'USD',
      estimatedTotalUsd: 250,
      priceMode: 'fixed',
      lang: 'en',
      attribution: { utm_source: 'facebook', utm_medium: 'paid_social', utm_campaign: 'danang_summer_2026' },
    },
    {
      serviceType: 'tour',
      tourId: 'hue-haivan',
      tourName: 'Da Nang - Hue via Hai Van Pass',
      travelDate: today,
      adults: 2,
      children: 0,
      vehicleType: '4 seats',
      pickupLocation: 'Da Nang Airport (DAD)',
      dropoffLocation: 'Hue Imperial Hotel',
      optionalServices: [],
      customerName: 'Nguyen Minh Anh',
      customerEmail: 'minhanh.demo@example.com',
      customerPhone: '+84905123456',
      customerCountry: 'Vietnam',
      notes: 'Muon ghe dam Lap An chup anh',
      currency: 'VND',
      estimatedTotalUsd: 60,
      priceMode: 'fixed',
      lang: 'vi',
      attribution: { utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'hue_private_car' },
    },
  ]
  samples.forEach((s, i) => {
    const bk = localCreateBooking(s)
    if (i === 0) localUpdateBooking(bk.id, { status: 'confirmed', quotedTotalUsd: 270, statusNote: 'Confirmed via WhatsApp (sample demo)' })
    if (i === 1) localUpdateBooking(bk.id, { status: 'quotation_sent', quotedTotalUsd: 75, statusNote: 'Quote sent (sample demo)' })
  })
  localSubscribeNewsletter('demo.reader@example.com', 'en', 'demo')
}

export function localComputeDashboard(): DashboardMetrics {
  const state = readLocalStore()
  const bookings = state.bookings
  const totalBookings = bookings.length
  const newInquiries = bookings.filter(b => b.status === 'new_inquiry').length
  const pendingBookings = bookings.filter(b => ['pending', 'quotation_sent', 'awaiting_confirmation'].includes(b.status)).length
  const confirmedBookings = bookings.filter(b => ['confirmed', 'in_progress'].includes(b.status)).length
  const completedTours = bookings.filter(b => b.status === 'completed').length
  const cancelledBookings = bookings.filter(b => ['cancelled', 'rejected'].includes(b.status)).length

  const revenueUsd = bookings
    .filter(b => ['confirmed', 'in_progress', 'completed'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.quotedTotalUsd ?? b.estimatedTotalUsd ?? 0), 0)

  const pipelineUsd = bookings
    .filter(b => ['new_inquiry', 'pending', 'quotation_sent', 'awaiting_confirmation'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.quotedTotalUsd ?? b.estimatedTotalUsd ?? 0), 0)

  const tourMap = new Map<string, number>()
  const sourceMap = new Map<string, number>()
  for (const b of bookings) {
    tourMap.set(b.tourName, (tourMap.get(b.tourName) ?? 0) + 1)
    const src = b.attribution?.utm_source || (b.attribution?.fbclid ? 'facebook' : b.attribution?.gclid ? 'google' : 'direct / organic')
    sourceMap.set(src, (sourceMap.get(src) ?? 0) + 1)
  }

  return {
    totalBookings,
    newInquiries,
    pendingBookings,
    confirmedBookings,
    completedTours,
    cancelledBookings,
    revenueUsd,
    pipelineUsd,
    subscriberCount: state.subscribers.filter(s => s.status === 'active').length,
    customerCount: state.customers.length,
    conversionRate: totalBookings > 0 ? Math.round(((confirmedBookings + completedTours) / totalBookings) * 100) : 0,
    popularTours: Array.from(tourMap.entries())
      .map(([tourName, count]) => ({ tourName, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    sourceBreakdown: Array.from(sourceMap.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count),
    recentActivities: state.auditLogs.slice(0, 20),
  }
}

export function exportCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: unknown) => {
    const s = String(v ?? '')
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
    return `"${safe.replace(/"/g, '""')}"`
  }
  const csv = [headers.join(','), ...rows.map(r => r.map(esc).join(','))].join('\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
