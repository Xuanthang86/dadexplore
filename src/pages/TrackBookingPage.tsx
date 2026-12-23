import { FormEvent, useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { SITE } from '../config'
import { lookupBooking, submitCustomerBookingAction } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'
import type { BookingStatus, PublicLookupResult } from '../lib/types'

interface TrackBookingPageProps {
  onBack: () => void
  settings?: Record<string, string>
}

const STATUS_LABELS: Record<BookingStatus, { vi: string; en: string; tone: string }> = {
  new_inquiry: { vi: 'Yêu cầu mới', en: 'New Inquiry', tone: 'bg-sand text-ink' },
  pending: { vi: 'Chờ xử lý', en: 'Pending', tone: 'bg-amber/25 text-ink' },
  quotation_sent: { vi: 'Đã gửi báo giá', en: 'Quotation Sent', tone: 'bg-teal/15 text-teal-dark' },
  awaiting_confirmation: { vi: 'Chờ xác nhận', en: 'Awaiting Confirmation', tone: 'bg-amber/35 text-ink' },
  confirmed: { vi: 'Đã xác nhận', en: 'Confirmed', tone: 'bg-teal text-white' },
  in_progress: { vi: 'Đang thực hiện', en: 'In Progress', tone: 'bg-teal-dark text-white' },
  completed: { vi: 'Hoàn tất', en: 'Completed', tone: 'bg-emerald-100 text-emerald-900' },
  cancelled: { vi: 'Đã hủy', en: 'Cancelled', tone: 'bg-red-100 text-red-900' },
  rejected: { vi: 'Từ chối', en: 'Rejected', tone: 'bg-red-100 text-red-900' },
}

const QUOTE_STATUS_VI: Record<string, string> = {
  draft: 'nháp',
  sent: 'đã gửi',
  accepted: 'đã đồng ý',
  rejected: 'từ chối',
}

function formatVehicleType(raw: string, lang: 'en' | 'vi'): string {
  if (!raw) return ''
  if (lang === 'vi') {
    const seatsMatch = raw.match(/(\d+)\s*seats?\b/i)
    if (seatsMatch) return `${seatsMatch[1]} chỗ`
    return raw.replace(/\bseats?\b/gi, 'chỗ')
  }
  const choMatch = raw.match(/(\d+)\s*chỗ\b/i)
  if (choMatch) return `${choMatch[1]} seats`
  return raw
}

function formatHistoryNote(note: string, lang: 'en' | 'vi'): string {
  if (lang !== 'vi' || !note) return note
  const trimmed = note.trim()

  if (/^Submitted via website booking (engine|form)\.?$/i.test(trimmed)) {
    return 'Đã gửi qua hệ thống đặt chỗ trên website'
  }
  const viaSite = trimmed.match(/^Submitted via website \((.+)\)\.?$/i)
  if (viaSite) {
    return `Đã gửi qua website (${viaSite[1]})`
  }
  const viaOther = trimmed.match(/^Submitted via (.+)\.?$/i)
  if (viaOther) {
    return `Đã gửi qua ${viaOther[1]}`
  }
  if (/^Manual booking created in Admin\.?$/i.test(trimmed)) {
    return 'Tạo đặt chỗ thủ công trên trang quản trị'
  }
  if (/^Customer accepted quotation online\.?$/i.test(trimmed)) {
    return 'Khách hàng đã đồng ý báo giá trực tuyến.'
  }
  const acceptMsg = trimmed.match(/^Customer accepted quotation:\s*(.+)$/i)
  if (acceptMsg) {
    return `Khách hàng đồng ý báo giá: ${acceptMsg[1]}`
  }
  if (/^Customer declined quotation online\.?$/i.test(trimmed)) {
    return 'Khách hàng từ chối báo giá trực tuyến.'
  }
  const revMsg = trimmed.match(/^Customer requested quotation revision:\s*(.+)$/i)
  if (revMsg) {
    return `Khách hàng yêu cầu điều chỉnh báo giá: ${revMsg[1]}`
  }
  if (/^Customer requested itinerary change\.?$/i.test(trimmed)) {
    return 'Khách hàng yêu cầu chỉnh sửa lịch trình.'
  }
  const changeMsg = trimmed.match(/^Customer requested change:\s*(.+)$/i)
  if (changeMsg) {
    return `Khách hàng yêu cầu chỉnh sửa: ${changeMsg[1]}`
  }
  if (/^Customer requested cancellation online\.?$/i.test(trimmed)) {
    return 'Khách hàng yêu cầu hủy chuyến trực tuyến.'
  }
  const cancelMsg = trimmed.match(/^Customer requested cancellation:\s*(.+)$/i)
  if (cancelMsg) {
    return `Khách hàng yêu cầu hủy chuyến: ${cancelMsg[1]}`
  }
  const quoteCreated = trimmed.match(/^Quotation v(\d+)\s*\(([^)]+)\):\s*(.+)$/i)
  if (quoteCreated) {
    const statusText = QUOTE_STATUS_VI[quoteCreated[2].toLowerCase()] ?? quoteCreated[2]
    return `Báo giá phiên bản #${quoteCreated[1]} (${statusText}): ${quoteCreated[3]}`
  }
  const quoteMarked = trimmed.match(/^Quotation v(\d+)\s+marked\s+([a-z_]+):\s*(.+)$/i)
  if (quoteMarked) {
    const statusText = QUOTE_STATUS_VI[quoteMarked[2].toLowerCase()] ?? quoteMarked[2]
    return `Báo giá phiên bản #${quoteMarked[1]} (${statusText}): ${quoteMarked[3]}`
  }
  return note
}

