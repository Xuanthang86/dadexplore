import type { Currency, ServicePrice } from './pricing'

export type ServiceType = 'tour' | 'private_car' | 'airport_transfer' | 'custom'

export type BookingStatus =
  | 'new_inquiry'
  | 'pending'
  | 'quotation_sent'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rejected'

export const BOOKING_STATUSES: { value: BookingStatus; labelEn: string; labelVi: string; tone: string }[] = [
  { value: 'new_inquiry', labelEn: 'New Inquiry', labelVi: 'Yêu cầu mới', tone: 'bg-amber-soft text-ink' },
  { value: 'pending', labelEn: 'Pending', labelVi: 'Đang chờ xử lý', tone: 'bg-sand text-ink' },
  { value: 'quotation_sent', labelEn: 'Quotation Sent', labelVi: 'Đã gửi báo giá', tone: 'bg-teal/15 text-teal-dark' },
  { value: 'awaiting_confirmation', labelEn: 'Awaiting Confirmation', labelVi: 'Chờ khách xác nhận', tone: 'bg-amber/20 text-ink' },
  { value: 'confirmed', labelEn: 'Confirmed', labelVi: 'Đã xác nhận', tone: 'bg-teal text-white' },
  { value: 'in_progress', labelEn: 'In Progress', labelVi: 'Đang thực hiện', tone: 'bg-teal-dark text-white' },
  { value: 'completed', labelEn: 'Completed', labelVi: 'Hoàn thành', tone: 'bg-ink text-ivory' },
  { value: 'cancelled', labelEn: 'Cancelled', labelVi: 'Đã hủy', tone: 'bg-red-100 text-red-800' },
  { value: 'rejected', labelEn: 'Rejected', labelVi: 'Từ chối', tone: 'bg-red-100 text-red-900' },
]

export interface AdAttribution {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_content?: string
  utm_term?: string
  fbclid?: string
  gclid?: string
  ttclid?: string
  landing_path?: string
  referrer?: string
  captured_at?: string
}

export interface BookingStatusEvent {
  oldStatus: BookingStatus | null
  newStatus: BookingStatus
  changedBy: string
  note?: string
  createdAt: string
}

export interface QuotationLineItem {
  label: string
  qty: number
  unitPriceUsd: number
}

export interface QuotationRecord {
  id: string
  bookingId: string
  version?: number
  items: QuotationLineItem[]
  discountUsd: number
  totalUsd: number
  currency?: string
  status?: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired'
  validUntil?: string
  notes?: string
  sentAt?: string | null
  respondedAt?: string | null
  createdBy?: string | null
  createdAt: string
}

export interface BookingPayload {
  serviceType: ServiceType
  tourId?: string
  tourName: string
  travelDate?: string
  adults: number
  children: number
  vehicleType: string
  pickupLocation?: string
  dropoffLocation?: string
  flightNumber?: string
  arrivalTime?: string
  luggageCount?: number
  optionalServices: string[]
  customerName: string
  customerEmail?: string
  customerPhone: string
  customerCountry?: string
  budget?: string
  notes?: string
  currency: Currency
  estimatedTotalUsd?: number | null
  priceMode: 'fixed' | 'contact'
  lang: 'en' | 'vi'
  attribution?: AdAttribution | null
  idempotencyKey?: string
}

