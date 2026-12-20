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
  items: QuotationLineItem[]
  discountUsd: number
  totalUsd: number
  validUntil?: string
  notes?: string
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
}

export interface BookingRecord extends BookingPayload {
  id: string
  bookingCode: string
  status: BookingStatus
  assignedTo?: string | null
  internalNotes?: string | null
  quotedTotalUsd?: number | null
  statusHistory?: BookingStatusEvent[]
  quotation?: QuotationRecord | null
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
  recentActivities: AuditLogRecord[]
}
