import { useState } from 'react'
import { SITE } from '../../config'
import { todayIsoLocal } from '../../lib/adminI18n'
import { BOOKING_STATUSES, BookingRecord, BookingStatus, QuotationLineItem } from '../../lib/types'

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

export default function BookingDetailModal({
  booking,
  staffEmails,
  whatsappNumber,
  onClose,
  onUpdate,
  onSaveQuote,
  onDelete,
}: BookingDetailModalProps) {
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
    [
      `DAD Explore - Quotation`,
      `Ref: ${booking.bookingCode}`,
      `Guest: ${booking.customerName}`,
      `Service: ${booking.tourName}`,
      `Date: ${booking.travelDate || 'Flexible'} | ${booking.adults}A/${booking.children}C | ${booking.vehicleType}`,
      booking.pickupLocation ? `Pickup: ${booking.pickupLocation}` : '',
      booking.dropoffLocation ? `Drop-off: ${booking.dropoffLocation}` : '',
      '---',
      ...quoteItems
        .filter(it => it.label.trim())
        .map(it => `- ${it.label}: ${it.qty} x $${it.unitPriceUsd} = $${(it.qty * it.unitPriceUsd).toFixed(2)}`),
      discountUsd > 0 ? `Discount: -$${Number(discountUsd).toFixed(2)}` : '',
      `TOTAL: $${computedTotal.toFixed(2)} USD`,
      validUntil ? `Valid until: ${validUntil}` : '',
      quoteNotes ? `Note: ${quoteNotes}` : '',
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

  const fieldCls =
    'mt-1 block min-h-[2.4rem] w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none'

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Booking ${booking.bookingCode}`}
    >
      <aside
        className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-ivory p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-sand pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-teal-dark">{booking.serviceType.replace('_', ' ')}</p>
            <h2 className="font-serif text-2xl font-bold text-ink">{booking.bookingCode}</h2>
            <p className="text-xs text-ink/65">Tao luc: {booking.createdAt}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-sand bg-white px-3 py-1 text-lg leading-none hover:border-teal"
            aria-label="Dong"
          >
            x
          </button>
        </div>

        {/* Customer & Trip summary */}
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-sand bg-white p-4 text-xs leading-relaxed">
            <h3 className="font-serif text-sm font-bold text-teal-dark">Khach hang</h3>
            <p className="mt-1.5 font-semibold text-ink">{booking.customerName}</p>
            <p>SDT / WhatsApp: <strong>{booking.customerPhone}</strong></p>
            <p>Email: {booking.customerEmail || '-'}</p>
            <p>Quoc gia: {booking.customerCountry || '-'}</p>
            {booking.attribution && (booking.attribution.utm_source || booking.attribution.fbclid || booking.attribution.gclid) && (
              <p className="mt-2 rounded bg-amber-soft/60 px-2 py-1 text-[11px] font-medium text-ink">
                Nguon QC: {booking.attribution.utm_source || (booking.attribution.fbclid ? 'facebook' : 'google')}
                {booking.attribution.utm_campaign ? ` / ${booking.attribution.utm_campaign}` : ''}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-sand bg-white p-4 text-xs leading-relaxed">
            <h3 className="font-serif text-sm font-bold text-teal-dark">Thong tin chuyen di</h3>
            <p className="mt-1.5 font-semibold text-ink">{booking.tourName}</p>
            <p>Ngay di: <strong>{booking.travelDate || 'Linh hoat'}</strong></p>
            <p>Khach: {booking.adults} nguoi lon, {booking.children} tre em | Xe: {booking.vehicleType}</p>
            {booking.pickupLocation && <p>Don: {booking.pickupLocation}</p>}
            {booking.dropoffLocation && <p>Tra: {booking.dropoffLocation}</p>}
            {booking.flightNumber && <p>Chuyen bay: {booking.flightNumber} ({booking.arrivalTime || '-'})</p>}
            {booking.notes && <p className="mt-1.5 italic text-ink/75">Ghi chu khach: {booking.notes}</p>}
          </div>
        </div>

        {/* Status & Assignment */}
        <div className="mt-5 rounded-xl border border-sand bg-white p-4">
          <h3 className="font-serif text-base font-bold text-ink">Trang thai &amp; Phan cong</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium">
              Trang thai don
              <select className={fieldCls} value={status} onChange={e => setStatus(e.target.value as BookingStatus)}>
                {BOOKING_STATUSES.map(s => (
                  <option key={s.value} value={s.value}>{s.labelVi} ({s.labelEn})</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium">
              Nhan vien phu trach
              <select className={fieldCls} value={assignedTo} onChange={e => setAssignedTo(e.target.value)}>
                <option value="">Chua phan cong</option>
                {staffEmails.map(em => (
                  <option key={em} value={em}>{em}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-medium">
              Tong bao gia chot (USD)
              <input
                type="number"
                min={0}
                step="0.01"
                className={fieldCls}
                value={quotedTotalUsd}
                onChange={e => setQuotedTotalUsd(e.target.value)}
                placeholder="VD: 120"
              />
            </label>
            <label className="text-xs font-medium">
              Ghi chu lich su doi trang thai
              <input
                className={fieldCls}
                value={statusNote}
                onChange={e => setStatusNote(e.target.value)}
                placeholder="VD: Da goi xac nhan gio don"
              />
            </label>
          </div>
          <label className="mt-3 block text-xs font-medium">
            Ghi chu noi bo (chi admin thay)
            <textarea
              rows={2}
              className={fieldCls}
              value={internalNotes}
              onChange={e => setInternalNotes(e.target.value)}
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSaveDetails}
              className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white hover:bg-teal-dark"
            >
              Luu cap nhat don
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Xoa booking ${booking.bookingCode}?`)) {
                  onDelete(booking.id)
                  onClose()
                }
              }}
              className="rounded-full border border-red-200 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Xoa don
            </button>
          </div>
        </div>

        {/* Quotation Builder */}
        <div className="mt-5 rounded-xl border border-sand bg-white p-4">
          <h3 className="font-serif text-base font-bold text-ink">Tao bao gia chi tiet (Quotation)</h3>
          <div className="mt-3 space-y-2">
            {quoteItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <input
                  className="col-span-6 rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs"
                  placeholder="Hang muc (VD: Xe 7 cho, ve cap treo...)"
                  value={item.label}
                  onChange={e =>
                    setQuoteItems(prev => prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                  }
                />
                <input
                  type="number"
                  min={1}
                  className="col-span-2 rounded-lg border border-sand bg-ivory px-2 py-1.5 text-xs"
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
                  className="col-span-3 rounded-lg border border-sand bg-ivory px-2 py-1.5 text-xs"
                  value={item.unitPriceUsd}
                  onChange={e =>
                    setQuoteItems(prev =>
                      prev.map((x, i) => (i === idx ? { ...x, unitPriceUsd: Number(e.target.value) || 0 } : x))
                    )
                  }
                />
                <button
                  type="button"
                  onClick={() => setQuoteItems(prev => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-center text-xs font-bold text-red-600 hover:underline"
                  aria-label="Xoa dong"
                >
                  x
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setQuoteItems(prev => [...prev, { label: '', qty: 1, unitPriceUsd: 0 }])}
              className="rounded-full border border-teal/40 bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark hover:bg-teal/15"
            >
              Thêm hạng mục
            </button>
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Giảm giá (USD)
              <input
                type="number"
                min={0}
                className={fieldCls}
                value={discountUsd}
                onChange={e => setDiscountUsd(Number(e.target.value) || 0)}
              />
            </label>
            <label className="text-sm font-medium">
              Hiệu lực đến ngày
              <input
                type="date"
                min={todayIsoLocal()}
                className={fieldCls}
                value={validUntil}
                onChange={e => setValidUntil(e.target.value)}
              />
            </label>
          </div>
          <label className="mt-3 block text-sm font-medium">
            Ghi chú báo giá
            <input
              className={fieldCls}
              value={quoteNotes}
              onChange={e => setQuoteNotes(e.target.value)}
              placeholder="Bao gồm xăng, cầu đường, nước uống..."
            />
          </label>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-3">
            <p className="font-serif text-lg font-bold text-teal-dark">
              Tổng: ${computedTotal.toFixed(2)} USD
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveQuote}
                className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white hover:bg-teal-dark"
              >
                Luu bao gia
              </button>
              <button
                type="button"
                onClick={copyQuote}
                className="rounded-full border border-teal px-4 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
              >
                {copiedQuote ? 'Da chep' : 'Copy bao gia'}
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink hover:brightness-95"
              >
                Gui WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Status History */}
        <div className="mt-5 rounded-xl border border-sand bg-white p-4">
          <h3 className="font-serif text-base font-bold text-ink">Lich su xu ly</h3>
          <ol className="mt-3 space-y-2 text-xs">
            {(booking.statusHistory ?? []).map((ev, i) => (
              <li key={i} className="rounded-lg bg-ivory px-3 py-2">
                <span className="font-bold text-teal-dark">{ev.newStatus}</span>
                {ev.oldStatus && <span className="text-ink/55"> (tu {ev.oldStatus})</span>}
                {' '} - {ev.changedBy} - <span className="text-ink/60">{ev.createdAt}</span>
                {ev.note && <p className="mt-0.5 text-ink/80">{ev.note}</p>}
              </li>
            ))}
            {(!booking.statusHistory || booking.statusHistory.length === 0) && (
              <li className="text-ink/60">Chua co lich su thay doi.</li>
            )}
          </ol>
        </div>
      </aside>
    </div>
  )
}