export interface BookingRecord extends BookingPayload {
  id: string
  bookingCode: string
  customerId?: string
  status: BookingStatus
  assignedTo?: string | null
  internalNotes?: string | null
  quotedTotalUsd?: number | null
  statusHistory?: BookingStatusEvent[]
  quotation?: QuotationRecord | null
  archivedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomerRecord {
  id: string
  name: string
  email: string | null
  phone: string
  country: string | null
  segment: string
  bookingCount: number
  totalSpentUsd?: number
  notes: string | null
  createdAt: string
}

export interface CustomerInteraction {
  id: string
  channel: 'whatsapp' | 'email' | 'phone' | 'note' | 'in_person'
  summary: string
  createdBy: string | null
  createdAt: string
}

export interface NewsletterSubscriber {
  id: string
  email: string
  lang: 'en' | 'vi'
  status: 'active' | 'unsubscribed'
  source?: string
  createdAt: string
}

export interface AdminUser {
  id: string
  email: string
  name: string
  role: 'super_admin' | 'manager' | 'staff' | 'editor'
  active: number
  createdAt?: string
  updatedAt?: string
}

export interface AuditLogRecord {
  id: number
  userId: string | null
  userEmail: string | null
  action: string
  entityType: string
  entityId: string | null
  details: string | null
  createdAt: string
}

export interface PricingRuleOverride {
  id: string
  entityType: 'tour' | 'vehicle'
  entityId: string
  pricing: ServicePrice
  updatedAt: string
}

export interface DashboardAlert {
  bookingCode: string
  tourName: string
  status: BookingStatus
  travelDate: string | null
  createdAt: string
}

export interface DashboardMetrics {
  totalBookings: number
  newInquiries: number
  pendingBookings?: number
  confirmedBookings: number
  completedTours: number
  cancelledBookings: number
  revenueUsd: number
  pipelineUsd?: number
  subscriberCount?: number
  customerCount?: number
  conversionRate?: number
  popularTours: { tourName: string; count: number }[]
  sourceBreakdown?: { source: string; count: number }[]
  alerts?: DashboardAlert[]
  recentActivities: AuditLogRecord[]
  siteTraffic?: {
    totalVisits: number
    todayVisits: number
    uniqueVisitors: number
    onlineNow: number
    whatsappClicks: number
  }
}

export interface PublicSiteStats {
  totalVisits: number
  todayVisits: number
  monthVisits: number
  uniqueVisitors: number
  onlineNow: number
}

export interface SiteAnalyticsData {
  range: '7d' | '30d' | '90d' | 'all' | string
  summary: {
    totalVisits: number
    uniqueVisitors: number
    todayVisits: number
    yesterdayVisits: number
    onlineNow: number
    tourViews: number
    whatsappClicks: number
    bookingLeads: number
    newsletterSignups: number
    conversionRate: number
  }
  dailySeries: {
    date: string
    visits: number
    uniqueVisitors: number
    leads: number
    whatsappClicks: number
  }[]
  topPages: { path: string; views: number; uniqueVisitors: number }[]
  topTours: { label: string; views: number }[]
  sources: { source: string; visits: number }[]
  devices: { mobile: number; desktop: number; tablet: number }
  countries: { country: string; visits: number }[]
  languages: { vi: number; en: number }
  trackingConfig: {
    ga4Configured: boolean
    metaPixelConfigured: boolean
    gtmConfigured: boolean
    gscConfigured: boolean
    publicStatsEnabled: boolean
    visitCountOffset: number
  }
}

export interface BlogPost {
  id: string
  slug: string
  titleEn: string
  titleVi: string
  excerptEn: string
  excerptVi: string
  contentEn: string
  contentVi: string
  category: string
  coverImage?: string
  coverAlt?: string
  author: string
  seo?: { title?: string; description?: string }
  published: boolean
  publishedAt?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface PressMediaItem {
  id: string
  outlet: string
  titleEn: string
  titleVi: string
  summaryEn?: string
  summaryVi?: string
  url?: string
  image?: string
  publishedDate?: string
  published: boolean
  sortOrder?: number
}

export interface MediaAssetItem {
  id: string
  key: string
  url: string
  fileId?: string | null
  provider?: string
  contentType: string
  sizeBytes: number
  altEn?: string | null
  altVi?: string | null
  category?: string
  uploadedBy?: string | null
  createdAt: string
}

export interface DriverRecord {
  id: string
  name: string
  phone: string
  licenseNo?: string | null
  languages: string
  status: 'active' | 'busy' | 'off' | 'inactive'
  notes?: string | null
}

export interface GuideRecord {
  id: string
  name: string
  phone: string
  languages: string
  specialty?: string | null
  status: 'active' | 'busy' | 'off' | 'inactive'
  notes?: string | null
}

export interface FleetUnitRecord {
  id: string
  plateNumber: string
  model: string
  seats: number
  vehicleTypeId?: string | null
  ownerType: 'company' | 'partner'
  partnerName?: string | null
  status: 'available' | 'in_use' | 'maintenance' | 'inactive'
  notes?: string | null
}

export interface DispatchAssignmentRecord {
  id: string
  bookingId: string
  bookingCode?: string
  tourName?: string
  customerName?: string
  serviceDate: string
  fleetUnitId?: string | null
  plateNumber?: string | null
  driverId?: string | null
  driverName?: string | null
  guideId?: string | null
  guideName?: string | null
  status: 'scheduled' | 'dispatched' | 'in_progress' | 'completed' | 'cancelled'
  notes?: string | null
  assignedBy?: string | null
}

export interface PaymentRecord {
  id: string
  bookingId: string
  bookingCode?: string
  customerName?: string
  paymentType: 'deposit' | 'installment' | 'final' | 'refund'
  amountUsd: number
  currency: string
  method: 'cash' | 'bank_transfer' | 'card' | 'wise' | 'paypal' | 'other'
  reference?: string | null
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  paidAt?: string | null
  notes?: string | null
  recordedBy?: string | null
  createdAt?: string
}

export interface ExpenseRecord {
  id: string
  bookingId?: string | null
  bookingCode?: string | null
  category: 'fuel' | 'tickets' | 'driver_fee' | 'guide_fee' | 'partner_car' | 'toll_parking' | 'meal' | 'marketing' | 'other'
  amountUsd: number
  description: string
  incurredDate: string
  recordedBy?: string | null
  createdAt?: string
}

export interface FinanceSummary {
  recognizedRevenueUsd: number
  collectedUsd: number
  refundedUsd: number
  outstandingUsd: number
  totalExpensesUsd: number
  netProfitUsd: number
}

export interface ReportsData {
  totalBookings: number
  revenueUsd: number
  expensesUsd: number
  profitUsd: number
  conversionRate: number
  cancelRate: number
  returnCustomerRate: number
  avgBookingValueUsd: number
  sourceBreakdown: { source: string; count: number }[]
  campaignBreakdown: { campaign: string; bookings: number; revenue: number }[]
  staffPerformance: { staff: string; bookings: number; confirmed: number; revenue: number }[]
  monthlySeries: { month: string; bookings: number; revenue: number }[]
}

export interface PublicLookupResult {
  booking: {
    bookingCode: string
    status: BookingStatus
    serviceType: ServiceType
    tourName: string
    travelDate?: string | null
    adults: number
    children: number
    vehicleType: string
    pickupLocation?: string | null
    dropoffLocation?: string | null
    optionalServices: string[]
    customerName: string
    currency: Currency
    priceMode: 'fixed' | 'contact'
    estimatedTotalUsd?: number | null
    quotedTotalUsd?: number | null
    notes?: string | null
    createdAt: string
    updatedAt: string
  }
  statusHistory: { oldStatus: BookingStatus | null; newStatus: BookingStatus; note?: string; createdAt: string }[]
  quotations: QuotationRecord[]
}
