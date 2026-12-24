import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { AutoTextarea } from './AutoTextarea'
import { DateField } from '../DateField'
import { DropdownIcon, SelectField } from '../DropdownIcon'
import type { DestinationRegion } from '../../data/destinations'
import { formatApiError, formatStaffNameLabel, formatTrafficSourceLabel } from '../../lib/adminFormatters'
import { getPhoneValidationMessage, hasImmediatePhoneError, isValidPhone } from '../../lib/phone'
import { paymentTypeLabel, todayIsoLocal } from '../../lib/adminI18n'
import {
  addCustomerInteraction,
  createAdminExpense,
  createAdminPayment,
  deleteAdminBlog,
  deleteAdminDestination,
  deleteAdminDispatch,
  deleteAdminDriver,
  deleteAdminExpense,
  deleteAdminFleetUnit,
  deleteAdminGuide,
  deleteAdminMedia,
  deleteAdminPayment,
  deleteAdminPressMedia,
  fetchCustomerDetail,
  mergeCustomers,
  saveAdminBlog,
  saveAdminDestination,
  saveAdminDispatch,
  saveAdminDriver,
  saveAdminFleetUnit,
  saveAdminGuide,
  saveAdminPressMedia,
  updateAdminMediaMeta,
  uploadAdminMedia,
} from '../../lib/api'
import { useI18n } from '../../lib/i18n'
import type {
  BlogPost,
  BookingRecord,
  CustomerInteraction,
  CustomerRecord,
  DispatchAssignmentRecord,
  DriverRecord,
  ExpenseRecord,
  FinanceSummary,
  FleetUnitRecord,
  GuideRecord,
  MediaAssetItem,
  PaymentRecord,
  PressMediaItem,
  ReportsData,
} from '../../lib/types'
import { ConfirmModal } from './ConfirmModal'
import { MediaPickerModal } from './MediaPickerModal'
import { Pagination, usePagination } from './Pagination'

const fieldCls =
  'mt-1.5 block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory px-3.5 py-2 text-sm text-ink focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/15'

const btnPrimary =
  'inline-flex items-center justify-center rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-50'

const btnAmber =
  'inline-flex items-center justify-center rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:brightness-95 disabled:opacity-50'

const btnSecondary =
  'inline-flex items-center justify-center rounded-full border border-teal/40 bg-white px-4 py-2 text-sm font-semibold text-teal-dark transition hover:border-teal hover:bg-teal/5'

const BUILTIN_GALLERY: { url: string; labelVi: string; labelEn: string }[] = [
  { url: '/images/hero-danang.webp', labelVi: 'Đà Nẵng (Cầu Rồng)', labelEn: 'Da Nang Hero' },
  { url: '/images/danang-city.webp', labelVi: 'Nội thành Đà Nẵng', labelEn: 'Da Nang City' },
  { url: '/images/bana-hills.webp', labelVi: 'Cầu Vàng Bà Nà Hills', labelEn: 'Ba Na Hills' },
  { url: '/images/french-village.webp', labelVi: 'Làng Pháp Bà Nà', labelEn: 'French Village' },
  { url: '/images/hoian-town.webp', labelVi: 'Phố cổ Hội An', labelEn: 'Hoi An Ancient Town' },
  { url: '/images/cam-thanh.webp', labelVi: 'Rừng dừa Cẩm Thanh', labelEn: 'Cam Thanh Coconut' },
  { url: '/images/hue-haivan.webp', labelVi: 'Đèo Hải Vân - Huế', labelEn: 'Hai Van Pass - Hue' },
  { url: '/images/central-hue.webp', labelVi: 'Đại Nội Huế', labelEn: 'Hue Imperial City' },
  { url: '/images/marble-mountains.webp', labelVi: 'Ngũ Hành Sơn', labelEn: 'Marble Mountains' },
  { url: '/images/incense-village.webp', labelVi: 'Làng hương', labelEn: 'Incense Village' },
  { url: '/images/fleet-cars.webp', labelVi: 'Đội xe riêng', labelEn: 'Private Cars Fleet' },
  { url: '/images/custom-sunrise.webp', labelVi: 'Bình minh miền Trung', labelEn: 'Central Sunrise' },
]

