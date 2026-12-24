import { useState } from 'react'
import { SITE } from '../../config'
import {
  formatBookingActor,
  formatBookingHistoryNote,
  formatBookingStatusLabel,
} from '../../lib/adminFormatters'
import { todayIsoLocal } from '../../lib/adminI18n'
import { useI18n } from '../../lib/i18n'
import { BOOKING_STATUSES, BookingRecord, BookingStatus, QuotationLineItem } from '../../lib/types'
import { ConfirmModal } from './ConfirmModal'
import { DateField } from '../DateField'
import { SelectField } from '../DropdownIcon'

interface BookingDetailModalProps {
  booking: BookingRecord
  staffEmails: string[]
  whatsappNumber?: string
  onClose: () => void
  onUpdate: (id: string, patch: Partial<BookingRecord> & { statusNote?: string }) => void
  onSaveQuote: (
    bookingId: string,
    quote: {
      items: QuotationLineItem[]
      discountUsd: number
      totalUsd: number
      validUntil?: string
      notes?: string
    }
  ) => void
  onDelete: (id: string) => void
}

const SERVICE_TYPE_LABELS: Record<string, { vi: string; en: string }> = {
  tour: { vi: 'Tour riêng', en: 'Private tour' },
  private_car: { vi: 'Thuê xe riêng', en: 'Private car' },
  airport_transfer: { vi: 'Đưa đón sân bay', en: 'Airport transfer' },
  custom: { vi: 'Thiết kế riêng', en: 'Custom itinerary' },
}