export default function TrackBookingPage({ onBack, settings }: TrackBookingPageProps) {
  const { lang, currency } = useI18n()
  const [bookingCode, setBookingCode] = useState('')
  const [contact, setContact] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<PublicLookupResult | null>(null)
  const [actionMessage, setActionMessage] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const [actionFeedback, setActionFeedback] = useState<{ ok: boolean; text: string } | null>(null)

  const activeRate = Number(settings?.usd_to_vnd) || SITE.usdToVnd
  const activeWa = settings?.whatsapp_number || SITE.whatsapp

  const formatAmount = (usd?: number | null) => {
    if (typeof usd !== 'number' || !Number.isFinite(usd)) return lang === 'vi' ? 'Liên hệ' : 'Contact'
    if (currency === 'VND') {
      const vnd = Math.round((usd * activeRate) / 1000) * 1000
      return `${vnd.toLocaleString('vi-VN')} ₫`
    }
    return `$${usd.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
  }

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setActionFeedback(null)
    if (!bookingCode.trim() || !contact.trim()) {
      setError(
        lang === 'vi'
          ? 'Vui lòng nhập đầy đủ mã booking và email hoặc số điện thoại.'
          : 'Please enter both your booking code and email or phone number.'
      )
      return
    }
    setLoading(true)
    const res = await lookupBooking(bookingCode.trim().toUpperCase(), contact.trim())
    setLoading(false)
    if (res.ok && res.data) {
      setResult(res.data)
      return
    }
    setResult(null)
    setError(
      res.backendUnavailable
        ? lang === 'vi'
          ? 'Máy chủ tra cứu chưa được kết nối ở bản xem trước này. Vui lòng liên hệ trực tiếp qua WhatsApp để kiểm tra booking.'
          : 'Booking lookup API is not connected in this preview environment. Please message us on WhatsApp to check your booking.'
        : res.error ||
            (lang === 'vi'
              ? 'Không tìm thấy booking khớp với mã và thông tin liên hệ đã nhập.'
              : 'No booking matched that code and contact detail.')
    )
  }

  const handleAction = async (
    action: 'accept_quote' | 'reject_quote' | 'request_change' | 'request_cancel'
  ) => {
    if (!result) return
    setActionBusy(true)
    setActionFeedback(null)
    const res = await submitCustomerBookingAction({
      bookingCode: result.booking.bookingCode,
      contact: contact.trim(),
      action,
      message: actionMessage.trim() || undefined,
    })
    setActionBusy(false)
    if (res.ok && res.data) {
      setActionFeedback({
        ok: true,
        text:
          lang === 'vi'
            ? 'Đã gửi phản hồi của bạn thành công. Đội ngũ chúng tôi sẽ xác nhận sớm.'
            : 'Your response has been recorded. Our team will follow up shortly.',
      })
      setActionMessage('')
      const refreshed = await lookupBooking(result.booking.bookingCode, contact.trim())
      if (refreshed.ok && refreshed.data) setResult(refreshed.data)
      return
    }
    setActionFeedback({
      ok: false,
      text:
        res.error ||
        (lang === 'vi' ? 'Không gửi được phản hồi. Vui lòng thử lại.' : 'Failed to submit request. Please try again.'),
    })
  }

  const statusMeta = result ? STATUS_LABELS[result.booking.status] : null
  const inputCls =
    'mt-1 w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm text-ink focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20'

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <Breadcrumb
        items={[
          { label: lang === 'vi' ? 'Trang chủ' : 'Home', onClick: onBack },
          { label: lang === 'vi' ? 'Tra cứu đặt chỗ' : 'Track Booking' },
        ]}
      />

      <h1 className="text-2xl font-bold text-teal-dark md:text-4xl">
        {lang === 'vi' ? 'Tra cứu & Quản lý Booking' : 'Track & Manage Your Booking'}
      </h1>
      <p className="mt-2 max-w-2xl text-justify text-sm leading-relaxed text-ink/80">
        {lang === 'vi'
          ? 'Nhập mã tham chiếu (ví dụ DAD-20261220-XXXX) cùng email hoặc số điện thoại/WhatsApp bạn đã dùng khi đặt để xem tiến độ, báo giá chi tiết và gửi phản hồi.'
          : 'Enter your booking code (for example DAD-20261220-XXXX) along with the email or phone/WhatsApp used when booking to check status, review quotations, and send updates.'}
      </p>

      <form
        onSubmit={handleLookup}
        className="mt-6 grid gap-4 rounded-2xl border border-sand bg-white p-5 shadow-sm md:grid-cols-12 md:items-end"
      >
        <label className="text-sm font-medium md:col-span-5">
          {lang === 'vi' ? 'Mã booking' : 'Booking code'}
          <input
            required
            className={inputCls}
            placeholder="DAD-20261220-XXXX"
            value={bookingCode}
            onChange={e => setBookingCode(e.target.value)}
          />
        </label>
        <label className="text-sm font-medium md:col-span-5">
          {lang === 'vi' ? 'Email hoặc Số điện thoại' : 'Email or Phone / WhatsApp'}
          <input
            required
            className={inputCls}
            placeholder={lang === 'vi' ? 'ban@example.com hoặc +84...' : 'you@example.com or +84...'}
            value={contact}
            onChange={e => setContact(e.target.value)}
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white transition hover:bg-teal-dark disabled:opacity-60 md:col-span-2"
        >
          {loading ? '...' : lang === 'vi' ? 'Tra cứu' : 'Lookup'}
        </button>
      </form>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <p>{error}</p>
          <a
            href={wa(
              lang === 'vi'
                ? `Xin chào DAD Explore, tôi muốn kiểm tra booking ${bookingCode.trim() || ''}.`
                : `Hi DAD Explore, I would like to check my booking ${bookingCode.trim() || ''}.`,
              activeWa
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-600/35 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:border-emerald-600 hover:bg-emerald-600 hover:text-white"
          >
            <span>{lang === 'vi' ? 'Hỗ trợ nhanh qua WhatsApp' : 'Get fast help on WhatsApp'}</span>
            <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="M12 5l7 7-7 7" />
            </svg>
          </a>
        </div>
      )}

      {result && statusMeta && (
        <div className="mt-6 space-y-5">
          <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/60">
                  {lang === 'vi' ? 'Mã tham chiếu' : 'Booking Reference'}
                </p>
                <h2 className="mt-1 font-serif text-2xl font-bold text-ink">
                  {result.booking.bookingCode}
                </h2>
                <p className="mt-1 text-sm font-medium text-teal-dark">
                  {result.booking.tourName}
                </p>
              </div>
              <span className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${statusMeta.tone}`}>
                {lang === 'vi' ? statusMeta.vi : statusMeta.en}
              </span>
            </div>

            <dl className="mt-5 grid gap-3 border-t border-sand pt-4 text-sm sm:grid-cols-2 md:grid-cols-4 md:text-base">
              <div>
                <dt className="text-xs text-ink/60 md:text-sm">{lang === 'vi' ? 'Ngày đi' : 'Travel date'}</dt>
                <dd className="font-semibold text-ink">
                  {result.booking.travelDate || (lang === 'vi' ? 'Linh hoạt' : 'Flexible')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink/60 md:text-sm">{lang === 'vi' ? 'Số khách' : 'Guests'}</dt>
                <dd className="font-semibold text-ink">
                  {lang === 'vi'
                    ? `${result.booking.adults} lớn${result.booking.children ? `, ${result.booking.children} trẻ em` : ''}`
                    : `${result.booking.adults} adult(s)${result.booking.children ? `, ${result.booking.children} child(ren)` : ''}`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink/60 md:text-sm">{lang === 'vi' ? 'Xe' : 'Vehicle'}</dt>
                <dd className="font-semibold text-ink">{formatVehicleType(result.booking.vehicleType, lang)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink/60 md:text-sm">{lang === 'vi' ? 'Tổng báo giá' : 'Quoted / Est.'}</dt>
                <dd className="font-bold text-teal-dark">
                  {formatAmount(result.booking.quotedTotalUsd ?? result.booking.estimatedTotalUsd)}
                </dd>
              </div>
            </dl>
          </div>

          {result.quotations.length > 0 && (
            <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm">
              <h3 className="font-serif text-xl font-bold text-ink">
                {lang === 'vi' ? 'Báo giá chi tiết' : 'Quotations'}
              </h3>
              <div className="mt-4 space-y-4">
                {result.quotations.map(q => (
                  <div key={q.id} className="rounded-xl border border-sand bg-ivory/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">
                        {lang === 'vi' ? `Phiên bản #${q.version ?? 1}` : `Version #${q.version ?? 1}`}
                      </p>
                      <p className="text-base font-bold text-teal-dark">{formatAmount(q.totalUsd)}</p>
                    </div>
                    {q.items.length > 0 && (
                      <ul className="mt-2 divide-y divide-sand text-xs">
                        {q.items.map((item, idx) => (
                          <li key={`${q.id}-${idx}`} className="flex justify-between py-1.5">
                            <span>
                              {item.label} × {item.qty}
                            </span>
                            <span className="font-semibold">{formatAmount(item.qty * item.unitPriceUsd)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {q.validUntil && (
                      <p className="mt-2 text-xs text-ink/65">
                        {lang === 'vi' ? 'Hiệu lực đến:' : 'Valid until:'} {q.validUntil}
                      </p>
                    )}
                    {q.notes && <p className="mt-1 text-justify text-xs text-ink/80">{q.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.statusHistory.length > 0 && (
            <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm">
              <h3 className="font-serif text-xl font-bold text-ink">
                {lang === 'vi' ? 'Lịch sử trạng thái' : 'Status Timeline'}
              </h3>
              <div className="relative mt-4">
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 left-[5px] top-2 w-0.5 bg-ink/15"
                />
                <ol className="space-y-4 pl-6">
                  {result.statusHistory.map((h, idx) => {
                    const isLatest = idx === 0
                    return (
                      <li
                        key={`${h.createdAt}-${idx}`}
                        className={`relative text-sm transition-opacity md:text-base ${
                          isLatest ? 'opacity-100' : 'opacity-45 hover:opacity-80'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute -left-6 top-1.5 h-3 w-3 rounded-full ${
                            isLatest
                              ? 'bg-teal ring-4 ring-teal/15'
                              : 'bg-ink/30'
                          }`}
                        />
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span
                            className={
                              isLatest
                                ? 'font-bold text-teal-dark'
                                : 'font-semibold text-ink/80'
                            }
                          >
                            {lang === 'vi'
                              ? STATUS_LABELS[h.newStatus]?.vi ?? h.newStatus
                              : STATUS_LABELS[h.newStatus]?.en ?? h.newStatus}
                          </span>
                          <span className="text-xs tabular-nums text-ink/60 md:text-sm">
                            {h.createdAt}
                          </span>
                        </div>
                        {h.note && (
                          <p className="mt-1 text-xs leading-relaxed text-ink/80 md:text-sm">
                            {formatHistoryNote(h.note, lang)}
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-sand bg-sand/50 p-6">
            <h3 className="font-serif text-xl font-bold text-ink">
              {lang === 'vi' ? 'Phản hồi hoặc yêu cầu thay đổi' : 'Respond or Request Changes'}
            </h3>
            <textarea
              rows={2}
              className={inputCls}
              placeholder={
                lang === 'vi'
                  ? 'Ghi chú thêm (VD: muốn đổi giờ đón, giảm số khách...)'
                  : 'Optional message (e.g., change pickup time, update guest count...)'
              }
              value={actionMessage}
              onChange={e => setActionMessage(e.target.value)}
            />
            <div className="mt-4 flex flex-wrap gap-3">
              {result.booking.status === 'quotation_sent' && (
                <>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleAction('accept_quote')}
                    className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
                  >
                    {lang === 'vi' ? 'Đồng ý báo giá' : 'Accept Quotation'}
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleAction('reject_quote')}
                    className="rounded-full border border-red-300 bg-white px-5 py-2.5 text-sm font-semibold text-red-800 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    {lang === 'vi' ? 'Từ chối báo giá' : 'Decline Quotation'}
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleAction('request_change')}
                className="rounded-full border border-amber/50 bg-amber-soft px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:border-amber hover:bg-amber/35 disabled:opacity-60"
              >
                {lang === 'vi' ? 'Yêu cầu chỉnh sửa' : 'Request Change'}
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleAction('request_cancel')}
                className="rounded-full border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 transition hover:border-red-400 hover:bg-red-50 disabled:opacity-60"
              >
                {lang === 'vi' ? 'Yêu cầu hủy chuyến' : 'Request Cancellation'}
              </button>
            </div>
            {actionFeedback && (
              <p
                role="status"
                className={`mt-3 text-sm font-medium ${
                  actionFeedback.ok ? 'text-teal-dark' : 'text-red-800'
                }`}
              >
                {actionFeedback.text}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