/* ------------------- REPORTS TAB ------------------- */
export function ReportsTab({
  reports,
  loading = false,
  error = null,
  onReload,
}: {
  reports: ReportsData | null
  loading?: boolean
  error?: string | null
  onReload?: () => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [selectedMonths, setSelectedMonths] = useState<string[]>([])
  const [monthPickerOpen, setMonthPickerOpen] = useState(false)
  const monthPickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(e.target as Node)) {
        setMonthPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const availableMonths = useMemo(
    () => (reports?.monthlySeries ?? []).map(row => row.month),
    [reports?.monthlySeries]
  )

  const filteredMonthlySeries = useMemo(() => {
    const rows = reports?.monthlySeries ?? []
    if (selectedMonths.length === 0) return rows
    const picked = new Set(selectedMonths)
    return rows.filter(row => picked.has(row.month))
  }, [reports?.monthlySeries, selectedMonths])

  const filteredTotals = useMemo(
    () =>
      filteredMonthlySeries.reduce(
        (acc, row) => ({
          bookings: acc.bookings + row.bookings,
          revenue: acc.revenue + row.revenue,
        }),
        { bookings: 0, revenue: 0 }
      ),
    [filteredMonthlySeries]
  )

  const toggleMonth = (month: string) => {
    setSelectedMonths(prev =>
      prev.includes(month) ? prev.filter(m => m !== month) : [...prev, month]
    )
  }

  if (!reports) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Báo cáo kinh doanh' : 'Business Reports'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Thống kê doanh thu, tỷ lệ chuyển đổi, nguồn khách hàng và hiệu suất nhân sự.'
              : 'Revenue, conversion rate, customer channels, and staff performance overview.'}
          </p>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl border border-sand bg-white px-6 py-12 text-center shadow-sm">
          {loading ? (
            <p className="text-sm font-medium text-ink/75">
              {vi ? 'Đang tải dữ liệu báo cáo...' : 'Loading report data...'}
            </p>
          ) : error ? (
            <>
              <p className="font-serif text-xl font-bold text-ink">
                {vi ? 'Không thể tải báo cáo.' : 'Unable to load reports.'}
              </p>
              <p className="mt-1.5 max-w-2xl text-sm text-red-700">{error}</p>
              {onReload && (
                <button type="button" onClick={onReload} className={`${btnSecondary} mt-4`}>
                  {vi ? 'Thử lại' : 'Try again'}
                </button>
              )}
            </>
          ) : (
            <>
              <p className="font-serif text-xl font-bold text-ink">
                {vi ? 'Chưa có báo cáo.' : 'No reports yet.'}
              </p>
              <p className="mt-1.5 max-w-2xl text-sm text-ink/70 lg:max-w-none lg:whitespace-nowrap">
                {vi
                  ? 'Khi có dữ liệu đơn đặt chỗ và giao dịch, hệ thống sẽ tự động tổng hợp báo cáo tại đây.'
                  : 'Reports will appear here automatically once bookings and transactions are recorded.'}
              </p>
              {onReload && (
                <button type="button" onClick={onReload} className={`${btnSecondary} mt-4`}>
                  {vi ? 'Tải lại báo cáo' : 'Refresh'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Báo cáo kinh doanh' : 'Business Reports'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Thống kê doanh thu, tỷ lệ chuyển đổi, nguồn khách hàng và hiệu suất nhân sự. Doanh thu tính theo các đơn Đã xác nhận, Đang diễn ra hoặc Hoàn thành.'
              : 'Revenue, conversion rate, customer channels, and staff performance overview. Revenue counts Confirmed, In progress, and Completed bookings.'}
          </p>
        </div>
        {onReload && (
          <button type="button" onClick={onReload} disabled={loading} className={btnSecondary}>
            {loading ? (vi ? 'Đang tải...' : 'Refreshing...') : vi ? 'Tải lại báo cáo' : 'Refresh'}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: vi ? 'Tổng doanh thu (USD)' : 'Total revenue (USD)', value: `$${reports.revenueUsd.toLocaleString()}` },
          { label: vi ? 'Tổng chi phí (USD)' : 'Total expenses (USD)', value: `$${reports.expensesUsd.toLocaleString()}` },
          { label: vi ? 'Lợi nhuận ròng (USD)' : 'Net profit (USD)', value: `$${reports.profitUsd.toLocaleString()}` },
          { label: vi ? 'Tỷ lệ chuyển đổi' : 'Conversion rate', value: `${reports.conversionRate}%` },
          { label: vi ? 'Tỷ lệ hủy' : 'Cancellation rate', value: `${reports.cancelRate}%` },
          { label: vi ? 'Khách quay lại' : 'Returning customers', value: `${reports.returnCustomerRate}%` },
          { label: vi ? 'Giá trị đơn trung bình' : 'Avg. booking value', value: `$${reports.avgBookingValueUsd}` },
          { label: vi ? 'Tổng đơn đặt chỗ' : 'Total bookings', value: String(reports.totalBookings) },
        ].map(card => (
          <div key={card.label} className="min-w-0 rounded-2xl border border-sand bg-white p-3.5 shadow-sm sm:p-5">
            <p className="text-xs font-medium leading-snug text-ink/70 sm:text-sm">{card.label}</p>
            <p className="mt-1.5 break-words font-serif text-xl font-bold text-teal-dark sm:text-3xl">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
          <div className="border-b border-sand bg-ivory/80 px-5 py-3.5">
            <h3 className="font-serif text-lg font-bold text-ink">
              {vi ? 'Nguồn khách hàng' : 'Acquisition channels'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sand bg-ivory/50 text-ink/75">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3 font-semibold">{vi ? 'Nguồn' : 'Source'}</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">{vi ? 'Số đơn' : 'Bookings'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {reports.sourceBreakdown.map(row => (
                  <tr key={row.source} className="hover:bg-ivory/40">
                    <td className="px-5 py-3 font-medium text-ink">
                      {formatTrafficSourceLabel(row.source, lang)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-teal-dark">{row.count}</td>
                  </tr>
                ))}
                {reports.sourceBreakdown.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-5 py-6 text-center text-ink/65">
                      {vi ? 'Chưa có dữ liệu.' : 'No data yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0 overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
          <div className="border-b border-sand bg-ivory/80 px-5 py-3.5">
            <h3 className="font-serif text-lg font-bold text-ink">
              {vi ? 'Hiệu suất nhân viên' : 'Staff performance'}
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sand bg-ivory/50 text-ink/75">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">{vi ? 'Nhân viên' : 'Staff'}</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">{vi ? 'Đơn' : 'Total'}</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">{vi ? 'Chốt' : 'Confirmed'}</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">{vi ? 'Doanh thu' : 'Revenue'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {reports.staffPerformance.map(row => (
                  <tr key={row.staff} className="hover:bg-ivory/40">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                      {formatStaffNameLabel(row.staff, lang)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">{row.bookings}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">{row.confirmed}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-teal-dark">${row.revenue.toLocaleString()}</td>
                  </tr>
                ))}
                {reports.staffPerformance.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-6 text-center text-ink/65">
                      {vi ? 'Chưa có dữ liệu.' : 'No data yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="overflow-visible rounded-2xl border border-sand bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-2xl border-b border-sand bg-ivory/80 px-4 py-3.5 sm:px-5">
          <h3 className="font-serif text-lg font-bold text-ink">
            {vi ? 'Chuỗi doanh thu theo tháng' : 'Monthly series'}
          </h3>

          {availableMonths.length > 0 && (
            <div ref={monthPickerRef} className="relative">
              <button
                type="button"
                aria-expanded={monthPickerOpen}
                onClick={() => setMonthPickerOpen(o => !o)}
                className="inline-flex min-w-[10.5rem] items-center justify-between gap-2 rounded-xl border border-teal/30 bg-white px-3.5 py-2 text-xs font-bold text-ink shadow-sm transition hover:border-teal sm:text-sm"
              >
                <span className="truncate">
                  {selectedMonths.length === 0
                    ? vi
                      ? 'Tất cả tháng'
                      : 'All months'
                    : selectedMonths.length === 1
                      ? selectedMonths[0]
                      : vi
                        ? `Đã chọn ${selectedMonths.length} tháng`
                        : `${selectedMonths.length} months`}
                </span>
                <DropdownIcon
                  className={`h-4 w-4 text-teal-dark transition-transform ${monthPickerOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {monthPickerOpen && (
                <div className="absolute left-0 z-30 mt-1.5 w-56 max-w-[calc(100vw-3rem)] rounded-xl border border-sand bg-white p-2 shadow-xl sm:left-auto sm:right-0 sm:w-60">
                  <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-sand px-2 pb-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedMonths([])}
                      className="font-bold text-teal-dark hover:underline"
                    >
                      {vi ? 'Tất cả tháng' : 'All months'}
                    </button>
                    {selectedMonths.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedMonths([])}
                        className="font-medium text-ink/65 hover:text-red-600"
                      >
                        {vi ? 'Bỏ chọn' : 'Clear'}
                      </button>
                    )}
                  </div>
                  <div className="max-h-56 space-y-0.5 overflow-y-auto">
                    {availableMonths.map(month => {
                      const checked = selectedMonths.includes(month)
                      return (
                        <label
                          key={month}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition ${
                            checked ? 'bg-teal/10 font-semibold text-teal-dark' : 'hover:bg-ivory'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMonth(month)}
                            className="h-4 w-4 rounded border-ink/30 text-teal focus:ring-teal"
                          />
                          <span>{month}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-sand bg-ivory/50 text-ink/75">
              <tr>
                <th className="whitespace-nowrap px-5 py-3 font-semibold">{vi ? 'Tháng' : 'Month'}</th>
                <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">{vi ? 'Số đơn' : 'Bookings'}</th>
                <th className="whitespace-nowrap px-5 py-3 text-right font-semibold">{vi ? 'Doanh thu (USD)' : 'Revenue (USD)'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {filteredMonthlySeries.map(row => (
                <tr key={row.month} className="hover:bg-ivory/40">
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-ink">{row.month}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">{row.bookings}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-teal-dark">${row.revenue.toLocaleString()}</td>
                </tr>
              ))}
              {filteredMonthlySeries.length > 0 && (
                <tr className="bg-ivory/70 font-bold text-teal-dark">
                  <td className="whitespace-nowrap px-5 py-3">
                    {selectedMonths.length > 0
                      ? vi
                        ? `Tổng (${selectedMonths.length} tháng)`
                        : `Total (${selectedMonths.length} mo.)`
                      : vi
                        ? 'Tổng cộng'
                        : 'Total'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">{filteredTotals.bookings}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">${filteredTotals.revenue.toLocaleString()}</td>
                </tr>
              )}
              {filteredMonthlySeries.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-5 py-6 text-center text-ink/65">
                    {vi ? 'Chưa có dữ liệu.' : 'No data yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

/* ------------------- DESTINATIONS CMS ------------------- */
export function DestinationsTab({
  items,
  onReload,
  flash,
}: {
  items: (DestinationRegion & { published?: boolean; sortOrder?: number })[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<(Partial<DestinationRegion> & { nameEn: string; published?: boolean; sortOrder?: number }) | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<(DestinationRegion & { published?: boolean; sortOrder?: number }) | null>(null)
  const pg = usePagination(items, 6)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = await saveAdminDestination(editing)
    if (!res.ok) {
      flash(vi ? `Lỗi lưu điểm đến: ${res.error || 'Thất bại'}` : `Save failed: ${res.error || 'Error'}`)
      return
    }
    setEditing(null)
    flash(vi ? 'Đã lưu điểm đến thành công.' : 'Destination saved.')
    onReload()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Điểm đến miền Trung' : 'Central Vietnam Destinations'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Quản lý danh sách điểm đến nổi bật hiển thị trên trang chủ và liên kết tới tour.'
              : 'Manage featured regional destinations shown on the storefront and linked to tours.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `dest-${Date.now().toString(36)}`,
              slug: `dest-${Date.now().toString(36)}`,
              nameEn: '',
              nameVi: '',
              subtitleEn: '',
              subtitleVi: '',
              descriptionEn: '',
              descriptionVi: '',
              image: '/images/danang-city.webp',
              imageAlt: '',
              imageAltVi: '',
              relatedTourSlug: 'da-nang-city-tour',
              published: true,
              sortOrder: items.length + 1,
            })
          }
          className={btnPrimary}
        >
          {vi ? 'Thêm điểm đến' : 'Add destination'}
        </button>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={e => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-sand bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand bg-white px-6 py-4">
              <h2 className="font-serif text-xl font-bold text-ink">
                {items.some(d => d.id === editing.id)
                  ? vi ? 'Chỉnh sửa điểm đến' : 'Edit destination'
                  : vi ? 'Thêm điểm đến mới' : 'Add new destination'}
              </h2>
              <button
                type="button"
                aria-label={vi ? 'Đóng' : 'Close'}
                onClick={() => setEditing(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory text-lg hover:border-teal"
              >
                ×
              </button>
            </div>
            <div className="grid flex-1 gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Tên tiếng Anh *' : 'English name *'}
                <input required className={fieldCls} value={editing.nameEn} onChange={e => setEditing({ ...editing, nameEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Tên tiếng Việt' : 'Vietnamese name'}
                <input className={fieldCls} value={editing.nameVi || ''} onChange={e => setEditing({ ...editing, nameVi: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Mô tả ngắn (EN)' : 'Short subtitle (EN)'}
                <AutoTextarea minRows={2} className={fieldCls} value={editing.subtitleEn || ''} onChange={e => setEditing({ ...editing, subtitleEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Mô tả ngắn (VI)' : 'Short subtitle (VI)'}
                <AutoTextarea minRows={2} className={fieldCls} value={editing.subtitleVi || ''} onChange={e => setEditing({ ...editing, subtitleVi: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink sm:col-span-2">
                {vi ? 'Tóm tắt (EN)' : 'Summary (EN)'}
                <AutoTextarea minRows={3} className={fieldCls} value={editing.descriptionEn || ''} onChange={e => setEditing({ ...editing, descriptionEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink sm:col-span-2">
                {vi ? 'Tóm tắt (VI)' : 'Summary (VI)'}
                <AutoTextarea minRows={3} className={fieldCls} value={editing.descriptionVi || ''} onChange={e => setEditing({ ...editing, descriptionVi: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Ảnh đại diện' : 'Cover image URL'}
                <div className="mt-1.5 flex gap-2">
                  <input className={`${fieldCls} mt-0 flex-1`} value={editing.image || ''} onChange={e => setEditing({ ...editing, image: e.target.value })} />
                  <button type="button" onClick={() => setPickerOpen(true)} className={`${btnSecondary} shrink-0`}>
                    {vi ? 'Chọn ảnh' : 'Pick'}
                  </button>
                </div>
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Đường dẫn tour liên kết (slug)' : 'Related tour slug'}
                <input className={fieldCls} value={editing.relatedTourSlug || ''} onChange={e => setEditing({ ...editing, relatedTourSlug: e.target.value })} />
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-ink sm:col-span-2">
                <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
                {vi ? 'Hiển thị trên website' : 'Published on storefront'}
              </label>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-sand bg-white px-6 py-4">
              <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>{vi ? 'Hủy' : 'Cancel'}</button>
              <button type="submit" className={btnPrimary}>{vi ? 'Lưu điểm đến' : 'Save destination'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pg.pageItems.map(dest => (
          <div key={dest.id} className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-sand bg-white p-3.5 shadow-sm transition hover:border-teal/40">
            <div className="flex min-w-0 gap-3">
              <img src={dest.image} alt={dest.nameVi || dest.nameEn} className="h-20 w-24 shrink-0 rounded-xl bg-sand object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${dest.published === false ? 'bg-sand text-ink/70' : 'bg-teal/15 text-teal-dark'}`}>
                    {dest.published === false ? (vi ? 'Đang ẩn' : 'Hidden') : (vi ? 'Đang hiện' : 'Visible')}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-1 font-serif text-base font-bold text-ink">{vi ? (dest.nameVi || dest.nameEn) : dest.nameEn}</p>
                <p className="line-clamp-2 text-xs text-ink/70">{vi ? (dest.subtitleVi || dest.subtitleEn) : (dest.subtitleEn || dest.subtitleVi)}</p>
              </div>
            </div>
            <div className="flex gap-2 border-t border-sand/70 pt-2.5">
              <button
                type="button"
                onClick={() => setEditing(dest)}
                className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white"
              >
                {vi ? 'Sửa' : 'Edit'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(dest)}
                className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 transition hover:bg-red-50"
              >
                {vi ? 'Xóa' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="rounded-2xl border border-sand bg-white p-6 text-sm text-ink/70 md:col-span-2 xl:col-span-3">
            {vi ? 'Chưa có điểm đến nào.' : 'No destinations yet.'}
          </p>
        )}
      </div>

      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onChange={pg.setPage} />

      <ConfirmModal
        open={!!confirmDelete}
        title={vi ? 'Xóa điểm đến' : 'Delete destination'}
        message={
          confirmDelete
            ? vi
              ? `Bạn có chắc chắn muốn xóa điểm đến "${confirmDelete.nameVi || confirmDelete.nameEn}"?`
              : `Delete destination "${confirmDelete.nameEn}"?`
            : ''
        }
        confirmLabel={vi ? 'Xóa' : 'Delete'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        variant="danger"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return
          const target = confirmDelete
          setConfirmDelete(null)
          const res = await deleteAdminDestination(target.id)
          if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`)
          flash(vi ? 'Đã xóa điểm đến.' : 'Destination deleted.')
          onReload()
        }}
      />

      {pickerOpen && editing && (
        <MediaPickerModal
          onSelect={url => setEditing({ ...editing, image: url })}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}

/* ------------------- BLOGS CMS ------------------- */
export function BlogsTab({
  items,
  onReload,
  flash,
}: {
  items: BlogPost[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<(Partial<BlogPost> & { titleEn: string }) | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<BlogPost | null>(null)
  const pg = usePagination(items, 8)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = await saveAdminBlog(editing)
    if (!res.ok) return flash(vi ? `Lỗi lưu bài viết: ${res.error}` : `Save failed: ${res.error}`)
    setEditing(null)
    flash(vi ? 'Đã lưu bài viết cẩm nang.' : 'Article saved.')
    onReload()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Cẩm nang du lịch / Blog' : 'Travel Guide / Blog'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Soạn thảo, tối ưu nội dung song ngữ và xuất bản các bài viết kinh nghiệm du lịch.'
              : 'Write, manage bilingual content, and publish travel guides and stories.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `blog-${Date.now().toString(36)}`,
              slug: '',
              titleEn: '',
              titleVi: '',
              excerptEn: '',
              excerptVi: '',
              contentEn: '',
              contentVi: '',
              category: 'Travel Guide',
              coverImage: '/images/hero-danang.webp',
              author: 'DAD Explore Team',
              published: true,
            })
          }
          className={btnPrimary}
        >
          {vi ? 'Viết bài mới' : 'New article'}
        </button>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={e => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-sand bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand bg-white px-6 py-4">
              <h2 className="font-serif text-xl font-bold text-ink">
                {items.some(p => p.id === editing.id)
                  ? vi ? 'Chỉnh sửa bài viết' : 'Edit article'
                  : vi ? 'Viết bài mới' : 'New article'}
              </h2>
              <button
                type="button"
                aria-label={vi ? 'Đóng' : 'Close'}
                onClick={() => setEditing(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory text-lg hover:border-teal"
              >
                ×
              </button>
            </div>
            <div className="grid flex-1 gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Tiêu đề (EN) *' : 'Title (EN) *'}
                <input required className={fieldCls} value={editing.titleEn} onChange={e => setEditing({ ...editing, titleEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Tiêu đề (VI)' : 'Title (VI)'}
                <input className={fieldCls} value={editing.titleVi || ''} onChange={e => setEditing({ ...editing, titleVi: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Đường dẫn (để trống tự tạo)' : 'Slug (auto if blank)'}
                <input className={fieldCls} value={editing.slug || ''} onChange={e => setEditing({ ...editing, slug: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Ảnh bìa bài viết' : 'Cover image URL'}
                <div className="mt-1.5 flex gap-2">
                  <input className={`${fieldCls} mt-0 flex-1`} value={editing.coverImage || ''} onChange={e => setEditing({ ...editing, coverImage: e.target.value })} />
                  <button type="button" onClick={() => setPickerOpen(true)} className={`${btnSecondary} shrink-0`}>
                    {vi ? 'Chọn ảnh' : 'Pick'}
                  </button>
                </div>
              </label>
              <label className="text-sm font-semibold text-ink sm:col-span-2">
                {vi ? 'Tóm tắt (EN)' : 'Excerpt (EN)'}
                <AutoTextarea minRows={2} className={fieldCls} value={editing.excerptEn || ''} onChange={e => setEditing({ ...editing, excerptEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink sm:col-span-2">
                {vi ? 'Tóm tắt (VI)' : 'Excerpt (VI)'}
                <AutoTextarea minRows={2} className={fieldCls} value={editing.excerptVi || ''} onChange={e => setEditing({ ...editing, excerptVi: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink sm:col-span-2">
                {vi ? 'Nội dung (EN)' : 'Content (EN)'}
                <AutoTextarea minRows={5} className={fieldCls} value={editing.contentEn || ''} onChange={e => setEditing({ ...editing, contentEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink sm:col-span-2">
                {vi ? 'Nội dung (VI)' : 'Content (VI)'}
                <AutoTextarea minRows={5} className={fieldCls} value={editing.contentVi || ''} onChange={e => setEditing({ ...editing, contentVi: e.target.value })} />
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-ink sm:col-span-2">
                <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
                {vi ? 'Xuất bản công khai' : 'Publish publicly'}
              </label>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-sand bg-white px-6 py-4">
              <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>{vi ? 'Hủy' : 'Cancel'}</button>
              <button type="submit" className={btnPrimary}>{vi ? 'Lưu bài viết' : 'Save article'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="border-b border-sand bg-ivory/90 text-ink/80">
            <tr>
              <th className="min-w-[13rem] whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Tiêu đề' : 'Title'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Liên kết' : 'Link'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Trạng thái' : 'Status'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Thao tác' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {pg.pageItems.map(post => (
              <tr key={post.id} className="hover:bg-ivory/40">
                <td className="min-w-[13rem] px-4 py-3.5 font-semibold text-ink">{vi ? (post.titleVi || post.titleEn) : post.titleEn}</td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <a
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-teal-dark hover:underline"
                  >
                    {vi ? 'Xem bài viết' : 'View article'} ↗
                  </a>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${post.published ? 'bg-teal/15 text-teal-dark' : 'bg-sand text-ink/75'}`}>
                    {post.published ? (vi ? 'Đã xuất bản' : 'Published') : (vi ? 'Bản nháp' : 'Draft')}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setEditing(post)}
                    className="rounded-full border border-teal px-3 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {vi ? 'Sửa' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(post)}
                    className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    {vi ? 'Xóa' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-ink/65">
                  {vi ? 'Chưa có bài viết nào.' : 'No articles yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ConfirmModal
        open={!!confirmDelete}
        title={vi ? 'Xóa bài viết' : 'Delete article'}
        message={
          confirmDelete
            ? vi
              ? `Bạn có chắc chắn muốn xóa bài viết "${confirmDelete.titleVi || confirmDelete.titleEn}"?`
              : `Delete article "${confirmDelete.titleEn}"?`
            : ''
        }
        confirmLabel={vi ? 'Xóa' : 'Delete'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        variant="danger"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return
          const target = confirmDelete
          setConfirmDelete(null)
          const res = await deleteAdminBlog(target.id)
          if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`)
          flash(vi ? 'Đã xóa bài viết.' : 'Article deleted.')
          onReload()
        }}
      />

      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onChange={pg.setPage} />

      {pickerOpen && editing && (
        <MediaPickerModal
          onSelect={url => setEditing({ ...editing, coverImage: url })}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}

/* ------------------- PRESS & MEDIA CMS ------------------- */
export function PressTab({
  items,
  onReload,
  flash,
}: {
  items: PressMediaItem[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<(Partial<PressMediaItem> & { outlet: string }) | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const pg = usePagination(items, 8)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = await saveAdminPressMedia(editing)
    if (!res.ok) return flash(vi ? `Lỗi lưu: ${res.error}` : `Save failed: ${res.error}`)
    setEditing(null)
    flash(vi ? 'Đã lưu mục báo chí / truyền thông.' : 'Press item saved.')
    onReload()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Báo chí & Truyền thông' : 'Press & Media'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Cập nhật các bài báo, kênh truyền thông và đối tác nhắc đến thương hiệu.'
              : 'Manage press features, media mentions, and featured partner links.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ outlet: '', titleEn: '', titleVi: '', url: '', published: true })}
          className={btnPrimary}
        >
          {vi ? 'Thêm mục báo chí' : 'Add press item'}
        </button>
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSave}
            onClick={e => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-sand bg-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand bg-white px-6 py-4">
              <h2 className="font-serif text-xl font-bold text-ink">
                {editing.id
                  ? vi ? 'Chỉnh sửa mục báo chí' : 'Edit press item'
                  : vi ? 'Thêm mục báo chí' : 'Add press item'}
              </h2>
              <button
                type="button"
                aria-label={vi ? 'Đóng' : 'Close'}
                onClick={() => setEditing(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory text-lg hover:border-teal"
              >
                ×
              </button>
            </div>
            <div className="grid flex-1 gap-4 overflow-y-auto px-6 py-5 sm:grid-cols-2">
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Đơn vị / Kênh *' : 'Outlet / Publication *'}
                <input required className={fieldCls} value={editing.outlet} onChange={e => setEditing({ ...editing, outlet: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Liên kết bài viết' : 'Article URL'}
                <input className={fieldCls} value={editing.url || ''} onChange={e => setEditing({ ...editing, url: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Tiêu đề (EN)' : 'Title (EN)'}
                <AutoTextarea minRows={2} className={fieldCls} value={editing.titleEn || ''} onChange={e => setEditing({ ...editing, titleEn: e.target.value })} />
              </label>
              <label className="text-sm font-semibold text-ink">
                {vi ? 'Tiêu đề (VI)' : 'Title (VI)'}
                <AutoTextarea minRows={2} className={fieldCls} value={editing.titleVi || ''} onChange={e => setEditing({ ...editing, titleVi: e.target.value })} />
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-ink sm:col-span-2">
                <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
                {vi ? 'Hiển thị công khai' : 'Published publicly'}
              </label>
            </div>
            <div className="flex justify-end gap-2.5 border-t border-sand bg-white px-6 py-4">
              <button type="button" onClick={() => setEditing(null)} className={btnSecondary}>{vi ? 'Hủy' : 'Cancel'}</button>
              <button type="submit" className={btnPrimary}>{vi ? 'Lưu mục' : 'Save item'}</button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {pg.pageItems.map(it => (
          <div key={it.id} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-wide text-teal-dark">{it.outlet}</p>
            <p className="mt-1 text-base font-semibold text-ink">{vi ? (it.titleVi || it.titleEn) : (it.titleEn || it.titleVi)}</p>
            {it.url && <p className="mt-1 truncate text-sm text-ink/65">{it.url}</p>}
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(it)}
                className="rounded-full border border-teal px-3.5 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
              >
                {vi ? 'Sửa' : 'Edit'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(it.id)}
                className="rounded-full border border-red-200 px-3.5 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
              >
                {vi ? 'Xóa' : 'Delete'}
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="rounded-2xl border border-sand bg-white p-6 text-sm text-ink/70 sm:col-span-2">
            {vi ? 'Chưa có mục báo chí nào.' : 'No press items yet.'}
          </p>
        )}
      </div>

      <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} pageSize={pg.pageSize} onChange={pg.setPage} />

      <ConfirmModal
        open={Boolean(confirmDeleteId)}
        title={vi ? 'Xác nhận xóa mục báo chí' : 'Confirm delete'}
        message={vi ? 'Bạn có chắc chắn muốn xóa mục báo chí này? Thao tác không thể hoàn tác.' : 'Delete this press item? This action cannot be undone.'}
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={async () => {
          const id = confirmDeleteId
          setConfirmDeleteId(null)
          if (!id) return
          const res = await deleteAdminPressMedia(id)
          if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`)
          flash(vi ? 'Đã xóa mục báo chí.' : 'Deleted.')
          onReload()
        }}
      />
    </div>
  )
}

/* ------------------- MEDIA LIBRARY ------------------- */
export function MediaLibraryTab({
  items,
  onReload,
  flash,
}: {
  items: MediaAssetItem[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [uploading, setUploading] = useState(false)
  const [altVi, setAltVi] = useState('')
  const [altEn, setAltEn] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [imageKitMissing, setImageKitMissing] = useState(false)
  const [lastUploaded, setLastUploaded] = useState<{ url: string; name: string; sizeBytes?: number } | null>(null)
  const [confirmDeleteMediaId, setConfirmDeleteMediaId] = useState<string | null>(null)
  const [sourceTab, setSourceTab] = useState<'uploaded' | 'builtin'>(items.length > 0 ? 'uploaded' : 'builtin')

  const pgUploaded = usePagination(items, 18)
  const pgBuiltin = usePagination(BUILTIN_GALLERY, 18)

  const handleUpload = async (file: File | null) => {
    if (!file) return
    setImageKitMissing(false)
    setUploading(true)
    const res = await uploadAdminMedia(file, { altVi, altEn, category: 'general' })
    setUploading(false)
    if (!res.ok || !res.data?.url) {
      if (/imagekit is not configured|imagekit_private_key/i.test(res.error || '')) {
        setImageKitMissing(true)
        return flash(
          vi
            ? 'Chưa cấu hình ImageKit. Xem hướng dẫn thiết lập ngay bên dưới.'
            : 'ImageKit is not configured yet. See setup steps below.'
        )
      }
      return flash(vi ? `Tải ảnh thất bại: ${res.error}` : `Upload failed: ${res.error}`)
    }
    setLastUploaded({
      url: res.data.url,
      name: altVi.trim() || altEn.trim() || file.name,
      sizeBytes: res.data.sizeBytes || file.size,
    })
    setAltVi('')
    setAltEn('')
    setSourceTab('uploaded')
    flash(vi ? 'Đã tự động tăng chất lượng và tải ảnh lên thư viện.' : 'Image enhanced and uploaded.')
    onReload()
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Thư viện ảnh' : 'Media Library'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Mọi hình ảnh tải lên đều được tự động tăng chất lượng, sắc nét và tối ưu tốc độ tải.'
              : 'All uploaded photos are automatically sharpened, enhanced, and optimized for fast delivery.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSourceTab('uploaded')}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              sourceTab === 'uploaded' ? 'bg-teal text-white shadow-sm' : 'border border-sand bg-white text-ink hover:border-teal'
            }`}
          >
            {vi ? `Ảnh đã tải lên (${items.length})` : `Uploaded (${items.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('builtin')}
            className={`rounded-full px-4 py-2 text-sm font-bold transition ${
              sourceTab === 'builtin' ? 'bg-teal text-white shadow-sm' : 'border border-sand bg-white text-ink hover:border-teal'
            }`}
          >
            {vi ? `Ảnh có sẵn (${BUILTIN_GALLERY.length})` : `Built-in (${BUILTIN_GALLERY.length})`}
          </button>
        </div>
      </div>

      {/* Clean aligned upload bar */}
      <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <label className="text-sm font-semibold text-ink md:col-span-4">
            {vi ? 'Mô tả ảnh (Tiếng Việt)' : 'Alt text (Vietnamese)'}
            <input
              className={fieldCls}
              placeholder={vi ? 'VD: Cầu Vàng Bà Nà Hills buổi sáng' : 'e.g. Golden Bridge morning'}
              value={altVi}
              onChange={e => setAltVi(e.target.value)}
            />
          </label>
          <label className="text-sm font-semibold text-ink md:col-span-4">
            {vi ? 'Mô tả ảnh (Tiếng Anh)' : 'Alt text (English)'}
            <input
              className={fieldCls}
              placeholder={vi ? 'VD: Golden Bridge at Ba Na Hills' : 'e.g. Golden Bridge at Ba Na Hills'}
              value={altEn}
              onChange={e => setAltEn(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-2 md:col-span-4 md:justify-end">
            <label className={`${btnPrimary} cursor-pointer flex-1 md:flex-none`}>
              {uploading
                ? vi
                  ? 'Đang xử lý ảnh...'
                  : 'Enhancing...'
                : vi
                  ? 'Tải lên từ thiết bị'
                  : 'Upload from device'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,.jfif"
                className="hidden"
                disabled={uploading}
                onChange={e => {
                  handleUpload(e.target.files?.[0] ?? null)
                  e.target.value = ''
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => setShowPicker(true)}
              className={`${btnSecondary} flex-1 md:flex-none`}
            >
              {vi ? 'Chọn từ thư viện' : 'From library'}
            </button>
          </div>
        </div>

        {imageKitMissing && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-bold">
                  {vi
                    ? 'Chưa cấu hình kho lưu trữ ảnh ImageKit (thiếu IMAGEKIT_PRIVATE_KEY)'
                    : 'ImageKit storage is not configured (missing IMAGEKIT_PRIVATE_KEY)'}
                </p>
                <p className="mt-1 text-xs text-amber-900/85">
                  {vi
                    ? 'Thực hiện các bước sau trên Cloudflare để bật chức năng tải ảnh từ thiết bị:'
                    : 'Follow these steps on Cloudflare to enable device image uploads:'}
                </p>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-amber-950">
                  {vi ? (
                    <>
                      <li>
                        Đăng nhập <strong>ImageKit.io</strong> → vào <strong>Dashboard</strong> →{' '}
                        <strong>Developer Options</strong> → sao chép <strong>Private Key</strong> (và{' '}
                        <strong>URL Endpoint</strong> có dạng <code className="rounded bg-amber-100 px-1">https://ik.imagekit.io/&lt;id&gt;</code>).
                      </li>
                      <li>
                        Mở <strong>Cloudflare Dashboard</strong> → <strong>Workers &amp; Pages</strong> → chọn{' '}
                        <strong>dadexplore</strong> → <strong>Settings</strong> →{' '}
                        <strong>Variables and Secrets</strong> → nhấn <strong>Add</strong>.
                      </li>
                      <li>
                        Chọn kiểu <strong>Secret</strong>, nhập tên biến{' '}
                        <code className="rounded bg-amber-100 px-1 font-semibold">IMAGEKIT_PRIVATE_KEY</code>, dán Private Key vào ô Value → nhấn{' '}
                        <strong>Save / Deploy</strong> (hoặc chạy CLI:{' '}
                        <code className="rounded bg-amber-100 px-1">npx wrangler secret put IMAGEKIT_PRIVATE_KEY</code>).
                      </li>
                      <li>
                        <em>Tùy chọn:</em> thêm biến <code className="rounded bg-amber-100 px-1">IMAGEKIT_URL_ENDPOINT</code> nếu dùng đường dẫn ảnh cũ và{' '}
                        <code className="rounded bg-amber-100 px-1">IMAGEKIT_UPLOAD_FOLDER</code> (mặc định <code className="rounded bg-amber-100 px-1">/dad-explore</code>).
                      </li>
                      <li>
                        Sau khi lưu và triển khai lại, tải lại trang này để tải ảnh từ thiết bị. Trong lúc chờ cấu hình, bạn vẫn có thể dùng tab{' '}
                        <button
                          type="button"
                          onClick={() => setSourceTab('builtin')}
                          className="font-bold underline hover:text-teal-dark"
                        >
                          Ảnh có sẵn
                        </button>
                        .
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        Sign in to <strong>ImageKit.io</strong> → <strong>Dashboard</strong> →{' '}
                        <strong>Developer Options</strong> → copy your <strong>Private Key</strong> (and{' '}
                        <strong>URL Endpoint</strong>).
                      </li>
                      <li>
                        Open <strong>Cloudflare Dashboard</strong> → <strong>Workers &amp; Pages</strong> →{' '}
                        <strong>dadexplore</strong> → <strong>Settings</strong> →{' '}
                        <strong>Variables and Secrets</strong> → click <strong>Add</strong>.
                      </li>
                      <li>
                        Select type <strong>Secret</strong>, name it{' '}
                        <code className="rounded bg-amber-100 px-1 font-semibold">IMAGEKIT_PRIVATE_KEY</code>, paste the key, and click{' '}
                        <strong>Save / Deploy</strong> (or run{' '}
                        <code className="rounded bg-amber-100 px-1">npx wrangler secret put IMAGEKIT_PRIVATE_KEY</code>).
                      </li>
                      <li>
                        <em>Optional:</em> add <code className="rounded bg-amber-100 px-1">IMAGEKIT_URL_ENDPOINT</code> and{' '}
                        <code className="rounded bg-amber-100 px-1">IMAGEKIT_UPLOAD_FOLDER</code> (defaults to <code className="rounded bg-amber-100 px-1">/dad-explore</code>).
                      </li>
                      <li>
                        Reload this page after deploying to upload images. Meanwhile, you can use the{' '}
                        <button
                          type="button"
                          onClick={() => setSourceTab('builtin')}
                          className="font-bold underline hover:text-teal-dark"
                        >
                          Built-in library
                        </button>
                        .
                      </li>
                    </>
                  )}
                </ol>
              </div>
              <button
                type="button"
                onClick={() => setImageKitMissing(false)}
                aria-label={vi ? 'Đóng hướng dẫn' : 'Dismiss guide'}
                className="shrink-0 rounded-full px-2 py-0.5 text-base font-bold text-amber-900/70 hover:bg-amber-200/70 hover:text-amber-950"
              >
                ×
              </button>
            </div>
          </div>
        )}
        {lastUploaded && (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-teal/40 bg-teal/5 p-3.5">
            <img
              src={lastUploaded.url}
              alt={lastUploaded.name}
              className="h-24 w-32 shrink-0 rounded-lg border border-sand bg-white object-cover shadow-sm"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold uppercase tracking-wide text-teal-dark">
                {vi ? 'Tải lên thành công - Xem trước ảnh vừa tải' : 'Upload complete - Preview'}
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-ink">{lastUploaded.name}</p>
              <p className="truncate text-xs text-ink/65">{lastUploaded.url}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(lastUploaded.url)
                    flash(vi ? 'Đã sao chép đường dẫn ảnh.' : 'Image URL copied.')
                  }}
                  className="rounded-full border border-teal bg-white px-3 py-1 text-xs font-bold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {vi ? 'Sao chép link ảnh' : 'Copy image URL'}
                </button>
                <a
                  href={lastUploaded.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-sand bg-white px-3 py-1 text-xs font-semibold text-ink hover:border-teal"
                >
                  {vi ? 'Mở ảnh gốc' : 'Open full image'}
                </a>
                <button
                  type="button"
                  onClick={() => setLastUploaded(null)}
                  className="rounded-full px-2.5 py-1 text-xs font-semibold text-ink/60 hover:text-ink"
                >
                  {vi ? 'Ẩn' : 'Hide'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {sourceTab === 'uploaded' && (
        <>
          {items.length > 0 ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {pgUploaded.pageItems.map(asset => (
                  <div key={asset.id} className="overflow-hidden rounded-xl border border-sand bg-white shadow-sm">
                    <img
                      src={asset.url}
                      alt={asset.altVi || asset.altEn || asset.key}
                      className="aspect-[4/3] w-full bg-sand object-cover"
                    />
                    <div className="space-y-1.5 p-2.5 text-xs">
                      <p className="truncate font-semibold text-ink" title={asset.altVi || asset.altEn || asset.key}>
                        {asset.altVi || asset.altEn || asset.key}
                      </p>
                      <p className="text-[11px] text-ink/60">
                        {Math.round(asset.sizeBytes / 1024)} KB
                      </p>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(asset.url)
                            flash(vi ? 'Đã sao chép đường dẫn ảnh.' : 'Image URL copied.')
                          }}
                          className="rounded-full border border-teal px-2 py-0.5 text-[11px] font-bold text-teal-dark hover:bg-teal hover:text-white"
                        >
                          {vi ? 'Chép' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const next = window.prompt(vi ? 'Nhập mô tả ảnh tiếng Việt mới:' : 'Enter new alt text:', asset.altVi || '')
                            if (next === null) return
                            const res = await updateAdminMediaMeta(asset.id, { altVi: next })
                            if (!res.ok) return flash(vi ? `Lỗi cập nhật: ${res.error}` : `Update failed: ${res.error}`)
                            onReload()
                          }}
                          className="rounded-full border border-sand px-2 py-0.5 text-[11px] font-semibold text-ink/80 hover:border-teal"
                        >
                          {vi ? 'Sửa' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMediaId(asset.id)}
                          className="rounded-full border border-red-200 px-2 py-0.5 text-[11px] font-bold text-red-700 hover:bg-red-50"
                        >
                          {vi ? 'Xóa' : 'Del'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <Pagination
                page={pgUploaded.page}
                totalPages={pgUploaded.totalPages}
                total={pgUploaded.total}
                pageSize={pgUploaded.pageSize}
                onChange={pgUploaded.setPage}
              />
            </>
          ) : (
            <div className="rounded-2xl border border-sand bg-white p-8 text-center">
              <p className="text-base font-semibold text-ink">
                {vi ? 'Thư viện tải lên chưa có ảnh mới.' : 'No newly uploaded images yet.'}
              </p>
              <p className="mt-1 text-sm text-ink/70">
                {vi
                  ? 'Hãy nhấn "Tải lên từ thiết bị" hoặc chuyển sang mục "Ảnh có sẵn" để chọn nhanh.'
                  : 'Click "Upload from device" or browse "Built-in" images to pick quickly.'}
              </p>
              <button type="button" onClick={() => setSourceTab('builtin')} className={`${btnSecondary} mt-4`}>
                {vi ? 'Xem ảnh có sẵn' : 'Browse built-in photos'}
              </button>
            </div>
          )}
        </>
      )}

      {sourceTab === 'builtin' && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {pgBuiltin.pageItems.map(img => (
              <div key={img.url} className="overflow-hidden rounded-xl border border-sand bg-white shadow-sm">
                <img src={img.url} alt={vi ? img.labelVi : img.labelEn} className="aspect-[4/3] w-full bg-sand object-cover" />
                <div className="flex flex-col gap-1.5 p-2.5">
                  <p className="truncate text-xs font-semibold text-ink" title={vi ? img.labelVi : img.labelEn}>
                    {vi ? img.labelVi : img.labelEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(img.url)
                      flash(vi ? 'Đã sao chép đường dẫn ảnh.' : 'Image URL copied.')
                    }}
                    className="w-full rounded-full border border-teal px-2.5 py-1 text-[11px] font-bold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {vi ? 'Chép link' : 'Copy URL'}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={pgBuiltin.page}
            totalPages={pgBuiltin.totalPages}
            total={pgBuiltin.total}
            pageSize={pgBuiltin.pageSize}
            onChange={pgBuiltin.setPage}
          />
        </>
      )}

      {showPicker && (
        <MediaPickerModal
          onSelect={url => {
            navigator.clipboard?.writeText(url)
            flash(vi ? 'Đã chọn và sao chép đường dẫn ảnh.' : 'Selected and copied image URL.')
          }}
          onClose={() => setShowPicker(false)}
        />
      )}

      <ConfirmModal
        open={Boolean(confirmDeleteMediaId)}
        title={vi ? 'Xác nhận xóa ảnh' : 'Confirm delete image'}
        message={vi ? 'Bạn có chắc chắn muốn xóa ảnh này khỏi thư viện?' : 'Delete this image from the library?'}
        onCancel={() => setConfirmDeleteMediaId(null)}
        onConfirm={async () => {
          const id = confirmDeleteMediaId
          setConfirmDeleteMediaId(null)
          if (!id) return
          const res = await deleteAdminMedia(id)
          if (!res.ok) return flash(vi ? `Không thể xóa: ${res.error}` : `Delete failed: ${res.error}`)
          flash(vi ? 'Đã xóa ảnh.' : 'Image deleted.')
          onReload()
        }}
      />
    </div>
  )
}

/* ------------------- OPERATIONS & DISPATCH ------------------- */
export function OperationsTab({
  drivers,
  guides,
  fleetUnits,
  assignments,
  bookings,
  onReload,
  flash,
}: {
  drivers: DriverRecord[]
  guides: GuideRecord[]
  fleetUnits: FleetUnitRecord[]
  assignments: DispatchAssignmentRecord[]
  bookings: BookingRecord[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const minDate = todayIsoLocal()
  const [driverForm, setDriverForm] = useState({ name: '', phone: '', languages: 'VI' })
  const [guideForm, setGuideForm] = useState({ name: '', phone: '', languages: 'EN, VI' })
  const [fleetForm, setFleetForm] = useState({ plateNumber: '', model: '', seats: 4 })
  const [dispatchForm, setDispatchForm] = useState({
    bookingId: '',
    serviceDate: minDate,
    fleetUnitId: '',
    driverId: '',
    guideId: '',
    notes: '',
  })
  const pgAssign = usePagination(assignments, 8)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
          {vi ? 'Điều phối xe, Tài xế & Hướng dẫn viên' : 'Dispatch, Drivers & Guides'}
        </h1>
        <p className="mt-1 text-sm font-medium text-ink/80">
          {vi
            ? 'Phân công lịch chạy cho từng đơn đặt chỗ, quản lý đội xe, tài xế và hướng dẫn viên.'
            : 'Assign vehicles, drivers, and tour guides to bookings and manage fleet resources.'}
        </p>
      </div>

      <form
        onSubmit={async e => {
          e.preventDefault()
          if (!dispatchForm.bookingId) return flash(vi ? 'Vui lòng chọn đơn đặt chỗ.' : 'Please choose a booking.')
          if (dispatchForm.serviceDate < minDate) {
            return flash(vi ? 'Ngày chạy không được là ngày đã qua.' : 'Service date cannot be in the past.')
          }
          const res = await saveAdminDispatch({
            bookingId: dispatchForm.bookingId,
            serviceDate: dispatchForm.serviceDate,
            fleetUnitId: dispatchForm.fleetUnitId || null,
            driverId: dispatchForm.driverId || null,
            guideId: dispatchForm.guideId || null,
            notes: dispatchForm.notes || null,
            status: 'scheduled',
          })
          if (!res.ok) return flash(vi ? `Lỗi điều phối: ${res.error}` : `Dispatch error: ${res.error}`)
          const warn = res.data?.warnings?.length
            ? vi
              ? ` (Cảnh báo trùng lịch: ${res.data.warnings.join('; ')})`
              : ` (Schedule warning: ${res.data.warnings.join('; ')})`
            : ''
          flash(vi ? `Đã lưu lịch điều phối.${warn}` : `Dispatch schedule saved.${warn}`)
          onReload()
        }}
        className="grid grid-cols-2 gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm sm:gap-4 sm:p-5 lg:grid-cols-3"
      >
        <label className="col-span-2 text-sm font-semibold text-ink lg:col-span-1">
          {vi ? 'Đơn đặt chỗ (Booking) *' : 'Booking *'}
          <SelectField className={fieldCls} value={dispatchForm.bookingId} onChange={e => setDispatchForm({ ...dispatchForm, bookingId: e.target.value })}>
            <option value="">{vi ? 'Chọn đơn đặt chỗ' : 'Select booking'}</option>
            {bookings.map(b => (
              <option key={b.id} value={b.id}>{b.bookingCode} - {b.customerName}</option>
            ))}
          </SelectField>
        </label>
        <label className="min-w-0 text-sm font-semibold text-ink">
          {vi ? 'Ngày chạy *' : 'Service date *'}
          <DateField
            min={minDate}
            className={fieldCls}
            value={dispatchForm.serviceDate}
            onChange={v => setDispatchForm({ ...dispatchForm, serviceDate: v })}
          />
        </label>
        <label className="min-w-0 text-sm font-semibold text-ink">
          {vi ? 'Xe (biển số)' : 'Vehicle (plate)'}
          <SelectField className={fieldCls} value={dispatchForm.fleetUnitId} onChange={e => setDispatchForm({ ...dispatchForm, fleetUnitId: e.target.value })}>
            <option value="">{vi ? 'Chưa chọn xe' : 'Not assigned'}</option>
            {fleetUnits.map(u => <option key={u.id} value={u.id}>{u.plateNumber} ({u.model})</option>)}
          </SelectField>
        </label>
        <label className="min-w-0 text-sm font-semibold text-ink">
          {vi ? 'Tài xế' : 'Driver'}
          <SelectField className={fieldCls} value={dispatchForm.driverId} onChange={e => setDispatchForm({ ...dispatchForm, driverId: e.target.value })}>
            <option value="">{vi ? 'Chưa chọn tài xế' : 'Not assigned'}</option>
            {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </SelectField>
        </label>
        <label className="min-w-0 text-sm font-semibold text-ink">
          {vi ? 'Hướng dẫn viên' : 'Tour guide'}
          <SelectField className={fieldCls} value={dispatchForm.guideId} onChange={e => setDispatchForm({ ...dispatchForm, guideId: e.target.value })}>
            <option value="">{vi ? 'Không cần HDV' : 'None required'}</option>
            {guides.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </SelectField>
        </label>
        <div className="col-span-2 flex items-end lg:col-span-1">
          <button type="submit" className={`${btnPrimary} w-full`}>
            {vi ? 'Giao lịch điều phối' : 'Assign schedule'}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="border-b border-sand bg-ivory/90 text-ink/80">
            <tr>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Ngày chạy' : 'Date'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Mã đơn' : 'Booking'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Xe' : 'Vehicle'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Tài xế' : 'Driver'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 font-semibold">{vi ? 'Hướng dẫn viên' : 'Guide'}</th>
              <th className="whitespace-nowrap px-4 py-3.5 text-right font-semibold">{vi ? 'Thao tác' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {pgAssign.pageItems.map(a => (
              <tr key={a.id} className="hover:bg-ivory/40">
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-teal-dark">{a.serviceDate}</td>
                <td className="whitespace-nowrap px-4 py-3 font-medium">{a.bookingCode || a.bookingId}</td>
                <td className="whitespace-nowrap px-4 py-3">{a.plateNumber || '-'}</td>
                <td className="whitespace-nowrap px-4 py-3">{a.driverName || '-'}</td>
                <td className="whitespace-nowrap px-4 py-3">{a.guideName || '-'}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await deleteAdminDispatch(a.id)
                      if (!res.ok) return flash(vi ? `Lỗi xóa: ${res.error}` : `Delete failed: ${res.error}`)
                      onReload()
                    }}
                    className="whitespace-nowrap rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
                  >
                    {vi ? 'Xóa' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
            {assignments.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-ink/65">
                  {vi ? 'Chưa có lịch điều phối nào.' : 'No dispatch schedules yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={pgAssign.page} totalPages={pgAssign.totalPages} total={pgAssign.total} pageSize={pgAssign.pageSize} onChange={pgAssign.setPage} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">{vi ? `Tài xế (${drivers.length})` : `Drivers (${drivers.length})`}</h3>
          <form
            className="mt-3 space-y-2.5"
            onSubmit={async e => {
              e.preventDefault()
              if (!isValidPhone(driverForm.phone)) {
                return flash(getPhoneValidationMessage(lang))
              }
              const res = await saveAdminDriver(driverForm)
              if (!res.ok) return flash(vi ? `Lỗi: ${formatApiError(res.error || '', lang)}` : `Error: ${formatApiError(res.error || '', lang)}`)
              setDriverForm({ name: '', phone: '', languages: 'VI' })
              onReload()
            }}
          >
            <input required placeholder={vi ? 'Họ tên tài xế' : 'Driver name'} className={fieldCls} value={driverForm.name} onChange={e => setDriverForm({ ...driverForm, name: e.target.value })} />
            <div>
              <input
                required
                type="tel"
                inputMode="tel"
                aria-invalid={hasImmediatePhoneError(driverForm.phone)}
                placeholder={vi ? 'Số điện thoại' : 'Phone number'}
                className={`${fieldCls}${hasImmediatePhoneError(driverForm.phone) ? ' !border-red-500 focus:!border-red-500 focus:!ring-red-200' : ''}`}
                value={driverForm.phone}
                onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })}
              />
              {hasImmediatePhoneError(driverForm.phone) && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-700">{getPhoneValidationMessage(lang)}</p>
              )}
            </div>
            <button type="submit" className={`${btnPrimary} w-full`}>{vi ? 'Thêm tài xế' : 'Add driver'}</button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-sm">
            {drivers.map(d => (
              <li key={d.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate"><strong>{d.name}</strong> - {d.phone}</span>
                <button type="button" onClick={async () => { await deleteAdminDriver(d.id); onReload() }} className="shrink-0 font-bold text-red-700 hover:underline">
                  {vi ? 'Xóa' : 'Delete'}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">{vi ? `Hướng dẫn viên (${guides.length})` : `Tour Guides (${guides.length})`}</h3>
          <form
            className="mt-3 space-y-2.5"
            onSubmit={async e => {
              e.preventDefault()
              if (!isValidPhone(guideForm.phone)) {
                return flash(getPhoneValidationMessage(lang))
              }
              const res = await saveAdminGuide(guideForm)
              if (!res.ok) return flash(vi ? `Lỗi: ${formatApiError(res.error || '', lang)}` : `Error: ${formatApiError(res.error || '', lang)}`)
              setGuideForm({ name: '', phone: '', languages: 'EN, VI' })
              onReload()
            }}
          >
            <input required placeholder={vi ? 'Họ tên hướng dẫn viên' : 'Guide name'} className={fieldCls} value={guideForm.name} onChange={e => setGuideForm({ ...guideForm, name: e.target.value })} />
            <div>
              <input
                required
                type="tel"
                inputMode="tel"
                aria-invalid={hasImmediatePhoneError(guideForm.phone)}
                placeholder={vi ? 'Số điện thoại' : 'Phone number'}
                className={`${fieldCls}${hasImmediatePhoneError(guideForm.phone) ? ' !border-red-500 focus:!border-red-500 focus:!ring-red-200' : ''}`}
                value={guideForm.phone}
                onChange={e => setGuideForm({ ...guideForm, phone: e.target.value })}
              />
              {hasImmediatePhoneError(guideForm.phone) && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-700">{getPhoneValidationMessage(lang)}</p>
              )}
            </div>
            <button type="submit" className={`${btnPrimary} w-full`}>{vi ? 'Thêm hướng dẫn viên' : 'Add guide'}</button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-sm">
            {guides.map(g => (
              <li key={g.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate"><strong>{g.name}</strong> - {g.phone}</span>
                <button type="button" onClick={async () => { await deleteAdminGuide(g.id); onReload() }} className="shrink-0 font-bold text-red-700 hover:underline">
                  {vi ? 'Xóa' : 'Delete'}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">{vi ? `Đội xe (${fleetUnits.length})` : `Fleet (${fleetUnits.length})`}</h3>
          <form
            className="mt-3 space-y-2.5"
            onSubmit={async e => {
              e.preventDefault()
              const res = await saveAdminFleetUnit(fleetForm)
              if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`)
              setFleetForm({ plateNumber: '', model: '', seats: 4 })
              onReload()
            }}
          >
            <input required placeholder={vi ? 'Biển số (VD: 43A-123.45)' : 'Plate number (43A-...)'} className={fieldCls} value={fleetForm.plateNumber} onChange={e => setFleetForm({ ...fleetForm, plateNumber: e.target.value })} />
            <input required placeholder={vi ? 'Dòng xe (Innova, Transit...)' : 'Model (Innova, Transit...)'} className={fieldCls} value={fleetForm.model} onChange={e => setFleetForm({ ...fleetForm, model: e.target.value })} />
            <label className="block text-xs font-semibold text-ink/75">
              {vi ? 'Số chỗ ngồi (từ 4 đến 45 chỗ)' : 'Number of seats (4-45)'}
              <input
                type="number"
                min={4}
                max={45}
                placeholder={vi ? 'VD: 4, 7, 9, 16' : 'e.g. 4, 7, 9, 16'}
                className={fieldCls}
                value={fleetForm.seats}
                onChange={e => setFleetForm({ ...fleetForm, seats: Number(e.target.value) || 4 })}
              />
            </label>
            <button type="submit" className={`${btnPrimary} w-full`}>{vi ? 'Thêm xe' : 'Add vehicle'}</button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-sm">
            {fleetUnits.map(u => (
              <li key={u.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate"><strong>{u.plateNumber}</strong> - {u.model} ({u.seats} {vi ? 'chỗ' : 'seats'})</span>
                <button type="button" onClick={async () => { await deleteAdminFleetUnit(u.id); onReload() }} className="shrink-0 font-bold text-red-700 hover:underline">
                  {vi ? 'Xóa' : 'Delete'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/* ------------------- FINANCE TAB ------------------- */
export function FinanceTab({
  summary,
  payments,
  expenses,
  bookings,
  onReload,
  flash,
}: {
  summary: FinanceSummary | null
  payments: PaymentRecord[]
  expenses: ExpenseRecord[]
  bookings: BookingRecord[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [payForm, setPayForm] = useState({ bookingId: '', amountUsd: 0, paymentType: 'deposit' as PaymentRecord['paymentType'], method: 'bank_transfer' as PaymentRecord['method'] })
  const [expForm, setExpForm] = useState({ category: 'fuel' as ExpenseRecord['category'], amountUsd: 0, description: '', incurredDate: todayIsoLocal() })
  const pgPay = usePagination(payments, 8)
  const pgExp = usePagination(expenses, 8)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
          {vi ? 'Tài chính: Thu tiền, Chi phí & Lợi nhuận' : 'Finance: Payments, Expenses & Profit'}
        </h1>
        <p className="mt-1 text-sm font-medium text-ink/80">
          {vi
            ? 'Theo dõi các khoản đặt cọc, thanh toán, hoàn tiền và chi phí vận hành tour.'
            : 'Track deposits, final payments, refunds, and operational expenses.'}
        </p>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {[
            { label: vi ? 'Doanh thu ghi nhận' : 'Recognized revenue', val: `$${summary.recognizedRevenueUsd.toLocaleString()}` },
            { label: vi ? 'Đã thu thực tế' : 'Collected', val: `$${summary.collectedUsd.toLocaleString()}` },
            { label: vi ? 'Còn phải thu' : 'Outstanding', val: `$${summary.outstandingUsd.toLocaleString()}` },
            { label: vi ? 'Đã hoàn tiền' : 'Refunded', val: `$${summary.refundedUsd.toLocaleString()}` },
            { label: vi ? 'Tổng chi phí' : 'Total expenses', val: `$${summary.totalExpensesUsd.toLocaleString()}` },
            { label: vi ? 'Lợi nhuận ròng' : 'Net profit', val: `$${summary.netProfitUsd.toLocaleString()}` },
          ].map(c => (
            <div key={c.label} className="min-w-0 rounded-2xl border border-sand bg-white p-3.5 shadow-sm sm:p-5">
              <p className="text-xs font-medium leading-snug text-ink/70 sm:text-sm">{c.label}</p>
              <p className="mt-1.5 break-words font-serif text-xl font-bold text-teal-dark sm:text-3xl">{c.val}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">
            {vi ? 'Ghi nhận thanh toán' : 'Record payment'}
          </h3>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={async e => {
              e.preventDefault()
              if (!payForm.bookingId || payForm.amountUsd <= 0) {
                return flash(vi ? 'Chọn đơn đặt chỗ và nhập số tiền lớn hơn 0.' : 'Select booking and enter amount > 0.')
              }
              const res = await createAdminPayment({
                bookingId: payForm.bookingId,
                amountUsd: payForm.amountUsd,
                currency: 'USD',
                paymentType: payForm.paymentType,
                method: payForm.method,
                status: 'paid',
                paidAt: todayIsoLocal(),
              })
              if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`)
              setPayForm({ ...payForm, amountUsd: 0 })
              onReload()
            }}
          >
            <SelectField wrapperClassName="sm:col-span-2" className={`${fieldCls} mt-0`} value={payForm.bookingId} onChange={e => setPayForm({ ...payForm, bookingId: e.target.value })}>
              <option value="">{vi ? 'Chọn đơn đặt chỗ' : 'Select booking'}</option>
              {bookings.map(b => <option key={b.id} value={b.id}>{b.bookingCode} - {b.customerName}</option>)}
            </SelectField>
            <input type="number" step="0.01" min={0} placeholder={vi ? 'Số tiền USD' : 'Amount (USD)'} className={`${fieldCls} mt-0`} value={payForm.amountUsd || ''} onChange={e => setPayForm({ ...payForm, amountUsd: Number(e.target.value) || 0 })} />
            <SelectField className={`${fieldCls} mt-0`} value={payForm.paymentType} onChange={e => setPayForm({ ...payForm, paymentType: e.target.value as PaymentRecord['paymentType'] })}>
              <option value="deposit">{vi ? 'Đặt cọc' : 'Deposit'}</option>
              <option value="final">{vi ? 'Thanh toán cuối' : 'Final payment'}</option>
              <option value="installment">{vi ? 'Trả từng phần' : 'Installment'}</option>
              <option value="refund">{vi ? 'Hoàn tiền' : 'Refund'}</option>
            </SelectField>
            <button type="submit" className={`${btnPrimary} sm:col-span-2`}>
              {vi ? 'Lưu khoản thu / hoàn tiền' : 'Save payment'}
            </button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-sm">
            {pgPay.pageItems.map(p => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate">
                  <strong>{p.bookingCode || p.bookingId}</strong> - {paymentTypeLabel(p.paymentType, lang)} - ${p.amountUsd}
                </span>
                <button type="button" onClick={async () => { await deleteAdminPayment(p.id); onReload() }} className="shrink-0 font-bold text-red-700 hover:underline">
                  {vi ? 'Xóa' : 'Delete'}
                </button>
              </li>
            ))}
            {payments.length === 0 && (
              <li className="py-4 text-center text-ink/65">{vi ? 'Chưa có khoản thanh toán nào.' : 'No payments recorded yet.'}</li>
            )}
          </ul>
          <Pagination page={pgPay.page} totalPages={pgPay.totalPages} total={pgPay.total} pageSize={pgPay.pageSize} onChange={pgPay.setPage} />
        </div>

        <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
          <h3 className="font-serif text-lg font-bold text-ink">
            {vi ? 'Ghi nhận chi phí' : 'Record expense'}
          </h3>
          <form
            className="mt-3 grid gap-3 sm:grid-cols-2"
            onSubmit={async e => {
              e.preventDefault()
              if (expForm.amountUsd <= 0 || !expForm.description.trim()) {
                return flash(vi ? 'Nhập mô tả và số tiền lớn hơn 0.' : 'Enter description and amount > 0.')
              }
              const res = await createAdminExpense(expForm)
              if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`)
              setExpForm({ ...expForm, amountUsd: 0, description: '' })
              onReload()
            }}
          >
            <input required placeholder={vi ? 'Mô tả chi phí' : 'Expense description'} className={`${fieldCls} mt-0 sm:col-span-2`} value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} />
            <input type="number" step="0.01" min={0} placeholder={vi ? 'Số tiền USD' : 'Amount (USD)'} className={`${fieldCls} mt-0`} value={expForm.amountUsd || ''} onChange={e => setExpForm({ ...expForm, amountUsd: Number(e.target.value) || 0 })} />
            <DateField className={`${fieldCls} mt-0`} value={expForm.incurredDate} onChange={v => setExpForm({ ...expForm, incurredDate: v })} />
            <button type="submit" className={`${btnAmber} sm:col-span-2`}>
              {vi ? 'Lưu chi phí' : 'Save expense'}
            </button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-sm">
            {pgExp.pageItems.map(ex => (
              <li key={ex.id} className="flex items-center justify-between gap-2 py-2.5">
                <span className="truncate">
                  <strong>{ex.description}</strong> ({ex.incurredDate}) - ${ex.amountUsd}
                </span>
                <button type="button" onClick={async () => { await deleteAdminExpense(ex.id); onReload() }} className="shrink-0 font-bold text-red-700 hover:underline">
                  {vi ? 'Xóa' : 'Delete'}
                </button>
              </li>
            ))}
            {expenses.length === 0 && (
              <li className="py-4 text-center text-ink/65">{vi ? 'Chưa có chi phí nào.' : 'No expenses recorded yet.'}</li>
            )}
          </ul>
          <Pagination page={pgExp.page} totalPages={pgExp.totalPages} total={pgExp.total} pageSize={pgExp.pageSize} onChange={pgExp.setPage} />
        </div>
      </div>
    </div>
  )
}

/* ------------------- CRM DETAIL DRAWER ------------------- */
export function CustomerDetailPanel({
  customer,
  allCustomers,
  onClose,
  onReload,
  flash,
}: {
  customer: CustomerRecord
  allCustomers: CustomerRecord[]
  onClose: () => void
  onReload: () => void
  flash: (msg: string) => void
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [interactions, setInteractions] = useState<CustomerInteraction[]>([])
  const [bookings, setBookings] = useState<{ id: string; bookingCode: string; tourName: string; status: string }[]>([])
  const [loaded, setLoaded] = useState(false)
  const [channel, setChannel] = useState<CustomerInteraction['channel']>('whatsapp')
  const [summary, setSummary] = useState('')
  const [dupId, setDupId] = useState('')
  const [confirmMerge, setConfirmMerge] = useState(false)

  if (!loaded) {
    setLoaded(true)
    fetchCustomerDetail(customer.id).then(res => {
      if (res.ok && res.data) {
        setInteractions(res.data.interactions)
        setBookings(res.data.bookings)
      }
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/60" onClick={onClose}>
      <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-ivory p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-sand pb-4">
          <div>
            <h3 className="font-serif text-2xl font-bold text-teal-dark">{customer.name}</h3>
            <p className="mt-0.5 text-sm text-ink/75">{customer.phone}{customer.email ? ` • ${customer.email}` : ''}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={vi ? 'Đóng' : 'Close'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-white text-lg hover:border-teal"
          >
            ×
          </button>
        </div>

        <div className="mt-5">
          <h4 className="text-sm font-bold uppercase tracking-wide text-ink/75">
            {vi ? `Lịch sử đặt chỗ (${bookings.length})` : `Booking history (${bookings.length})`}
          </h4>
          <ul className="mt-2.5 space-y-2 text-sm">
            {bookings.map(b => (
              <li key={b.id} className="rounded-xl border border-sand bg-white p-3">
                <strong className="text-teal-dark">{b.bookingCode}</strong> - {b.tourName} ({b.status})
              </li>
            ))}
            {bookings.length === 0 && (
              <li className="text-ink/65">{vi ? 'Chưa có đơn đặt chỗ.' : 'No bookings yet.'}</li>
            )}
          </ul>
        </div>

        <div className="mt-6">
          <h4 className="text-sm font-bold uppercase tracking-wide text-ink/75">
            {vi ? 'Ghi chú chăm sóc khách hàng' : 'Customer care notes'}
          </h4>
          <form
            className="mt-2.5 space-y-2.5"
            onSubmit={async e => {
              e.preventDefault()
              if (!summary.trim()) return
              const res = await addCustomerInteraction(customer.id, channel, summary.trim())
              if (!res.ok) return flash(vi ? `Lỗi: ${res.error}` : `Error: ${res.error}`)
              setSummary('')
              const d = await fetchCustomerDetail(customer.id)
              if (d.ok && d.data) setInteractions(d.data.interactions)
              flash(vi ? 'Đã lưu ghi chú chăm sóc.' : 'Note saved.')
            }}
          >
            <SelectField className={fieldCls} value={channel} onChange={e => setChannel(e.target.value as CustomerInteraction['channel'])}>
              <option value="whatsapp">WhatsApp</option>
              <option value="phone">{vi ? 'Điện thoại' : 'Phone'}</option>
              <option value="email">Email</option>
              <option value="note">{vi ? 'Ghi chú nội bộ' : 'Internal note'}</option>
            </SelectField>
            <textarea
              rows={2}
              className={fieldCls}
              placeholder={vi ? 'Nội dung trao đổi...' : 'Summary of conversation...'}
              value={summary}
              onChange={e => setSummary(e.target.value)}
            />
            <button type="submit" className={btnPrimary}>
              {vi ? 'Lưu ghi chú' : 'Save note'}
            </button>
          </form>
          <ul className="mt-3 space-y-2 text-sm">
            {interactions.map(it => (
              <li key={it.id} className="rounded-xl border border-sand bg-white p-3">
                <span className="font-bold uppercase text-teal-dark">{it.channel}</span> - {it.createdAt}
                <p className="mt-1 text-ink/85">{it.summary}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-sand pt-4">
          <h4 className="text-sm font-bold uppercase tracking-wide text-ink/75">
            {vi ? 'Gộp hồ sơ trùng lặp' : 'Merge duplicate profile'}
          </h4>
          <div className="mt-2.5 flex gap-2">
            <SelectField wrapperClassName="flex-1" className={`${fieldCls} mt-0`} value={dupId} onChange={e => setDupId(e.target.value)}>
              <option value="">{vi ? 'Chọn hồ sơ trùng để gộp' : 'Select duplicate profile'}</option>
              {allCustomers.filter(c => c.id !== customer.id).map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
              ))}
            </SelectField>
            <button
              type="button"
              disabled={!dupId}
              onClick={() => {
                if (!dupId) return
                setConfirmMerge(true)
              }}
              className={`${btnAmber} shrink-0`}
            >
              {vi ? 'Gộp' : 'Merge'}
            </button>
          </div>
        </div>
        <ConfirmModal
          open={confirmMerge}
          title={vi ? 'Gộp hồ sơ trùng lặp' : 'Merge duplicate profile'}
          message={
            vi
              ? 'Gộp toàn bộ đơn đặt chỗ và ghi chú của hồ sơ đã chọn vào khách này?'
              : 'Merge all bookings and notes from the selected profile into this customer?'
          }
          confirmLabel={vi ? 'Gộp hồ sơ' : 'Merge'}
          cancelLabel={vi ? 'Hủy' : 'Cancel'}
          variant="warning"
          onCancel={() => setConfirmMerge(false)}
          onConfirm={async () => {
            if (!dupId) return
            setConfirmMerge(false)
            const res = await mergeCustomers(customer.id, dupId)
            if (!res.ok) return flash(vi ? `Lỗi gộp: ${res.error}` : `Merge failed: ${res.error}`)
            flash(vi ? 'Đã gộp hồ sơ khách hàng.' : 'Customer profiles merged.')
            onReload()
            onClose()
          }}
        />
      </div>
    </div>
  )
}