const BOOKING_TRANSITIONS: Record<string, Set<string>> = {
  new_inquiry: new Set(['new_inquiry', 'pending', 'quotation_sent', 'awaiting_confirmation', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  pending: new Set(['pending', 'new_inquiry', 'quotation_sent', 'awaiting_confirmation', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  quotation_sent: new Set(['quotation_sent', 'pending', 'awaiting_confirmation', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  awaiting_confirmation: new Set(['awaiting_confirmation', 'pending', 'quotation_sent', 'confirmed', 'in_progress', 'completed', 'cancelled', 'rejected']),
  confirmed: new Set(['confirmed', 'pending', 'in_progress', 'completed', 'cancelled']),
  in_progress: new Set(['in_progress', 'confirmed', 'completed', 'cancelled']),
  completed: new Set(['completed']),
  cancelled: new Set(['cancelled', 'pending']),
  rejected: new Set(['rejected', 'pending', 'quotation_sent']),
}

function isTransitionAllowed(from: string, to: string): boolean {
  if (from === to) return true
  return BOOKING_TRANSITIONS[from]?.has(to) ?? false
}

export default function BookingDetailModal({
  booking,
  staffEmails,
  whatsappNumber,
  onClose,
  onUpdate,
  onSaveQuote,
  onDelete,
}: BookingDetailModalProps) {
  const { lang } = useI18n()
  const vi = lang === 'vi'

  const [status, setStatus] = useState<BookingStatus>(booking.status)
  const [statusNote, setStatusNote] = useState('')
  const [assignedTo, setAssignedTo] = useState(booking.assignedTo ?? '')
  const [internalNotes, setInternalNotes] = useState(booking.internalNotes ?? '')
  const [quotedTotalUsd, setQuotedTotalUsd] = useState<string>(
    booking.quotedTotalUsd !== null && booking.quotedTotalUsd !== undefined
      ? String(booking.quotedTotalUsd)
      : booking.estimatedTotalUsd !== null && booking.estimatedTotalUsd !== undefined
        ? String(booking.estimatedTotalUsd)
        : ''
  )

  const [quoteItems, setQuoteItems] = useState<QuotationLineItem[]>(
    booking.quotation?.items?.length
      ? booking.quotation.items
      : [
          {
            label: `${booking.tourName} (${booking.vehicleType})`,
            qty: 1,
            unitPriceUsd: Number(booking.quotedTotalUsd ?? booking.estimatedTotalUsd ?? 0),
          },
        ]
  )
  const [discountUsd, setDiscountUsd] = useState<number>(booking.quotation?.discountUsd ?? 0)
  const [validUntil, setValidUntil] = useState<string>(booking.quotation?.validUntil ?? '')
  const [quoteNotes, setQuoteNotes] = useState<string>(booking.quotation?.notes ?? '')
  const [copiedQuote, setCopiedQuote] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const subtotal = quoteItems.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.unitPriceUsd) || 0), 0)
  const computedTotal = Math.max(0, Math.round((subtotal - (Number(discountUsd) || 0)) * 100) / 100)

  const handleSaveDetails = () => {
    onUpdate(booking.id, {
      status,
      statusNote: statusNote.trim() || undefined,
      assignedTo: assignedTo.trim() || null,
      internalNotes,
      quotedTotalUsd: quotedTotalUsd.trim() ? Number(quotedTotalUsd) : null,
    })
    setStatusNote('')
  }

  const handleSaveQuote = () => {
    onSaveQuote(booking.id, {
      items: quoteItems.filter(it => it.label.trim()),
      discountUsd: Number(discountUsd) || 0,
      totalUsd: computedTotal,
      validUntil: validUntil || undefined,
      notes: quoteNotes || undefined,
    })
    setQuotedTotalUsd(String(computedTotal))
  }

  const buildQuoteText = () =>
    vi
      ? [
          `DAD Explore - Báo giá chi tiết`,
          `Mã đơn: ${booking.bookingCode}`,
          `Khách hàng: ${booking.customerName}`,
          `Dịch vụ: ${booking.tourName}`,
          `Ngày đi: ${booking.travelDate || 'Linh hoạt'} • ${booking.adults} người lớn${booking.children > 0 ? `, ${booking.children} trẻ em` : ''} • ${booking.vehicleType}`,
          booking.pickupLocation ? `Điểm đón: ${booking.pickupLocation}` : '',
          booking.dropoffLocation ? `Điểm trả: ${booking.dropoffLocation}` : '',
          '---',
          ...quoteItems
            .filter(it => it.label.trim())
            .map(it => `- ${it.label}: ${it.qty} x $${it.unitPriceUsd} = $${(it.qty * it.unitPriceUsd).toFixed(2)}`),
          discountUsd > 0 ? `Giảm giá: -$${Number(discountUsd).toFixed(2)}` : '',
          `TỔNG CỘNG: $${computedTotal.toFixed(2)} USD`,
          validUntil ? `Hiệu lực đến: ${validUntil}` : '',
          quoteNotes ? `Ghi chú: ${quoteNotes}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `DAD Explore - Detailed Quotation`,
          `Booking code: ${booking.bookingCode}`,
          `Customer: ${booking.customerName}`,
          `Service: ${booking.tourName}`,
          `Travel date: ${booking.travelDate || 'Flexible'} • ${booking.adults} adult(s)${booking.children > 0 ? `, ${booking.children} child(ren)` : ''} • ${booking.vehicleType}`,
          booking.pickupLocation ? `Pickup: ${booking.pickupLocation}` : '',
          booking.dropoffLocation ? `Dropoff: ${booking.dropoffLocation}` : '',
          '---',
          ...quoteItems
            .filter(it => it.label.trim())
            .map(it => `- ${it.label}: ${it.qty} x $${it.unitPriceUsd} = $${(it.qty * it.unitPriceUsd).toFixed(2)}`),
          discountUsd > 0 ? `Discount: -$${Number(discountUsd).toFixed(2)}` : '',
          `TOTAL: $${computedTotal.toFixed(2)} USD`,
          validUntil ? `Valid until: ${validUntil}` : '',
          quoteNotes ? `Notes: ${quoteNotes}` : '',
        ]
          .filter(Boolean)
          .join('\n')

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(buildQuoteText())
      setCopiedQuote(true)
      window.setTimeout(() => setCopiedQuote(false), 2000)
    } catch {
      setCopiedQuote(false)
    }
  }

  const cleanPhone = booking.customerPhone.replace(/[^\d]/g, '')
  const waHref = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(buildQuoteText())}`
    : `https://wa.me/${whatsappNumber || SITE.whatsapp}?text=${encodeURIComponent(buildQuoteText())}`

  const statusLabel = (code: string) => formatBookingStatusLabel(code, lang)

  const fieldCls =
    'mt-1.5 block min-h-[2.625rem] w-full rounded-lg border border-sand bg-ivory px-3.5 py-2 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20'

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/65"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={vi ? `Đơn đặt chỗ ${booking.bookingCode}` : `Booking ${booking.bookingCode}`}
    >
      <aside
        className="flex h-full w-full max-w-2xl flex-col bg-ivory shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-sand bg-ivory px-6 pb-4 pt-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-dark">
              {SERVICE_TYPE_LABELS[booking.serviceType]?.[lang] || booking.serviceType.replace(/_/g, ' ')}
            </p>
            <h2 className="mt-0.5 font-serif text-2xl font-bold text-ink md:text-3xl">
              {booking.bookingCode}
            </h2>
            <p className="mt-1 text-sm text-ink/70">
              {vi ? 'Tạo lúc:' : 'Created:'} {booking.createdAt}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-sand bg-white text-xl leading-none text-ink transition hover:border-teal hover:bg-sand/50"
            aria-label={vi ? 'Đóng' : 'Close'}
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
        {/* Customer & Trip summary */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-sand bg-white p-4 text-sm leading-relaxed shadow-sm">
            <h3 className="font-serif text-base font-bold text-teal-dark">
              {vi ? 'Khách hàng' : 'Customer'}
            </h3>
            <p className="mt-2 font-bold text-ink">{booking.customerName}</p>
            <p className="mt-0.5 text-ink/85">
              {vi ? 'SĐT / WhatsApp:' : 'Phone / WhatsApp:'} <strong className="text-ink">{booking.customerPhone}</strong>
            </p>
            <p className="mt-0.5 text-ink/85">
              {vi ? 'Thư điện tử:' : 'Email:'} {booking.customerEmail || '-'}
            </p>
            <p className="mt-0.5 text-ink/85">
              {vi ? 'Quốc gia:' : 'Country:'} {booking.customerCountry || '-'}
            </p>
            {booking.attribution && (booking.attribution.utm_source || booking.attribution.fbclid || booking.attribution.gclid) && (
              <p className="mt-2.5 rounded-lg bg-amber-soft/70 px-2.5 py-1.5 text-xs font-semibold text-ink">
                {vi ? 'Nguồn QC:' : 'Ad source:'}{' '}
                {booking.attribution.utm_source || (booking.attribution.fbclid ? 'Facebook' : 'Google')}
                {booking.attribution.utm_campaign ? ` / ${booking.attribution.utm_campaign}` : ''}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-sand bg-white p-4 text-sm leading-relaxed shadow-sm">
            <h3 className="font-serif text-base font-bold text-teal-dark">
              {vi ? 'Thông tin chuyến đi' : 'Trip details'}
            </h3>
            <p className="mt-2 font-bold text-ink">{booking.tourName}</p>
            <p className="mt-0.5 text-ink/85">
              {vi ? 'Ngày đi:' : 'Travel date:'}{' '}
              <strong className="text-ink">{booking.travelDate || (vi ? 'Linh hoạt' : 'Flexible')}</strong>
            </p>
            <p className="mt-0.5 text-ink/85">
              {vi
                ? `Khách: ${booking.adults} người lớn${booking.children > 0 ? `, ${booking.children} trẻ em` : ''}`
                : `Guests: ${booking.adults} adult(s)${booking.children > 0 ? `, ${booking.children} child(ren)` : ''}`}
            </p>
            <p className="mt-0.5 text-ink/85">
              {vi ? 'Loại xe:' : 'Vehicle:'} {booking.vehicleType}
            </p>
            {booking.pickupLocation && (
              <p className="mt-0.5 text-ink/85">
                {vi ? 'Điểm đón:' : 'Pickup:'} {booking.pickupLocation}
              </p>
            )}
            {booking.dropoffLocation && (
              <p className="mt-0.5 text-ink/85">
                {vi ? 'Điểm trả:' : 'Dropoff:'} {booking.dropoffLocation}
              </p>
            )}
            {booking.flightNumber && (
              <p className="mt-0.5 text-ink/85">
                {vi ? 'Chuyến bay:' : 'Flight:'} {booking.flightNumber} ({booking.arrivalTime || '-'})
              </p>
            )}
            {booking.notes && (
              <p className="mt-2 rounded-lg bg-ivory px-2.5 py-1.5 text-sm italic text-ink/80">
                {vi ? 'Ghi chú khách:' : 'Guest notes:'} {booking.notes}
              </p>
            )}
          </div>
        </div>

        {/* Status & Assignment */}
        <div className="mt-5 rounded-xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">
            {vi ? 'Trạng thái & Phân công' : 'Status & Assignment'}
          </h3>
          <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Trạng thái đơn' : 'Booking status'}
              <SelectField className={fieldCls} value={status} onChange={e => setStatus(e.target.value as BookingStatus)}>
                {BOOKING_STATUSES.map(s => (
                  <option
                    key={s.value}
                    value={s.value}
                    disabled={!isTransitionAllowed(booking.status, s.value)}
                  >
                    {vi ? s.labelVi : s.labelEn}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Nhân viên phụ trách' : 'Assigned staff'}
              <SelectField className={fieldCls} value={assignedTo} onChange={e => setAssignedTo(e.target.value)}>
                <option value="">{vi ? 'Chưa phân công' : 'Unassigned'}</option>
                {staffEmails.map(em => (
                  <option key={em} value={em}>{em}</option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Tổng báo giá chốt (USD)' : 'Final quoted total (USD)'}
              <input
                type="number"
                min={0}
                step="0.01"
                className={fieldCls}
                value={quotedTotalUsd}
                onChange={e => setQuotedTotalUsd(e.target.value)}
                placeholder={vi ? 'VD: 120' : 'e.g. 120'}
              />
            </label>
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Ghi chú lịch sử đổi trạng thái' : 'Status change note'}
              <input
                className={fieldCls}
                value={statusNote}
                onChange={e => setStatusNote(e.target.value)}
                placeholder={vi ? 'VD: Đã gọi xác nhận giờ đón' : 'e.g. Confirmed pickup time by phone'}
              />
            </label>
          </div>
          <label className="mt-4 block text-sm font-semibold text-ink">
            {vi ? 'Ghi chú nội bộ' : 'Internal notes'}
            <textarea
              rows={2}
              className={fieldCls}
              value={internalNotes}
              onChange={e => setInternalNotes(e.target.value)}
              placeholder={vi ? 'Nhập ghi chú nội bộ cho đơn này...' : 'Enter internal notes for this booking...'}
            />
          </label>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleSaveDetails}
              className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
            >
              {vi ? 'Lưu cập nhật đơn' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="rounded-full border border-red-200 bg-red-50/70 px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
            >
              {vi ? 'Xóa đơn' : 'Delete booking'}
            </button>
          </div>
        </div>

        {/* Quotation Builder */}
        <div className="mt-5 rounded-xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">
            {vi ? 'Tạo báo giá chi tiết' : 'Build detailed quotation'}
          </h3>
          <div className="mt-3.5 space-y-2.5">
            <div className="hidden grid-cols-12 gap-2 px-1 text-xs font-bold uppercase tracking-wide text-ink/55 sm:grid">
              <span className="col-span-6">{vi ? 'Hạng mục' : 'Item'}</span>
              <span className="col-span-2">{vi ? 'SL' : 'Qty'}</span>
              <span className="col-span-3">{vi ? 'Đơn giá (USD)' : 'Unit price (USD)'}</span>
              <span className="col-span-1 text-center">{vi ? 'Xóa' : 'Del'}</span>
            </div>
            {quoteItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <input
                  className="col-span-6 min-h-[2.4rem] rounded-lg border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none"
                  placeholder={vi ? 'Hạng mục (VD: Xe 7 chỗ, vé cáp treo...)' : 'Item (e.g. 7-seat car, tickets...)'}
                  value={item.label}
                  onChange={e =>
                    setQuoteItems(prev => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                  }
                />
                <input
                  type="number"
                  min={1}
                  className="col-span-2 min-h-[2.4rem] rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-sm text-ink focus:border-teal focus:outline-none"
                  value={item.qty}
                  onChange={e =>
                    setQuoteItems(prev =>
                      prev.map((x, i) => (i === idx ? { ...x, qty: Math.max(1, Number(e.target.value) || 1) } : x))
                    )
                  }
                />
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  className="col-span-3 min-h-[2.4rem] rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-sm text-ink focus:border-teal focus:outline-none"
                  value={item.unitPriceUsd}
                  onChange={e =>
                    setQuoteItems(prev =>
                      prev.map((x, i) => (i === idx ? { ...x, unitPriceUsd: Number(e.target.value) || 0 } : x))
                    )
                  }
                />
                <div className="col-span-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setQuoteItems(prev => prev.filter((_, i) => i !== idx))}
                    title={vi ? 'Xóa hạng mục này' : 'Remove item'}
                    aria-label={vi ? 'Xóa dòng' : 'Remove row'}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-300 bg-red-50 text-red-600 shadow-sm transition hover:border-red-600 hover:bg-red-600 hover:text-white"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setQuoteItems(prev => [...prev, { label: '', qty: 1, unitPriceUsd: 0 }])}
              className="rounded-full border border-teal/50 bg-teal/5 px-4 py-2 text-sm font-semibold text-teal-dark transition hover:bg-teal/15"
            >
              {vi ? '+ Thêm hạng mục' : '+ Add line item'}
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Giảm giá (USD)' : 'Discount (USD)'}
              <input
                type="number"
                min={0}
                className={fieldCls}
                value={discountUsd}
                onChange={e => setDiscountUsd(Number(e.target.value) || 0)}
              />
            </label>
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Hiệu lực đến ngày' : 'Valid until'}
              <DateField
                min={todayIsoLocal()}
                className={fieldCls}
                value={validUntil}
                onChange={setValidUntil}
              />
            </label>
          </div>
          <label className="mt-4 block text-sm font-semibold text-ink">
            {vi ? 'Ghi chú báo giá' : 'Quotation notes'}
            <input
              className={fieldCls}
              value={quoteNotes}
              onChange={e => setQuoteNotes(e.target.value)}
              placeholder={vi ? 'Bao gồm xăng, cầu đường, nước uống...' : 'Includes fuel, tolls, bottled water...'}
            />
          </label>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
            <p className="font-serif text-xl font-bold text-teal-dark">
              {vi ? 'Tổng:' : 'Total:'} ${computedTotal.toFixed(2)} USD
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveQuote}
                className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
              >
                {vi ? 'Lưu báo giá' : 'Save quotation'}
              </button>
              <button
                type="button"
                onClick={copyQuote}
                className="rounded-full border border-teal px-4 py-2.5 text-sm font-semibold text-teal-dark transition hover:bg-teal hover:text-white"
              >
                {copiedQuote ? (vi ? 'Đã chép' : 'Copied') : (vi ? 'Sao chép báo giá' : 'Copy quote')}
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-ink transition hover:brightness-95"
              >
                {vi ? 'Gửi WhatsApp' : 'Send WhatsApp'}
              </a>
            </div>
          </div>
        </div>

        {/* Status History */}
        <div className="mt-5 rounded-xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">
            {vi ? 'Lịch sử xử lý' : 'Status history'}
          </h3>
          <ol className="mt-3 space-y-2.5 text-sm">
            {(booking.statusHistory ?? []).map((ev, i) => (
              <li key={i} className="rounded-lg bg-ivory px-3.5 py-2.5">
                <span className="font-bold text-teal-dark">{statusLabel(ev.newStatus)}</span>
                {ev.oldStatus && (
                  <span className="text-ink/60">
                    {' '}({vi ? 'từ' : 'from'} {statusLabel(ev.oldStatus)})
                  </span>
                )}
                {' '}• {formatBookingActor(ev.changedBy, lang)} • <span className="text-ink/65">{ev.createdAt}</span>
                {ev.note && <p className="mt-1 text-ink/85">{formatBookingHistoryNote(ev.note, lang)}</p>}
              </li>
            ))}
            {(!booking.statusHistory || booking.statusHistory.length === 0) && (
              <li className="text-ink/65">{vi ? 'Chưa có lịch sử thay đổi.' : 'No status history yet.'}</li>
            )}
          </ol>
        </div>
        </div>
      </aside>
      <ConfirmModal
        open={confirmDelete}
        title={vi ? 'Xóa đơn đặt chỗ' : 'Delete booking'}
        message={
          vi
            ? `Bạn có chắc chắn muốn xóa đơn ${booking.bookingCode}? Thao tác này không thể hoàn tác.`
            : `Are you sure you want to delete booking ${booking.bookingCode}? This cannot be undone.`
        }
        confirmLabel={vi ? 'Xóa đơn' : 'Delete booking'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        variant="danger"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false)
          onDelete(booking.id)
          onClose()
        }}
      />
    </div>
  )
}
