import { useMemo, useState } from 'react'
import { DateField } from '../DateField'
import { DropdownIcon } from '../DropdownIcon'
import { formatTrafficSourceLabel } from '../../lib/adminFormatters'
import { todayIsoLocal } from '../../lib/adminI18n'
import { useI18n } from '../../lib/i18n'
import { BOOKING_STATUSES, BookingRecord, DashboardMetrics } from '../../lib/types'

type RangePreset = '7d' | '30d' | '90d' | 'ytd' | 'all' | 'custom'

function shiftDays(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + delta)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

function bookingDateKey(b: BookingRecord): string {
  const raw = b.createdAt || b.travelDate || ''
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : ''
}

function bookingValueUsd(b: BookingRecord): number {
  return Number(b.quotedTotalUsd ?? b.estimatedTotalUsd ?? 0) || 0
}

export function DashboardTab({
  dashboard,
  bookings,
  onNavigateTab,
}: {
  dashboard: DashboardMetrics | null
  bookings: BookingRecord[]
  onNavigateTab?: (tab: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const today = todayIsoLocal()

  const [preset, setPreset] = useState<RangePreset>('30d')
  const [customFrom, setCustomFrom] = useState(shiftDays(today, -29))
  const [customTo, setCustomTo] = useState(today)
  const [metricView, setMetricView] = useState<'bookings' | 'revenue'>('bookings')

  const { fromDate, toDate, rangeLabel } = useMemo(() => {
    if (preset === '7d') {
      return { fromDate: shiftDays(today, -6), toDate: today, rangeLabel: vi ? '7 ngày qua' : 'Last 7 days' }
    }
    if (preset === '30d') {
      return { fromDate: shiftDays(today, -29), toDate: today, rangeLabel: vi ? '30 ngày qua' : 'Last 30 days' }
    }
    if (preset === '90d') {
      return { fromDate: shiftDays(today, -89), toDate: today, rangeLabel: vi ? '90 ngày qua' : 'Last 90 days' }
    }
    if (preset === 'ytd') {
      return { fromDate: `${today.slice(0, 4)}-01-01`, toDate: today, rangeLabel: vi ? 'Từ đầu năm nay' : 'Year to date' }
    }
    if (preset === 'custom') {
      return {
        fromDate: customFrom || '2000-01-01',
        toDate: customTo || today,
        rangeLabel: `${customFrom || '...'} → ${customTo || '...'}`,
      }
    }
    return { fromDate: '2000-01-01', toDate: '2099-12-31', rangeLabel: vi ? 'Toàn thời gian' : 'All time' }
  }, [preset, today, customFrom, customTo, vi])

  const filteredBookings = useMemo(() => {
    if (preset === 'all') return bookings
    return bookings.filter(b => {
      const dk = bookingDateKey(b)
      if (!dk) return false
      return dk >= fromDate && dk <= toDate
    })
  }, [bookings, preset, fromDate, toDate])

  const stats = useMemo(() => {
    const useServerAll = preset === 'all' && dashboard
    const total = useServerAll ? dashboard.totalBookings : filteredBookings.length
    const newInq = useServerAll
      ? dashboard.newInquiries
      : filteredBookings.filter(b => b.status === 'new_inquiry').length
    const confirmed = useServerAll
      ? dashboard.confirmedBookings
      : filteredBookings.filter(b => b.status === 'confirmed' || b.status === 'in_progress').length
    const completed = useServerAll
      ? dashboard.completedTours
      : filteredBookings.filter(b => b.status === 'completed').length
    const cancelled = filteredBookings.filter(b => b.status === 'cancelled').length
    const revenue = useServerAll
      ? dashboard.revenueUsd
      : filteredBookings
          .filter(b => b.status !== 'cancelled')
          .reduce((sum, b) => sum + bookingValueUsd(b), 0)
    const conversion = total > 0 ? Math.round(((confirmed + completed) / total) * 100) : (useServerAll ? (dashboard.conversionRate ?? 0) : 0)
    const cancelRate = total > 0 ? Math.round((cancelled / total) * 100) : 0
    const avgValue = total - cancelled > 0 ? Math.round(revenue / (total - cancelled)) : 0

    return { total, newInq, confirmed, completed, cancelled, revenue, conversion, cancelRate, avgValue }
  }, [preset, dashboard, filteredBookings])

  // Time series buckets
  const series = useMemo(() => {
    const map = new Map<string, { label: string; bookings: number; revenue: number }>()

    if (preset === '7d' || preset === '30d') {
      const days = preset === '7d' ? 7 : 30
      for (let i = days - 1; i >= 0; i--) {
        const key = shiftDays(today, -i)
        map.set(key, { label: key.slice(5), bookings: 0, revenue: 0 })
      }
      filteredBookings.forEach(b => {
        const dk = bookingDateKey(b)
        const bucket = map.get(dk)
        if (bucket) {
          bucket.bookings += 1
          if (b.status !== 'cancelled') bucket.revenue += bookingValueUsd(b)
        }
      })
    } else if (preset === '90d') {
      for (let w = 12; w >= 0; w--) {
        const start = shiftDays(today, -w * 7 - 6)
        const label = start.slice(5)
        map.set(String(12 - w), { label, bookings: 0, revenue: 0 })
      }
      filteredBookings.forEach(b => {
        const dk = bookingDateKey(b)
        if (!dk) return
        const diffDays = Math.floor(
          (new Date(today).getTime() - new Date(dk).getTime()) / (1000 * 60 * 60 * 24)
        )
        const wIdx = 12 - Math.min(12, Math.max(0, Math.floor(diffDays / 7)))
        const bucket = map.get(String(wIdx))
        if (bucket) {
          bucket.bookings += 1
          if (b.status !== 'cancelled') bucket.revenue += bookingValueUsd(b)
        }
      })
    } else {
      filteredBookings.forEach(b => {
        const dk = bookingDateKey(b)
        const month = dk ? dk.slice(0, 7) : vi ? 'Khác' : 'Other'
        const prev = map.get(month) || { label: month, bookings: 0, revenue: 0 }
        prev.bookings += 1
        if (b.status !== 'cancelled') prev.revenue += bookingValueUsd(b)
        map.set(month, prev)
      })
      const entries = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
      return entries.slice(-12).map(([, v]) => v)
    }

    return Array.from(map.values())
  }, [preset, today, filteredBookings, vi])

  const maxVal = Math.max(
    1,
    ...series.map(s => (metricView === 'bookings' ? s.bookings : s.revenue))
  )

  const statusBreakdown = useMemo(() => {
    const counts = new Map<string, number>()
    filteredBookings.forEach(b => {
      counts.set(b.status, (counts.get(b.status) || 0) + 1)
    })
    return BOOKING_STATUSES.map(st => ({
      ...st,
      count: counts.get(st.value) || 0,
    })).filter(x => x.count > 0)
  }, [filteredBookings])

  const serviceBreakdown = useMemo(() => {
    const labels: Record<string, { vi: string; en: string }> = {
      tour: { vi: 'Tour riêng', en: 'Private Tour' },
      private_car: { vi: 'Thuê xe riêng', en: 'Private Car' },
      airport_transfer: { vi: 'Đón sân bay', en: 'Airport Transfer' },
      custom: { vi: 'Thiết kế riêng', en: 'Custom Itinerary' },
    }
    const counts = new Map<string, number>()
    filteredBookings.forEach(b => {
      counts.set(b.serviceType, (counts.get(b.serviceType) || 0) + 1)
    })
    return Array.from(counts.entries())
      .map(([k, count]) => ({
        key: k,
        label: labels[k]?.[lang] || k,
        count,
      }))
      .sort((a, b) => b.count - a.count)
  }, [filteredBookings, lang])

  const presets: { id: RangePreset; label: string }[] = [
    { id: '7d', label: vi ? '7 ngày' : '7 days' },
    { id: '30d', label: vi ? '30 ngày' : '30 days' },
    { id: '90d', label: vi ? '90 ngày' : '90 days' },
    { id: 'ytd', label: vi ? 'Năm nay' : 'YTD' },
    { id: 'all', label: vi ? 'Tất cả' : 'All time' },
    { id: 'custom', label: vi ? 'Tùy chọn' : 'Custom' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Tổng quan' : 'Overview'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? `Số liệu đo lường trong thời gian: ${rangeLabel}`
              : `Measured metrics for period: ${rangeLabel}`}
          </p>
        </div>

        {/* Selectable Time Range Dropdown */}
        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="dashboard-range-select" className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {vi ? 'Thời gian:' : 'Period:'}
          </label>
          <div className="relative min-w-[11rem]">
            <select
              id="dashboard-range-select"
              value={preset}
              onChange={e => setPreset(e.target.value as RangePreset)}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-9 text-sm font-bold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {presets.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>
      </div>

      {preset === 'custom' && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-teal/30 bg-white p-4 shadow-sm">
          <label className="text-sm font-semibold text-ink">
            {vi ? 'Từ ngày' : 'From'}
            <DateField
              max={customTo || today}
              value={customFrom}
              onChange={setCustomFrom}
              className="mt-1 block min-h-[2.5rem] w-44 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none"
            />
          </label>
          <label className="text-sm font-semibold text-ink">
            {vi ? 'Đến ngày' : 'To'}
            <DateField
              min={customFrom || undefined}
              max={today}
              value={customTo}
              onChange={setCustomTo}
              className="mt-1 block min-h-[2.5rem] w-44 rounded-xl border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none"
            />
          </label>
        </div>
      )}

      {/* KPI Cards */}
      {dashboard ? (
        <>
          {dashboard.siteTraffic && (
            <div className="rounded-2xl border border-teal/25 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-nowrap items-center justify-between gap-2 pb-3">
                <h2 className="min-w-0 truncate font-serif text-base font-bold text-ink sm:text-lg">
                  {vi ? 'Đo lường truy cập website' : 'Website traffic snapshot'}
                </h2>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('analytics')}
                    className="shrink-0 whitespace-nowrap rounded-full border border-teal/40 bg-teal/5 px-3 py-1 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white sm:px-3.5"
                  >
                    <span className="sm:hidden">{vi ? 'Chi tiết →' : 'Details →'}</span>
                    <span className="hidden sm:inline">
                      {vi ? 'Xem chi tiết đo lường →' : 'View full analytics →'}
                    </span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  {
                    label: vi ? 'Tổng lượt truy cập' : 'Total visits',
                    val: dashboard.siteTraffic.totalVisits.toLocaleString('en-US'),
                    accent: 'text-teal-dark',
                  },
                  {
                    label: vi ? 'Truy cập hôm nay' : 'Visits today',
                    val: dashboard.siteTraffic.todayVisits.toLocaleString('en-US'),
                    accent: 'text-teal',
                  },
                  {
                    label: vi ? 'Đang trực tuyến' : 'Online now',
                    val: dashboard.siteTraffic.onlineNow.toLocaleString('en-US'),
                    accent: 'text-emerald-700',
                    dot: true,
                  },
                  {
                    label: vi ? 'Nhấp WhatsApp' : 'WhatsApp clicks',
                    val: dashboard.siteTraffic.whatsappClicks.toLocaleString('en-US'),
                    accent: 'text-amber',
                  },
                ].map(item => (
                  <div key={item.label} className="min-w-0 rounded-xl border border-sand bg-ivory/60 px-3.5 py-3">
                    <div className="flex items-center gap-1.5">
                      {item.dot && (
                        <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                      )}
                      <p className="text-[11px] font-medium text-ink/70 sm:text-xs">{item.label}</p>
                    </div>
                    <p className={`mt-1 break-words font-serif text-lg font-bold sm:text-2xl ${item.accent}`}>
                      {item.val}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { label: vi ? 'Tổng đơn đặt chỗ' : 'Total bookings', val: stats.total, accent: 'text-teal-dark' },
              { label: vi ? 'Yêu cầu mới' : 'New inquiries', val: stats.newInq, accent: 'text-amber' },
              { label: vi ? 'Đã xác nhận / cọc' : 'Confirmed', val: stats.confirmed, accent: 'text-teal' },
              { label: vi ? 'Đã hoàn tất' : 'Completed', val: stats.completed, accent: 'text-emerald-700' },
              { label: vi ? 'Doanh thu ước tính (USD)' : 'Revenue (USD)', val: `$${stats.revenue.toLocaleString()}`, accent: 'text-teal-dark' },
              { label: vi ? 'Tỷ lệ chuyển đổi' : 'Conversion rate', val: `${stats.conversion}%`, accent: 'text-teal' },
              { label: vi ? 'Tỷ lệ hủy đơn' : 'Cancellation rate', val: `${stats.cancelRate}%`, accent: 'text-red-700' },
              { label: vi ? 'Giá trị đơn trung bình' : 'Avg. booking value', val: `$${stats.avgValue.toLocaleString()}`, accent: 'text-ink' },
            ].map(card => (
              <div key={card.label} className="min-w-0 rounded-2xl border border-sand bg-white p-3.5 shadow-sm sm:p-5">
                <p className="text-xs font-medium leading-snug text-ink/70 sm:text-sm">{card.label}</p>
                <p className={`mt-1.5 break-words font-serif text-xl font-bold sm:text-3xl ${card.accent}`}>{card.val}</p>
              </div>
            ))}
          </div>

          {/* Interactive Time-Series Trend Chart */}
          <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3.5">
              <div>
                <h2 className="font-serif text-lg font-bold text-ink sm:text-xl">
                  {vi ? 'Biểu đồ xu hướng theo thời gian' : 'Trend over time'}
                </h2>
                <p className="text-sm text-ink/65">{rangeLabel}</p>
              </div>
              <div className="inline-flex rounded-xl border border-sand bg-ivory p-1">
                <button
                  type="button"
                  onClick={() => setMetricView('bookings')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                    metricView === 'bookings' ? 'bg-teal text-white shadow-sm' : 'text-ink/75 hover:text-ink'
                  }`}
                >
                  {vi ? 'Số đơn' : 'Bookings'}
                </button>
                <button
                  type="button"
                  onClick={() => setMetricView('revenue')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition sm:text-sm ${
                    metricView === 'revenue' ? 'bg-teal text-white shadow-sm' : 'text-ink/75 hover:text-ink'
                  }`}
                >
                  {vi ? 'Doanh thu (USD)' : 'Revenue (USD)'}
                </button>
              </div>
            </div>

            {series.length > 0 ? (
              <div className="mt-5 overflow-x-auto pb-2">
                <div className="flex h-52 min-w-[480px] items-end gap-2 px-1">
                  {series.map((pt, i) => {
                    const value = metricView === 'bookings' ? pt.bookings : pt.revenue
                    const pct = Math.max(value > 0 ? 6 : 2, Math.round((value / maxVal) * 100))
                    const showLabel = series.length <= 14 || i % Math.ceil(series.length / 10) === 0 || i === series.length - 1
                    return (
                      <div key={`${pt.label}-${i}`} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="text-[11px] font-bold text-teal-dark opacity-0 transition group-hover:opacity-100">
                          {metricView === 'bookings' ? value : `$${value.toLocaleString()}`}
                        </span>
                        <div className="relative flex h-40 w-full items-end justify-center">
                          <div
                            title={`${pt.label}: ${metricView === 'bookings' ? `${value} ${vi ? 'đơn' : 'bookings'}` : `$${value.toLocaleString()}`}`}
                            style={{ height: `${pct}%` }}
                            className={`w-full max-w-[2.4rem] rounded-t-lg transition-all ${
                              value > 0
                                ? metricView === 'bookings'
                                  ? 'bg-teal hover:bg-teal-dark'
                                  : 'bg-amber hover:brightness-95'
                                : 'bg-sand/70'
                            }`}
                          />
                        </div>
                        <span className="h-4 text-[11px] font-medium text-ink/65">
                          {showLabel ? pt.label : ''}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-ink/65">
                {vi
                  ? 'Chưa có đơn đặt chỗ nào phát sinh trong khoảng thời gian đã chọn.'
                  : 'No bookings recorded in the selected date range.'}
              </p>
            )}
          </div>

          {/* Breakdown Row */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Phân bổ theo trạng thái' : 'Status breakdown'}
              </h2>
              <div className="mt-4 space-y-3">
                {statusBreakdown.length > 0 ? (
                  statusBreakdown.map(st => {
                    const pct = filteredBookings.length > 0 ? Math.round((st.count / filteredBookings.length) * 100) : 0
                    return (
                      <div key={st.value}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-ink">{vi ? st.labelVi : st.labelEn}</span>
                          <span className="font-bold text-teal-dark">{st.count} ({pct}%)</span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-sand/70">
                          <div className="h-full rounded-full bg-teal" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <p className="text-sm text-ink/65">{vi ? 'Chưa có dữ liệu.' : 'No data yet.'}</p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Phân bổ theo loại dịch vụ' : 'Service type breakdown'}
              </h2>
              <div className="mt-4 space-y-3">
                {serviceBreakdown.length > 0 ? (
                  serviceBreakdown.map(sv => {
                    const pct = filteredBookings.length > 0 ? Math.round((sv.count / filteredBookings.length) * 100) : 0
                    return (
                      <div key={sv.key}>
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-ink">{sv.label}</span>
                          <span className="font-bold text-teal-dark">{sv.count} ({pct}%)</span>
                        </div>
                        <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-sand/70">
                          <div className="h-full rounded-full bg-amber" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <p className="text-sm text-ink/65">{vi ? 'Chưa có dữ liệu.' : 'No data yet.'}</p>
                )}
              </div>
            </div>
          </div>

          {(dashboard.alerts?.length ?? 0) > 0 && (
            <div className="rounded-2xl border border-amber bg-amber/12 p-5 shadow-sm">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Cảnh báo cần xử lý ngay' : 'Action required'}
              </h2>
              <ul className="mt-2.5 space-y-2 text-sm text-ink/90">
                {dashboard.alerts!.map(al => (
                  <li key={al.bookingCode}>
                    <strong className="text-teal-dark">{al.bookingCode}</strong> - {al.tourName} - {al.status} -{' '}
                    {vi ? 'Ngày đi' : 'Date'}: {al.travelDate || (vi ? 'Linh hoạt' : 'Flexible')}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Tour phổ biến' : 'Popular tours'}
              </h2>
              <ul className="mt-3 divide-y divide-sand text-sm">
                {dashboard.popularTours.map(pt => (
                  <li key={pt.tourName} className="flex items-center justify-between py-2.5">
                    <span className="font-medium text-ink">{pt.tourName}</span>
                    <span className="rounded-full bg-teal/15 px-3 py-0.5 text-xs font-bold text-teal-dark">{pt.count}</span>
                  </li>
                ))}
                {dashboard.popularTours.length === 0 && (
                  <li className="py-4 text-ink/65">{vi ? 'Chưa có dữ liệu.' : 'No data yet.'}</li>
                )}
              </ul>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Kênh khách hàng & Truy cập nhanh' : 'Lead sources & Quick actions'}
              </h2>
              {(dashboard.sourceBreakdown?.length ?? 0) > 0 && (
                <div className="mt-3 space-y-2 border-b border-sand pb-3.5">
                  {dashboard.sourceBreakdown!.slice(0, 5).map(src => (
                    <div key={src.source} className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-ink/85">
                        {formatTrafficSourceLabel(src.source, lang)}
                      </span>
                      <span className="shrink-0 rounded-full bg-amber/25 px-2.5 py-0.5 text-xs font-bold text-ink">{src.count}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                {[
                  { id: 'bookings', viLabel: 'Quản lý đặt chỗ', enLabel: 'Bookings' },
                  { id: 'tours', viLabel: 'Quản lý Tour', enLabel: 'Tours' },
                  { id: 'vehicles', viLabel: 'Quản lý loại xe', enLabel: 'Vehicles' },
                  { id: 'reviews', viLabel: 'Đánh giá khách', enLabel: 'Reviews' },
                  { id: 'media', viLabel: 'Thư viện ảnh', enLabel: 'Media library' },
                  { id: 'settings', viLabel: 'Logo & Cài đặt', enLabel: 'Logo & Settings' },
                ].map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigateTab?.(item.id)}
                    className="rounded-xl border border-sand bg-ivory px-3 py-2.5 text-left text-xs font-bold text-teal-dark transition hover:border-teal hover:bg-teal hover:text-white"
                  >
                    {vi ? item.viLabel : item.enLabel}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-ink/60">
                {vi
                  ? `Đang theo dõi ${dashboard.customerCount ?? 0} khách hàng CRM và ${dashboard.subscriberCount ?? 0} email bản tin.`
                  : `Tracking ${dashboard.customerCount ?? 0} CRM customers and ${dashboard.subscriberCount ?? 0} newsletter subscribers.`}
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-sand bg-white p-8 text-center text-sm text-ink/70">
          {vi ? 'Đang tải dữ liệu tổng quan từ máy chủ...' : 'Loading dashboard data...'}
        </div>
      )}
    </div>
  )
}
