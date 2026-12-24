import { useMemo, useState } from 'react'
import { DropdownIcon } from '../DropdownIcon'
import type { Tour } from '../../data/tours'
import {
  formatAnalyticsPageLabel,
  formatCountryLabel,
  formatTrafficSourceLabel,
} from '../../lib/adminFormatters'
import { useI18n } from '../../lib/i18n'
import type { SiteAnalyticsData } from '../../lib/types'

export type AnalyticsRange = '7d' | '30d' | '90d' | 'all'

interface AnalyticsTabProps {
  analytics: SiteAnalyticsData | null
  loading: boolean
  range: AnalyticsRange
  tours?: Tour[]
  onRangeChange: (next: AnalyticsRange) => void
  onReload: () => void
  onOpenSettings: () => void
}

function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

export function AnalyticsTab({
  analytics,
  loading,
  range,
  tours = [],
  onRangeChange,
  onReload,
  onOpenSettings,
}: AnalyticsTabProps) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [chartMetric, setChartMetric] = useState<'visits' | 'uniqueVisitors' | 'actions'>('visits')

  const rangeOptions: { id: AnalyticsRange; label: string }[] = [
    { id: '7d', label: vi ? '7 ngày' : '7 days' },
    { id: '30d', label: vi ? '30 ngày' : '30 days' },
    { id: '90d', label: vi ? '90 ngày' : '90 days' },
    { id: 'all', label: vi ? 'Toàn thời gian' : 'All time' },
  ]

  const dailySeries = analytics?.dailySeries ?? []
  const maxChartValue = useMemo(() => {
    return Math.max(
      1,
      ...dailySeries.map(pt =>
        chartMetric === 'visits'
          ? pt.visits
          : chartMetric === 'uniqueVisitors'
            ? pt.uniqueVisitors
            : pt.leads + pt.whatsappClicks
      )
    )
  }, [dailySeries, chartMetric])

  const summary = analytics?.summary
  const deviceTotal =
    (analytics?.devices.mobile ?? 0) + (analytics?.devices.desktop ?? 0) + (analytics?.devices.tablet ?? 0)
  const langTotal = (analytics?.languages.vi ?? 0) + (analytics?.languages.en ?? 0)
  const tracking = analytics?.trackingConfig

  const todayDelta = useMemo(() => {
    if (!summary) return null
    const diff = summary.todayVisits - summary.yesterdayVisits
    if (diff === 0) return vi ? 'Bằng hôm qua' : 'Same as yesterday'
    return diff > 0
      ? vi
        ? `+${formatNumber(diff)} so với hôm qua`
        : `+${formatNumber(diff)} vs yesterday`
      : vi
        ? `${formatNumber(diff)} so với hôm qua`
        : `${formatNumber(diff)} vs yesterday`
  }, [summary, vi])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Đo lường & Truy cập website' : 'Website Analytics & Traffic'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Theo dõi lượt truy cập, khách duy nhất, nguồn đến, thiết bị, tour được quan tâm và chuyển đổi.'
              : 'Monitor page views, unique visitors, acquisition sources, devices, top tours, and conversions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[10.5rem]">
            <select
              aria-label={vi ? 'Khoảng thời gian đo lường' : 'Analytics range'}
              value={range}
              onChange={e => onRangeChange(e.target.value as AnalyticsRange)}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-9 text-sm font-bold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {rangeOptions.map(opt => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
          <button
            type="button"
            onClick={onReload}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-full border border-teal/40 bg-white px-4 py-2 text-sm font-semibold text-teal-dark transition hover:border-teal hover:bg-teal/5 disabled:opacity-50"
          >
            {loading ? (vi ? 'Đang tải...' : 'Loading...') : vi ? 'Làm mới' : 'Refresh'}
          </button>
        </div>
      </div>

      {!analytics ? (
        <div className="rounded-2xl border border-sand bg-white p-8 text-center shadow-sm">
          <p className="font-serif text-lg font-bold text-ink">
            {loading
              ? vi
                ? 'Đang tải số liệu đo lường...'
                : 'Loading analytics data...'
              : vi
                ? 'Chưa có dữ liệu đo lường.'
                : 'No analytics data available yet.'}
          </p>
          <p className="mt-1.5 text-sm text-ink/70">
            {vi
              ? 'Số liệu sẽ tự động ghi nhận khi website kết nối Cloudflare D1 và có khách truy cập.'
              : 'Traffic metrics will populate automatically once connected to Cloudflare D1 and receiving visits.'}
          </p>
        </div>
      ) : (
        <>
          {/* KPI Cards (2 cols on mobile, 4 cols on desktop) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              {
                label: vi ? 'Lượt xem trang' : 'Page views',
                value: formatNumber(summary?.totalVisits ?? 0),
                accent: 'text-teal-dark',
              },
              {
                label: vi ? 'Khách duy nhất' : 'Unique visitors',
                value: formatNumber(summary?.uniqueVisitors ?? 0),
                accent: 'text-teal',
              },
              {
                label: vi ? 'Hôm nay' : 'Today',
                value: formatNumber(summary?.todayVisits ?? 0),
                sub: todayDelta,
                accent: 'text-ink',
              },
              {
                label: vi ? 'Đang trực tuyến' : 'Online now',
                value: formatNumber(summary?.onlineNow ?? 0),
                dot: true,
                accent: 'text-emerald-700',
              },
              {
                label: vi ? 'Lượt xem tour' : 'Tour views',
                value: formatNumber(summary?.tourViews ?? 0),
                accent: 'text-teal-dark',
              },
              {
                label: vi ? 'Nhấp WhatsApp' : 'WhatsApp clicks',
                value: formatNumber(summary?.whatsappClicks ?? 0),
                accent: 'text-amber',
              },
              {
                label: vi ? 'Yêu cầu đặt chỗ (Lead)' : 'Booking leads',
                value: formatNumber(summary?.bookingLeads ?? 0),
                accent: 'text-emerald-700',
              },
              {
                label: vi ? 'Tỷ lệ chuyển đổi' : 'Conversion rate',
                value: `${summary?.conversionRate ?? 0}%`,
                accent: 'text-teal',
              },
            ].map(card => (
              <div key={card.label} className="min-w-0 rounded-2xl border border-sand bg-white p-3.5 shadow-sm sm:p-5">
                <div className="flex items-center gap-1.5">
                  {card.dot && (
                    <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                  )}
                  <p className="text-xs font-medium leading-snug text-ink/70 sm:text-sm">{card.label}</p>
                </div>
                <p className={`mt-1.5 break-words font-serif text-xl font-bold sm:text-3xl ${card.accent}`}>
                  {card.value}
                </p>
                {card.sub && <p className="mt-1 text-[11px] font-medium text-ink/60">{card.sub}</p>}
              </div>
            ))}
          </div>

          {/* Daily Traffic Chart */}
          <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3.5">
              <div>
                <h2 className="font-serif text-lg font-bold text-ink sm:text-xl">
                  {vi ? 'Biểu đồ truy cập theo ngày' : 'Daily traffic trend'}
                </h2>
                <p className="text-xs text-ink/65 sm:text-sm">
                  {vi
                    ? `Ghi nhận ${formatNumber(summary?.newsletterSignups ?? 0)} đăng ký bản tin trong kỳ`
                    : `${formatNumber(summary?.newsletterSignups ?? 0)} newsletter signups in period`}
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-sand bg-ivory p-1">
                {(
                  [
                    ['visits', vi ? 'Lượt xem' : 'Views'],
                    ['uniqueVisitors', vi ? 'Khách duy nhất' : 'Unique'],
                    ['actions', vi ? 'Lead & WA' : 'Leads & WA'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setChartMetric(key)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-3 sm:text-sm ${
                      chartMetric === key ? 'bg-teal text-white shadow-sm' : 'text-ink/75 hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {dailySeries.length > 0 ? (
              <div className="mt-5 overflow-x-auto pb-2">
                <div className="flex h-52 min-w-[460px] items-end gap-2 px-1">
                  {dailySeries.map((pt, i) => {
                    const value =
                      chartMetric === 'visits'
                        ? pt.visits
                        : chartMetric === 'uniqueVisitors'
                          ? pt.uniqueVisitors
                          : pt.leads + pt.whatsappClicks
                    const pct = Math.max(value > 0 ? 6 : 2, Math.round((value / maxChartValue) * 100))
                    const showLabel =
                      dailySeries.length <= 14 ||
                      i % Math.ceil(dailySeries.length / 10) === 0 ||
                      i === dailySeries.length - 1
                    const barColor =
                      value === 0
                        ? 'bg-sand/70'
                        : chartMetric === 'visits'
                          ? 'bg-teal hover:bg-teal-dark'
                          : chartMetric === 'uniqueVisitors'
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-amber hover:brightness-95'
                    return (
                      <div key={pt.date} className="group flex flex-1 flex-col items-center justify-end gap-1.5">
                        <span className="text-[11px] font-bold text-teal-dark opacity-0 transition group-hover:opacity-100">
                          {formatNumber(value)}
                        </span>
                        <div className="relative flex h-40 w-full items-end justify-center">
                          <div
                            title={`${pt.date}: ${formatNumber(value)}`}
                            style={{ height: `${pct}%` }}
                            className={`w-full max-w-[2.4rem] rounded-t-lg transition-all ${barColor}`}
                          />
                        </div>
                        <span className="h-4 text-[11px] font-medium text-ink/65">
                          {showLabel ? pt.date.slice(5) : ''}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-ink/65">
                {vi ? 'Chưa có dữ liệu truy cập trong khoảng thời gian này.' : 'No visits recorded in this period.'}
              </p>
            )}
          </div>

          {/* Top Pages & Sources */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
              <div className="border-b border-sand bg-ivory/80 px-4 py-3.5 sm:px-5">
                <h2 className="font-serif text-lg font-bold text-ink">
                  {vi ? 'Trang được xem nhiều nhất' : 'Top pages'}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-sand bg-ivory/50 text-ink/75">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-2.5 font-semibold sm:px-5">
                        {vi ? 'Trang' : 'Page'}
                      </th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold sm:px-4">
                        {vi ? 'Lượt xem' : 'Views'}
                      </th>
                      <th className="whitespace-nowrap px-4 py-2.5 text-right font-semibold sm:px-5">
                        {vi ? 'Duy nhất' : 'Unique'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand">
                    {analytics.topPages.map(p => {
                      const label = formatAnalyticsPageLabel(p.path, lang, tours)
                      return (
                        <tr key={p.path} className="hover:bg-ivory/40">
                          <td className="max-w-[180px] truncate px-4 py-2.5 font-medium text-ink sm:max-w-[240px] sm:px-5" title={`${label} (${p.path})`}>
                            {label}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-bold text-teal-dark sm:px-4">
                            {formatNumber(p.views)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right text-ink/75 sm:px-5">
                            {formatNumber(p.uniqueVisitors)}
                          </td>
                        </tr>
                      )
                    })}
                    {analytics.topPages.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-5 py-6 text-center text-ink/60">
                          {vi ? 'Chưa có dữ liệu.' : 'No data yet.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
              <div className="border-b border-sand bg-ivory/80 px-4 py-3.5 sm:px-5">
                <h2 className="font-serif text-lg font-bold text-ink">
                  {vi ? 'Nguồn truy cập' : 'Traffic sources'}
                </h2>
              </div>
              <div className="space-y-3 p-4 sm:p-5">
                {analytics.sources.length > 0 ? (
                  analytics.sources.map(src => {
                    const pct =
                      (summary?.totalVisits ?? 0) > 0
                        ? Math.round((src.visits / (summary?.totalVisits || 1)) * 100)
                        : 0
                    return (
                      <div key={src.source} className="min-w-0">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate font-semibold text-ink">
                            {formatTrafficSourceLabel(src.source, lang)}
                          </span>
                          <span className="shrink-0 whitespace-nowrap font-bold text-teal-dark">
                            {formatNumber(src.visits)} ({pct}%)
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-sand/70">
                          <div className="h-full rounded-full bg-amber" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <p className="py-4 text-center text-sm text-ink/60">{vi ? 'Chưa có dữ liệu.' : 'No data yet.'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Devices, Languages, Countries, Top Tours */}
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Thiết bị & Ngôn ngữ' : 'Devices & Languages'}
              </h2>
              <div className="mt-4 space-y-2.5">
                {(
                  [
                    [vi ? 'Di động (Mobile)' : 'Mobile', analytics.devices.mobile, 'bg-teal'],
                    [vi ? 'Máy tính (Desktop)' : 'Desktop', analytics.devices.desktop, 'bg-teal-dark'],
                    [vi ? 'Máy tính bảng (Tablet)' : 'Tablet', analytics.devices.tablet, 'bg-amber'],
                  ] as const
                ).map(([label, val, color]) => {
                  const pct = deviceTotal > 0 ? Math.round((val / deviceTotal) * 100) : 0
                  return (
                    <div key={label} className="min-w-0">
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <span className="truncate font-medium text-ink">{label}</span>
                        <span className="shrink-0 font-bold text-ink/85">{pct}%</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-sand/70">
                        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2 border-t border-sand pt-4">
                <div className="min-w-0 rounded-xl bg-ivory px-2 py-3 text-center">
                  <p className="truncate text-xs font-medium text-ink/65">{vi ? 'Tiếng Việt' : 'Vietnamese'}</p>
                  <p className="mt-0.5 font-serif text-lg font-bold text-teal-dark">
                    {langTotal > 0 ? Math.round((analytics.languages.vi / langTotal) * 100) : 0}%
                  </p>
                </div>
                <div className="min-w-0 rounded-xl bg-ivory px-2 py-3 text-center">
                  <p className="truncate text-xs font-medium text-ink/65">{vi ? 'Tiếng Anh' : 'English'}</p>
                  <p className="mt-0.5 font-serif text-lg font-bold text-teal-dark">
                    {langTotal > 0 ? Math.round((analytics.languages.en / langTotal) * 100) : 0}%
                  </p>
                </div>
              </div>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Quốc gia truy cập' : 'Top countries'}
              </h2>
              <ul className="mt-3 divide-y divide-sand text-sm">
                {analytics.countries.map(c => (
                  <li key={c.country} className="flex min-w-0 items-center justify-between gap-2 py-2">
                    <span className="truncate font-semibold text-ink">
                      {formatCountryLabel(c.country, lang)}
                    </span>
                    <span className="shrink-0 rounded-full bg-teal/15 px-2.5 py-0.5 text-xs font-bold text-teal-dark">
                      {formatNumber(c.visits)}
                    </span>
                  </li>
                ))}
                {analytics.countries.length === 0 && (
                  <li className="py-5 text-center text-ink/60">{vi ? 'Chưa có dữ liệu.' : 'No data yet.'}</li>
                )}
              </ul>
            </div>

            <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white p-4 shadow-sm sm:p-5">
              <h2 className="font-serif text-lg font-bold text-ink">
                {vi ? 'Tour được xem nhiều' : 'Most viewed tours'}
              </h2>
              <ul className="mt-3 divide-y divide-sand text-sm">
                {analytics.topTours.map(t => (
                  <li key={t.label} className="flex min-w-0 items-center justify-between gap-2 py-2">
                    <span className="truncate font-medium text-ink" title={t.label}>
                      {t.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-amber/25 px-2.5 py-0.5 text-xs font-bold text-ink">
                      {formatNumber(t.views)}
                    </span>
                  </li>
                ))}
                {analytics.topTours.length === 0 && (
                  <li className="py-5 text-center text-ink/60">{vi ? 'Chưa có dữ liệu.' : 'No data yet.'}</li>
                )}
              </ul>
            </div>
          </div>

          {/* Measurement Integrations Status */}
          <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-bold text-ink">
                  {vi ? 'Công cụ đo lường & Hiển thị trang chủ' : 'Measurement tools & Homepage counter'}
                </h2>
                <p className="mt-0.5 text-xs text-ink/65">
                  {vi
                    ? 'Đếm lượt truy cập nội bộ hoạt động tự động; GA4, Meta Pixel và GTM chỉ kích hoạt khi khách đồng ý.'
                    : 'First-party visit counting runs automatically; GA4, Meta Pixel, and GTM load only after visitor consent.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-full border border-teal px-4 py-2 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white"
              >
                {vi ? 'Cấu hình mã đo lường' : 'Configure tracking'}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
              {[
                { label: 'Google Analytics 4', ok: Boolean(tracking?.ga4Configured) },
                { label: 'Meta Pixel', ok: Boolean(tracking?.metaPixelConfigured) },
                { label: 'Google Tag Manager', ok: Boolean(tracking?.gtmConfigured) },
                { label: 'Search Console', ok: Boolean(tracking?.gscConfigured) },
                { label: vi ? 'Bộ đếm trang chủ' : 'Homepage counter', ok: tracking?.publicStatsEnabled !== false },
              ].map(item => (
                <div key={item.label} className="rounded-xl border border-sand bg-ivory/70 p-3">
                  <p className="text-xs font-bold text-ink">{item.label}</p>
                  <p
                    className={`mt-1 text-xs font-semibold ${
                      item.ok ? 'text-emerald-700' : 'text-ink/55'
                    }`}
                  >
                    {item.ok ? (vi ? 'Đang bật' : 'Connected') : vi ? 'Chưa cấu hình' : 'Not set'}
                  </p>
                </div>
              ))}
            </div>
            {(tracking?.visitCountOffset ?? 0) > 0 && (
              <p className="mt-3 text-xs text-ink/65">
                {vi
                  ? `Đang cộng dồn ${formatNumber(tracking!.visitCountOffset)} lượt truy cập lịch sử vào tổng bộ đếm trang chủ.`
                  : `Adding ${formatNumber(tracking!.visitCountOffset)} historical visits to the public homepage counter.`}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
