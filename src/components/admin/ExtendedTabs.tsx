import { FormEvent, useState } from 'react'
import type { DestinationRegion } from '../../data/destinations'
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

const fieldCls =
  'mt-1 block min-h-[2.3rem] w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-xs sm:text-sm text-ink focus:border-teal focus:outline-none'

/* ------------------- REPORTS TAB ------------------- */
export function ReportsTab({ reports }: { reports: ReportsData | null }) {
  if (!reports) {
    return (
      <div className="rounded-2xl border border-sand bg-white p-6 text-sm text-ink/70">
        Chưa tải được báo cáo từ máy chủ D1.
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Tổng doanh thu (USD)', value: `$${reports.revenueUsd.toLocaleString()}` },
          { label: 'Tổng chi phí (USD)', value: `$${reports.expensesUsd.toLocaleString()}` },
          { label: 'Lợi nhuận ròng (USD)', value: `$${reports.profitUsd.toLocaleString()}` },
          { label: 'Tỷ lệ chuyển đổi', value: `${reports.conversionRate}%` },
          { label: 'Tỷ lệ hủy', value: `${reports.cancelRate}%` },
          { label: 'Khách quay lại', value: `${reports.returnCustomerRate}%` },
          { label: 'Giá trị đơn TB', value: `$${reports.avgBookingValueUsd}` },
          { label: 'Tổng booking', value: String(reports.totalBookings) },
        ].map(card => (
          <div key={card.label} className="rounded-2xl border border-sand bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-ink/60">{card.label}</p>
            <p className="mt-1 font-serif text-2xl font-bold text-teal-dark">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-sand bg-white p-5">
          <h3 className="font-serif text-lg font-bold text-ink">Nguồn khách hàng</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sand text-ink/60">
                <tr>
                  <th className="py-2">Nguồn</th>
                  <th className="py-2 text-right">Số booking</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {reports.sourceBreakdown.map(row => (
                  <tr key={row.source}>
                    <td className="py-2 font-medium">{row.source}</td>
                    <td className="py-2 text-right font-bold">{row.count}</td>
                  </tr>
                ))}
                {reports.sourceBreakdown.length === 0 && (
                  <tr>
                    <td colSpan={2} className="py-4 text-center text-ink/60">Chưa có dữ liệu.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-sand bg-white p-5">
          <h3 className="font-serif text-lg font-bold text-ink">Hiệu suất nhân viên</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-sand text-ink/60">
                <tr>
                  <th className="py-2">Nhân viên</th>
                  <th className="py-2 text-right">Đơn</th>
                  <th className="py-2 text-right">Chốt</th>
                  <th className="py-2 text-right">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand">
                {reports.staffPerformance.map(row => (
                  <tr key={row.staff}>
                    <td className="py-2 font-medium">{row.staff}</td>
                    <td className="py-2 text-right">{row.bookings}</td>
                    <td className="py-2 text-right">{row.confirmed}</td>
                    <td className="py-2 text-right font-bold text-teal-dark">${row.revenue.toLocaleString()}</td>
                  </tr>
                ))}
                {reports.staffPerformance.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-ink/60">Chưa có dữ liệu.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-sand bg-white p-5">
        <h3 className="font-serif text-lg font-bold text-ink">Chuỗi theo tháng</h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-sand text-ink/60">
              <tr>
                <th className="py-2">Tháng</th>
                <th className="py-2 text-right">Booking</th>
                <th className="py-2 text-right">Doanh thu (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand">
              {reports.monthlySeries.map(row => (
                <tr key={row.month}>
                  <td className="py-2 font-medium">{row.month}</td>
                  <td className="py-2 text-right">{row.bookings}</td>
                  <td className="py-2 text-right font-bold">${row.revenue.toLocaleString()}</td>
                </tr>
              ))}
              {reports.monthlySeries.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-ink/60">Chưa có dữ liệu.</td>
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
  const [editing, setEditing] = useState<(Partial<DestinationRegion> & { nameEn: string; published?: boolean; sortOrder?: number }) | null>(null)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = await saveAdminDestination(editing)
    if (!res.ok) {
      flash(`Lỗi lưu điểm đến: ${res.error || 'Thất bại'}`)
      return
    }
    setEditing(null)
    flash('Đã lưu điểm đến vào D1.')
    onReload()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl font-bold text-ink">Điểm đến miền Trung ({items.length})</h2>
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
          className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white hover:bg-teal-dark"
        >
          + Thêm điểm đến
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="grid gap-3 rounded-2xl border border-teal/40 bg-white p-5 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Tên tiếng Anh *
            <input required className={fieldCls} value={editing.nameEn} onChange={e => setEditing({ ...editing, nameEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Tên tiếng Việt
            <input className={fieldCls} value={editing.nameVi || ''} onChange={e => setEditing({ ...editing, nameVi: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Mô tả ngắn EN
            <input className={fieldCls} value={editing.subtitleEn || ''} onChange={e => setEditing({ ...editing, subtitleEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Mô tả ngắn VI
            <input className={fieldCls} value={editing.subtitleVi || ''} onChange={e => setEditing({ ...editing, subtitleVi: e.target.value })} />
          </label>
          <label className="text-xs font-medium sm:col-span-2">
            Tóm tắt EN
            <textarea rows={2} className={fieldCls} value={editing.descriptionEn || ''} onChange={e => setEditing({ ...editing, descriptionEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium sm:col-span-2">
            Tóm tắt VI
            <textarea rows={2} className={fieldCls} value={editing.descriptionVi || ''} onChange={e => setEditing({ ...editing, descriptionVi: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            URL ảnh
            <input className={fieldCls} value={editing.image || ''} onChange={e => setEditing({ ...editing, image: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Slug tour liên kết
            <input className={fieldCls} value={editing.relatedTourSlug || ''} onChange={e => setEditing({ ...editing, relatedTourSlug: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
            <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
            Hiển thị trên website
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white">Lưu</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-4 py-2 text-xs">Hủy</button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {items.map(dest => (
          <div key={dest.id} className="flex gap-3 rounded-2xl border border-sand bg-white p-4">
            <img src={dest.image} alt={dest.nameVi || dest.nameEn} className="h-20 w-24 shrink-0 rounded-xl object-cover bg-sand" />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-base font-bold text-ink">{dest.nameVi || dest.nameEn}</p>
              <p className="text-xs text-ink/60">{dest.nameEn} - {dest.published === false ? 'Ẩn' : 'Hiển thị'}</p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setEditing(dest)} className="text-xs font-semibold text-teal hover:underline">Sửa</button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Xóa điểm đến "${dest.nameVi || dest.nameEn}"?`)) return
                    const res = await deleteAdminDestination(dest.id)
                    if (!res.ok) return flash(`Lỗi xóa: ${res.error}`)
                    flash('Đã xóa điểm đến.')
                    onReload()
                  }}
                  className="text-xs font-semibold text-red-700 hover:underline"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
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
  const [editing, setEditing] = useState<(Partial<BlogPost> & { titleEn: string }) | null>(null)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = await saveAdminBlog(editing)
    if (!res.ok) return flash(`Lỗi lưu bài viết: ${res.error}`)
    setEditing(null)
    flash('Đã lưu bài viết cẩm nang vào D1.')
    onReload()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl font-bold text-ink">Cẩm nang du lịch / Blog ({items.length})</h2>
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
          className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white"
        >
          + Viết bài mới
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="grid gap-3 rounded-2xl border border-teal/40 bg-white p-5 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Tiêu đề EN *
            <input required className={fieldCls} value={editing.titleEn} onChange={e => setEditing({ ...editing, titleEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Tiêu đề VI
            <input className={fieldCls} value={editing.titleVi || ''} onChange={e => setEditing({ ...editing, titleVi: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Slug (để trống tự tạo)
            <input className={fieldCls} value={editing.slug || ''} onChange={e => setEditing({ ...editing, slug: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Ảnh bìa URL
            <input className={fieldCls} value={editing.coverImage || ''} onChange={e => setEditing({ ...editing, coverImage: e.target.value })} />
          </label>
          <label className="text-xs font-medium sm:col-span-2">
            Tóm tắt EN
            <textarea rows={2} className={fieldCls} value={editing.excerptEn || ''} onChange={e => setEditing({ ...editing, excerptEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium sm:col-span-2">
            Tóm tắt VI
            <textarea rows={2} className={fieldCls} value={editing.excerptVi || ''} onChange={e => setEditing({ ...editing, excerptVi: e.target.value })} />
          </label>
          <label className="text-xs font-medium sm:col-span-2">
            Nội dung EN
            <textarea rows={5} className={fieldCls} value={editing.contentEn || ''} onChange={e => setEditing({ ...editing, contentEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium sm:col-span-2">
            Nội dung VI
            <textarea rows={5} className={fieldCls} value={editing.contentVi || ''} onChange={e => setEditing({ ...editing, contentVi: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
            <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
            Xuất bản công khai
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white">Lưu bài viết</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-4 py-2 text-xs">Hủy</button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="border-b border-sand bg-ivory text-ink/65">
            <tr>
              <th className="px-4 py-3">Tiêu đề</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {items.map(post => (
              <tr key={post.id}>
                <td className="px-4 py-3 font-semibold">{post.titleVi || post.titleEn}</td>
                <td className="px-4 py-3 text-ink/60">/blog/{post.slug}</td>
                <td className="px-4 py-3">{post.published ? 'Đã xuất bản' : 'Nháp'}</td>
                <td className="px-4 py-3 text-right space-x-3">
                  <button type="button" onClick={() => setEditing(post)} className="font-semibold text-teal hover:underline">Sửa</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm('Xóa bài viết này?')) return
                      const res = await deleteAdminBlog(post.id)
                      if (!res.ok) return flash(`Lỗi xóa: ${res.error}`)
                      flash('Đã xóa bài viết.')
                      onReload()
                    }}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-ink/60">Chưa có bài viết nào.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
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
  const [editing, setEditing] = useState<(Partial<PressMediaItem> & { outlet: string }) | null>(null)

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const res = await saveAdminPressMedia(editing)
    if (!res.ok) return flash(`Lỗi lưu: ${res.error}`)
    setEditing(null)
    flash('Đã lưu mục báo chí / truyền thông.')
    onReload()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl font-bold text-ink">Báo chí &amp; Truyền thông ({items.length})</h2>
        <button
          type="button"
          onClick={() => setEditing({ outlet: '', titleEn: '', titleVi: '', url: '', published: true })}
          className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white"
        >
          + Thêm mục
        </button>
      </div>
      {editing && (
        <form onSubmit={handleSave} className="grid gap-3 rounded-2xl border border-teal/40 bg-white p-5 sm:grid-cols-2">
          <label className="text-xs font-medium">
            Đơn vị / Kênh *
            <input required className={fieldCls} value={editing.outlet} onChange={e => setEditing({ ...editing, outlet: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Link bài viết
            <input className={fieldCls} value={editing.url || ''} onChange={e => setEditing({ ...editing, url: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Tiêu đề EN
            <input className={fieldCls} value={editing.titleEn || ''} onChange={e => setEditing({ ...editing, titleEn: e.target.value })} />
          </label>
          <label className="text-xs font-medium">
            Tiêu đề VI
            <input className={fieldCls} value={editing.titleVi || ''} onChange={e => setEditing({ ...editing, titleVi: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
            <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
            Hiển thị công khai
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white">Lưu</button>
            <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-4 py-2 text-xs">Hủy</button>
          </div>
        </form>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(it => (
          <div key={it.id} className="rounded-2xl border border-sand bg-white p-4 text-xs">
            <p className="font-bold text-teal-dark">{it.outlet}</p>
            <p className="mt-1 font-medium text-ink">{it.titleVi || it.titleEn}</p>
            {it.url && <p className="mt-1 truncate text-ink/55">{it.url}</p>}
            <div className="mt-2 flex gap-3">
              <button type="button" onClick={() => setEditing(it)} className="font-semibold text-teal hover:underline">Sửa</button>
              <button
                type="button"
                onClick={async () => {
                  if (!window.confirm('Xóa mục này?')) return
                  const res = await deleteAdminPressMedia(it.id)
                  if (!res.ok) return flash(`Lỗi xóa: ${res.error}`)
                  flash('Đã xóa.')
                  onReload()
                }}
                className="font-semibold text-red-700 hover:underline"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-ink/65">Chưa có mục báo chí nào.</p>}
      </div>
    </div>
  )
}

/* ------------------- MEDIA LIBRARY (IMAGEKIT) ------------------- */
export function MediaLibraryTab({
  items,
  onReload,
  flash,
}: {
  items: MediaAssetItem[]
  onReload: () => void
  flash: (msg: string) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [altVi, setAltVi] = useState('')
  const [altEn, setAltEn] = useState('')

  const handleUpload = async (file: File | null) => {
    if (!file) return
    setUploading(true)
    const res = await uploadAdminMedia(file, { altVi, altEn, category: 'general' })
    setUploading(false)
    if (!res.ok) return flash(`Tải ảnh thất bại: ${res.error}`)
    setAltVi('')
    setAltEn('')
    flash('Đã tải ảnh lên ImageKit thành công.')
    onReload()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-2xl font-bold text-ink">Thư viện ảnh (ImageKit - {items.length})</h2>
        <span className="rounded-full border border-teal/25 bg-white px-3 py-1 text-xs font-semibold text-teal-dark">
          Lưu trữ CDN ImageKit
        </span>
      </div>
      <div className="grid gap-3 rounded-2xl border border-sand bg-white p-4 sm:grid-cols-3 sm:items-end">
        <label className="text-xs font-medium">
          Alt text VI
          <input className={fieldCls} value={altVi} onChange={e => setAltVi(e.target.value)} />
        </label>
        <label className="text-xs font-medium">
          Alt text EN
          <input className={fieldCls} value={altEn} onChange={e => setAltEn(e.target.value)} />
        </label>
        <label className="block cursor-pointer rounded-full bg-teal px-4 py-2 text-center text-xs font-bold text-white hover:bg-teal-dark">
          {uploading ? 'Đang tải...' : 'Chọn ảnh tải lên ImageKit'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            disabled={uploading}
            onChange={e => {
              handleUpload(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(asset => (
          <div key={asset.id} className="overflow-hidden rounded-2xl border border-sand bg-white">
            <img src={asset.url} alt={asset.altVi || asset.altEn || asset.key} className="aspect-[4/3] w-full bg-sand object-cover" />
            <div className="p-3 text-xs">
              <p className="truncate font-semibold text-ink">{asset.altVi || asset.key}</p>
              <p className="text-[11px] text-ink/55">{Math.round(asset.sizeBytes / 1024)} KB - {asset.contentType}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(asset.url)
                    flash('Đã chép URL ảnh ImageKit.')
                  }}
                  className="font-semibold text-teal hover:underline"
                >
                  Chép URL
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const next = window.prompt('Nhập Alt text tiếng Việt mới:', asset.altVi || '')
                    if (next === null) return
                    const res = await updateAdminMediaMeta(asset.id, { altVi: next })
                    if (!res.ok) return flash(`Lỗi cập nhật: ${res.error}`)
                    onReload()
                  }}
                  className="font-semibold text-ink/70 hover:underline"
                >
                  Sửa alt
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Xóa ảnh này khỏi ImageKit?')) return
                    const res = await deleteAdminMedia(asset.id)
                    if (!res.ok) return flash(`Không thể xóa: ${res.error}`)
                    flash('Đã xóa ảnh khỏi ImageKit.')
                    onReload()
                  }}
                  className="font-semibold text-red-700 hover:underline"
                >
                  Xóa
                </button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-sm text-ink/65">Chưa có ảnh tải lên trong ImageKit.</p>}
      </div>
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
  const [driverForm, setDriverForm] = useState({ name: '', phone: '', languages: 'VI' })
  const [guideForm, setGuideForm] = useState({ name: '', phone: '', languages: 'EN, VI' })
  const [fleetForm, setFleetForm] = useState({ plateNumber: '', model: '', seats: 4 })
  const [dispatchForm, setDispatchForm] = useState({
    bookingId: '',
    serviceDate: new Date().toISOString().slice(0, 10),
    fleetUnitId: '',
    driverId: '',
    guideId: '',
    notes: '',
  })

  return (
    <div className="space-y-6">
      <h2 className="font-serif text-2xl font-bold text-ink">Điều phối xe, Tài xế &amp; Hướng dẫn viên</h2>

      <form
        onSubmit={async e => {
          e.preventDefault()
          if (!dispatchForm.bookingId) return flash('Vui lòng chọn booking.')
          const res = await saveAdminDispatch({
            bookingId: dispatchForm.bookingId,
            serviceDate: dispatchForm.serviceDate,
            fleetUnitId: dispatchForm.fleetUnitId || null,
            driverId: dispatchForm.driverId || null,
            guideId: dispatchForm.guideId || null,
            notes: dispatchForm.notes || null,
            status: 'scheduled',
          })
          if (!res.ok) return flash(`Lỗi điều phối: ${res.error}`)
          const warn = res.data?.warnings?.length ? ` (Cảnh báo trùng lịch: ${res.data.warnings.join('; ')})` : ''
          flash(`Đã lưu lịch điều phối${warn}`)
          onReload()
        }}
        className="grid gap-3 rounded-2xl border border-sand bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <label className="text-xs font-medium">
          Booking *
          <select className={fieldCls} value={dispatchForm.bookingId} onChange={e => setDispatchForm({ ...dispatchForm, bookingId: e.target.value })}>
            <option value="">-- Chọn booking --</option>
            {bookings.map(b => (
              <option key={b.id} value={b.id}>{b.bookingCode} - {b.customerName}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium">
          Ngày chạy *
          <input type="date" className={fieldCls} value={dispatchForm.serviceDate} onChange={e => setDispatchForm({ ...dispatchForm, serviceDate: e.target.value })} />
        </label>
        <label className="text-xs font-medium">
          Xe (biển số)
          <select className={fieldCls} value={dispatchForm.fleetUnitId} onChange={e => setDispatchForm({ ...dispatchForm, fleetUnitId: e.target.value })}>
            <option value="">-- Chưa chọn --</option>
            {fleetUnits.map(u => <option key={u.id} value={u.id}>{u.plateNumber} ({u.model})</option>)}
          </select>
        </label>
        <label className="text-xs font-medium">
          Tài xế
          <select className={fieldCls} value={dispatchForm.driverId} onChange={e => setDispatchForm({ ...dispatchForm, driverId: e.target.value })}>
            <option value="">-- Chưa chọn --</option>
            {drivers.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium">
          Hướng dẫn viên
          <select className={fieldCls} value={dispatchForm.guideId} onChange={e => setDispatchForm({ ...dispatchForm, guideId: e.target.value })}>
            <option value="">-- Không cần --</option>
            {guides.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className="w-full rounded-full bg-teal px-4 py-2 text-xs font-bold text-white hover:bg-teal-dark">
            + Giao lịch điều phối
          </button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-sand bg-white">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-sand bg-ivory text-ink/65">
            <tr>
              <th className="px-4 py-3">Ngày</th>
              <th className="px-4 py-3">Booking</th>
              <th className="px-4 py-3">Xe</th>
              <th className="px-4 py-3">Tài xế</th>
              <th className="px-4 py-3">HDV</th>
              <th className="px-4 py-3 text-right">Xóa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand">
            {assignments.map(a => (
              <tr key={a.id}>
                <td className="px-4 py-2.5 font-semibold">{a.serviceDate}</td>
                <td className="px-4 py-2.5">{a.bookingCode || a.bookingId}</td>
                <td className="px-4 py-2.5">{a.plateNumber || '-'}</td>
                <td className="px-4 py-2.5">{a.driverName || '-'}</td>
                <td className="px-4 py-2.5">{a.guideName || '-'}</td>
                <td className="px-4 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await deleteAdminDispatch(a.id)
                      if (!res.ok) return flash(`Lỗi xóa: ${res.error}`)
                      onReload()
                    }}
                    className="font-semibold text-red-700 hover:underline"
                  >
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
            {assignments.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-5 text-center text-ink/60">Chưa có lịch điều phối.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-sand bg-white p-4">
          <h3 className="font-serif text-base font-bold">Tài xế ({drivers.length})</h3>
          <form
            className="mt-2 space-y-2"
            onSubmit={async e => {
              e.preventDefault()
              const res = await saveAdminDriver(driverForm)
              if (!res.ok) return flash(`Lỗi: ${res.error}`)
              setDriverForm({ name: '', phone: '', languages: 'VI' })
              onReload()
            }}
          >
            <input required placeholder="Họ tên" className={fieldCls} value={driverForm.name} onChange={e => setDriverForm({ ...driverForm, name: e.target.value })} />
            <input required placeholder="Số điện thoại" className={fieldCls} value={driverForm.phone} onChange={e => setDriverForm({ ...driverForm, phone: e.target.value })} />
            <button type="submit" className="w-full rounded-full bg-teal px-3 py-1.5 text-xs font-bold text-white">+ Thêm tài xế</button>
          </form>
          <ul className="mt-3 divide-y divide-sand text-xs">
            {drivers.map(d => (
              <li key={d.id} className="flex justify-between py-2">
                <span><strong>{d.name}</strong> - {d.phone}</span>
                <button type="button" onClick={async () => { await deleteAdminDriver(d.id); onReload() }} className="text-red-700 hover:underline">Xóa</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-sand bg-white p-4">
          <h3 className="font-serif text-base font-bold">Hướng dẫn viên ({guides.length})</h3>
          <form
            className="mt-2 space-y-2"
            onSubmit={async e => {
              e.preventDefault()
              const res = await saveAdminGuide(guideForm)
              if (!res.ok) return flash(`Lỗi: ${res.error}`)
              setGuideForm({ name: '', phone: '', languages: 'EN, VI' })
              onReload()
            }}
          >
            <input required placeholder="Họ tên" className={fieldCls} value={guideForm.name} onChange={e => setGuideForm({ ...guideForm, name: e.target.value })} />
            <input required placeholder="Số điện thoại" className={fieldCls} value={guideForm.phone} onChange={e => setGuideForm({ ...guideForm, phone: e.target.value })} />
            <button type="submit" className="w-full rounded-full bg-teal px-3 py-1.5 text-xs font-bold text-white">+ Thêm HDV</button>
          </form>
          <ul className="mt-3 divide-y divide-sand text-xs">
            {guides.map(g => (
              <li key={g.id} className="flex justify-between py-2">
                <span><strong>{g.name}</strong> - {g.phone}</span>
                <button type="button" onClick={async () => { await deleteAdminGuide(g.id); onReload() }} className="text-red-700 hover:underline">Xóa</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-sand bg-white p-4">
          <h3 className="font-serif text-base font-bold">Đội xe ({fleetUnits.length})</h3>
          <form
            className="mt-2 space-y-2"
            onSubmit={async e => {
              e.preventDefault()
              const res = await saveAdminFleetUnit(fleetForm)
              if (!res.ok) return flash(`Lỗi: ${res.error}`)
              setFleetForm({ plateNumber: '', model: '', seats: 4 })
              onReload()
            }}
          >
            <input required placeholder="Biển số (43A-...)" className={fieldCls} value={fleetForm.plateNumber} onChange={e => setFleetForm({ ...fleetForm, plateNumber: e.target.value })} />
            <input required placeholder="Dòng xe (Innova, Transit...)" className={fieldCls} value={fleetForm.model} onChange={e => setFleetForm({ ...fleetForm, model: e.target.value })} />
            <input type="number" min={4} max={45} className={fieldCls} value={fleetForm.seats} onChange={e => setFleetForm({ ...fleetForm, seats: Number(e.target.value) || 4 })} />
            <button type="submit" className="w-full rounded-full bg-teal px-3 py-1.5 text-xs font-bold text-white">+ Thêm xe</button>
          </form>
          <ul className="mt-3 divide-y divide-sand text-xs">
            {fleetUnits.map(u => (
              <li key={u.id} className="flex justify-between py-2">
                <span><strong>{u.plateNumber}</strong> - {u.model} ({u.seats}c)</span>
                <button type="button" onClick={async () => { await deleteAdminFleetUnit(u.id); onReload() }} className="text-red-700 hover:underline">Xóa</button>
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
  const [payForm, setPayForm] = useState({ bookingId: '', amountUsd: 0, paymentType: 'deposit' as PaymentRecord['paymentType'], method: 'bank_transfer' as PaymentRecord['method'] })
  const [expForm, setExpForm] = useState({ category: 'fuel' as ExpenseRecord['category'], amountUsd: 0, description: '', incurredDate: new Date().toISOString().slice(0, 10) })

  return (
    <div className="space-y-5">
      <h2 className="font-serif text-2xl font-bold text-ink">Tài chính: Thu tiền, Chi phí &amp; Lợi nhuận</h2>
      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: 'Doanh thu ghi nhận', val: `$${summary.recognizedRevenueUsd.toLocaleString()}` },
            { label: 'Đã thu thực tế', val: `$${summary.collectedUsd.toLocaleString()}` },
            { label: 'Còn phải thu', val: `$${summary.outstandingUsd.toLocaleString()}` },
            { label: 'Đã hoàn tiền', val: `$${summary.refundedUsd.toLocaleString()}` },
            { label: 'Tổng chi phí', val: `$${summary.totalExpensesUsd.toLocaleString()}` },
            { label: 'Lợi nhuận ròng', val: `$${summary.netProfitUsd.toLocaleString()}` },
          ].map(c => (
            <div key={c.label} className="rounded-2xl border border-sand bg-white p-4">
              <p className="text-xs text-ink/60">{c.label}</p>
              <p className="mt-1 font-serif text-2xl font-bold text-teal-dark">{c.val}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-sand bg-white p-5">
          <h3 className="font-serif text-lg font-bold">Ghi nhận thanh toán</h3>
          <form
            className="mt-3 grid gap-2 sm:grid-cols-2"
            onSubmit={async e => {
              e.preventDefault()
              if (!payForm.bookingId || payForm.amountUsd <= 0) return flash('Chọn booking và nhập số tiền > 0.')
              const res = await createAdminPayment({
                bookingId: payForm.bookingId,
                amountUsd: payForm.amountUsd,
                currency: 'USD',
                paymentType: payForm.paymentType,
                method: payForm.method,
                status: 'paid',
                paidAt: new Date().toISOString().slice(0, 10),
              })
              if (!res.ok) return flash(`Lỗi: ${res.error}`)
              setPayForm({ ...payForm, amountUsd: 0 })
              onReload()
            }}
          >
            <select className={`${fieldCls} sm:col-span-2`} value={payForm.bookingId} onChange={e => setPayForm({ ...payForm, bookingId: e.target.value })}>
              <option value="">-- Chọn booking --</option>
              {bookings.map(b => <option key={b.id} value={b.id}>{b.bookingCode} - {b.customerName}</option>)}
            </select>
            <input type="number" step="0.01" min={0} placeholder="Số tiền USD" className={fieldCls} value={payForm.amountUsd || ''} onChange={e => setPayForm({ ...payForm, amountUsd: Number(e.target.value) || 0 })} />
            <select className={fieldCls} value={payForm.paymentType} onChange={e => setPayForm({ ...payForm, paymentType: e.target.value as PaymentRecord['paymentType'] })}>
              <option value="deposit">Đặt cọc</option>
              <option value="final">Thanh toán cuối</option>
              <option value="installment">Trả từng phần</option>
              <option value="refund">Hoàn tiền</option>
            </select>
            <button type="submit" className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white sm:col-span-2">+ Lưu khoản thu/hoàn</button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-xs">
            {payments.map(p => (
              <li key={p.id} className="flex justify-between py-2">
                <span><strong>{p.bookingCode || p.bookingId}</strong> - {p.paymentType} - ${p.amountUsd}</span>
                <button type="button" onClick={async () => { await deleteAdminPayment(p.id); onReload() }} className="text-red-700 hover:underline">Xóa</button>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-sand bg-white p-5">
          <h3 className="font-serif text-lg font-bold">Ghi nhận chi phí</h3>
          <form
            className="mt-3 grid gap-2 sm:grid-cols-2"
            onSubmit={async e => {
              e.preventDefault()
              if (expForm.amountUsd <= 0 || !expForm.description.trim()) return flash('Nhập mô tả và số tiền > 0.')
              const res = await createAdminExpense(expForm)
              if (!res.ok) return flash(`Lỗi: ${res.error}`)
              setExpForm({ ...expForm, amountUsd: 0, description: '' })
              onReload()
            }}
          >
            <input required placeholder="Mô tả chi phí" className={`${fieldCls} sm:col-span-2`} value={expForm.description} onChange={e => setExpForm({ ...expForm, description: e.target.value })} />
            <input type="number" step="0.01" min={0} placeholder="Số tiền USD" className={fieldCls} value={expForm.amountUsd || ''} onChange={e => setExpForm({ ...expForm, amountUsd: Number(e.target.value) || 0 })} />
            <input type="date" className={fieldCls} value={expForm.incurredDate} onChange={e => setExpForm({ ...expForm, incurredDate: e.target.value })} />
            <button type="submit" className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink sm:col-span-2">+ Lưu chi phí</button>
          </form>
          <ul className="mt-4 divide-y divide-sand text-xs">
            {expenses.map(ex => (
              <li key={ex.id} className="flex justify-between py-2">
                <span><strong>{ex.description}</strong> ({ex.incurredDate}) - ${ex.amountUsd}</span>
                <button type="button" onClick={async () => { await deleteAdminExpense(ex.id); onReload() }} className="text-red-700 hover:underline">Xóa</button>
              </li>
            ))}
          </ul>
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
  const [interactions, setInteractions] = useState<CustomerInteraction[]>([])
  const [bookings, setBookings] = useState<{ id: string; bookingCode: string; tourName: string; status: string }[]>([])
  const [loaded, setLoaded] = useState(false)
  const [channel, setChannel] = useState<CustomerInteraction['channel']>('whatsapp')
  const [summary, setSummary] = useState('')
  const [dupId, setDupId] = useState('')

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
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/50" onClick={onClose}>
      <div className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-ivory p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-sand pb-3">
          <div>
            <h3 className="font-serif text-xl font-bold text-teal-dark">{customer.name}</h3>
            <p className="text-xs text-ink/65">{customer.phone} - {customer.email || '-'}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-sand px-3 py-1 text-sm">×</button>
        </div>

        <div className="mt-4">
          <h4 className="text-xs font-bold uppercase tracking-wide text-ink/65">Lịch sử booking ({bookings.length})</h4>
          <ul className="mt-2 space-y-1.5 text-xs">
            {bookings.map(b => (
              <li key={b.id} className="rounded-lg bg-white p-2.5 border border-sand">
                <strong>{b.bookingCode}</strong> - {b.tourName} ({b.status})
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5">
          <h4 className="text-xs font-bold uppercase tracking-wide text-ink/65">Ghi chú chăm sóc khách</h4>
          <form
            className="mt-2 space-y-2"
            onSubmit={async e => {
              e.preventDefault()
              if (!summary.trim()) return
              const res = await addCustomerInteraction(customer.id, channel, summary.trim())
              if (!res.ok) return flash(`Lỗi: ${res.error}`)
              setSummary('')
              const d = await fetchCustomerDetail(customer.id)
              if (d.ok && d.data) setInteractions(d.data.interactions)
              flash('Đã lưu ghi chú chăm sóc.')
            }}
          >
            <select className={fieldCls} value={channel} onChange={e => setChannel(e.target.value as CustomerInteraction['channel'])}>
              <option value="whatsapp">WhatsApp</option>
              <option value="phone">Điện thoại</option>
              <option value="email">Email</option>
              <option value="note">Ghi chú nội bộ</option>
            </select>
            <textarea rows={2} className={fieldCls} placeholder="Nội dung trao đổi..." value={summary} onChange={e => setSummary(e.target.value)} />
            <button type="submit" className="rounded-full bg-teal px-4 py-1.5 text-xs font-bold text-white">+ Lưu ghi chú</button>
          </form>
          <ul className="mt-3 space-y-2 text-xs">
            {interactions.map(it => (
              <li key={it.id} className="rounded-lg border border-sand bg-white p-2.5">
                <span className="font-bold uppercase text-teal-dark">{it.channel}</span> - {it.createdAt}
                <p className="mt-1">{it.summary}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 border-t border-sand pt-4">
          <h4 className="text-xs font-bold uppercase tracking-wide text-ink/65">Gộp hồ sơ trùng lặp</h4>
          <div className="mt-2 flex gap-2">
            <select className={fieldCls} value={dupId} onChange={e => setDupId(e.target.value)}>
              <option value="">-- Chọn hồ sơ trùng để gộp vào đây --</option>
              {allCustomers.filter(c => c.id !== customer.id).map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!dupId}
              onClick={async () => {
                if (!dupId || !window.confirm('Gộp toàn bộ booking và ghi chú của hồ sơ đã chọn vào khách này?')) return
                const res = await mergeCustomers(customer.id, dupId)
                if (!res.ok) return flash(`Lỗi gộp: ${res.error}`)
                flash('Đã gộp hồ sơ khách hàng.')
                onReload()
                onClose()
              }}
              className="shrink-0 rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink disabled:opacity-50"
            >
              Gộp
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
