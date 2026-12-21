import { FormEvent, useState } from 'react'
import { FaqItem } from '../../data/faqs'
import { Review } from '../../data/reviews'
import { categories, Category, categoryLabelsVi, Tour } from '../../data/tours'
import { Vehicle } from '../../data/vehicles'
import { useI18n } from '../../lib/i18n'
import { translateText } from '../../lib/translate'
import PriceDisplay from '../PriceDisplay'
import { MediaPickerModal } from './MediaPickerModal'
import { Pagination, usePagination } from './Pagination'

const fieldCls =
  'mt-1 block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory/70 px-3.5 py-2 text-sm text-ink focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/15'

/* ------------------- TOURS CMS ------------------- */
export function ToursManager({
  tours,
  onSave,
  onDelete,
}: {
  tours: Tour[]
  onSave: (tour: Tour) => void
  onDelete: (id: string) => void
}) {
  const { lang } = useI18n()
  const [editing, setEditing] = useState<Tour | null>(null)
  const [showPicker, setShowPicker] = useState(false)
  const [stopsText, setStopsText] = useState('')
  const [includedEnText, setIncludedEnText] = useState('')
  const [includedViText, setIncludedViText] = useState('')
  const [excludedEnText, setExcludedEnText] = useState('')
  const [excludedViText, setExcludedViText] = useState('')
  const pager = usePagination(tours, 6)

  const openEdit = (t: Tour) => {
    setEditing({ ...t })
    setStopsText(t.stops.join('\n'))
    setIncludedEnText(t.included.join('\n'))
    setIncludedViText(t.includedVi.join('\n'))
    setExcludedEnText(t.excluded.join('\n'))
    setExcludedViText(t.excludedVi.join('\n'))
  }

  const openNew = () => {
    const id = `tour-${Date.now().toString(36)}`
    openEdit({
      id,
      slug: id,
      name: 'New Private Tour',
      nameVi: 'Tour riêng mới',
      category: 'City Tours',
      pricing: { mode: 'contact', unit: 'per_person', needsConfirmation: true },
      duration: 'Full day',
      durationVi: '1 ngày',
      departureTime: '08:00 (flexible)',
      departureTimeVi: '08:00 (linh hoạt)',
      groupSize: '1-16 guests',
      groupSizeVi: '1-16 khách',
      vehicle: 'Private 4, 7, 9, or 16-seat car',
      vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
      pickup: 'Hotel in Da Nang or Hoi An',
      pickupVi: 'Khách sạn tại Đà Nẵng hoặc Hội An',
      summary: 'Customizable private tour in Central Vietnam.',
      summaryVi: 'Hành trình riêng linh hoạt tại miền Trung Việt Nam.',
      description: 'Private tour tailored to your schedule.',
      descriptionVi: 'Tour riêng được thiết kế theo lịch trình của bạn.',
      image: '/images/danang-city.webp',
      imageAlt: 'DAD Explore private tour in Da Nang',
      imageAltVi: 'Tour riêng DAD Explore tại Đà Nẵng',
      gallery: [{ src: '/images/danang-city.webp', alt: 'Tour cover', altVi: 'Ảnh tour' }],
      destinations: ['Da Nang'],
      stops: ['Stop 1', 'Stop 2'],
      itinerary: [],
      included: ['Private air-conditioned car', 'Bottled water'],
      includedVi: ['Xe riêng máy lạnh', 'Nước uống'],
      excluded: ['Personal expenses'],
      excludedVi: ['Chi phí cá nhân'],
      optionalServices: [],
      faqs: [],
      cancellationPolicyEn: 'Free reschedule up to 24h before departure.',
      cancellationPolicyVi: 'Hỗ trợ đổi lịch miễn phí trước 24 giờ.',
      seo: {
        title: 'New Private Tour - DAD Explore',
        description: 'Private tour across Da Nang, Hoi An, and Hue with local English-speaking guide.',
      },
      active: true,
      featured: false,
    })
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const splitLines = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean)
    onSave({
      ...editing,
      slug: editing.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || editing.id,
      stops: splitLines(stopsText),
      included: splitLines(includedEnText),
      includedVi: splitLines(includedViText),
      excluded: splitLines(excludedEnText),
      excludedVi: splitLines(excludedViText),
    })
    setEditing(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {lang === 'vi' ? 'Quản lý Tour' : 'Tours Management'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {lang === 'vi'
              ? 'Thêm, sửa, bật/tắt hiển thị và tối ưu SEO cho từng tour (cập nhật trực tiếp ra website).'
              : 'Create, edit, show/hide, and optimize SEO for every tour synced directly to the website.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {lang === 'vi' ? 'Thêm Tour mới' : 'Add New Tour'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {pager.pageItems.map(t => (
          <div key={t.id} className="flex gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm transition hover:shadow-md">
            <img src={t.image} alt={lang === 'vi' ? t.nameVi : t.name} className="h-24 w-28 shrink-0 rounded-xl bg-sand object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
                    t.active === false ? 'bg-red-100 text-red-700' : 'bg-teal/15 text-teal-dark'
                  }`}
                >
                  {t.active === false
                    ? lang === 'vi' ? 'Đang ẩn' : 'Hidden'
                    : lang === 'vi' ? 'Đang hiển thị' : 'Published'}
                </span>
                <PriceDisplay price={t.pricing} variant="inline" />
              </div>
              <h3 className="mt-1.5 truncate font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? t.nameVi : t.name}
              </h3>
              <p className="truncate text-sm text-ink/65">
                {lang === 'vi' ? t.name : t.nameVi} | /tours/{t.slug}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark transition hover:bg-teal hover:text-white"
                >
                  {lang === 'vi' ? 'Sửa / SEO' : 'Edit / SEO'}
                </button>
                <button
                  type="button"
                  onClick={() => onSave({ ...t, active: t.active === false })}
                  className="rounded-full border border-sand bg-ivory px-3.5 py-1.5 text-sm font-semibold text-ink/80 transition hover:border-teal"
                >
                  {t.active === false
                    ? lang === 'vi' ? 'Hiện tour' : 'Show'
                    : lang === 'vi' ? 'Ẩn tour' : 'Hide'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const msg =
                      lang === 'vi'
                        ? `Xóa tour "${t.nameVi}"?`
                        : `Delete tour "${t.name}"?`
                    if (window.confirm(msg)) onDelete(t.id)
                  }}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                >
                  {lang === 'vi' ? 'Xóa' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Pagination
        page={pager.page}
        totalPages={pager.totalPages}
        total={pager.total}
        pageSize={pager.pageSize}
        onChange={pager.setPage}
      />

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <form
            onSubmit={handleSubmit}
            onClick={e => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {lang === 'vi' ? 'Chỉnh sửa Tour' : 'Edit Tour'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg hover:border-teal">×</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tên Tour (EN)' : 'Tour Name (EN)'}
                <input required className={fieldCls} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tên Tour (VI)' : 'Tour Name (VI)'}
                <input required className={fieldCls} value={editing.nameVi} onChange={e => setEditing({ ...editing, nameVi: e.target.value })} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Đường dẫn (Slug)' : 'URL Slug'}
                <input required className={fieldCls} value={editing.slug} onChange={e => setEditing({ ...editing, slug: e.target.value })} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Danh mục' : 'Category'}
                <select className={fieldCls} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Category })}>
                  {categories.map(c => (
                    <option key={c} value={c}>{lang === 'vi' ? categoryLabelsVi[c] : c}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Thời lượng (EN)' : 'Duration (EN)'}
                <input className={fieldCls} value={editing.duration} onChange={e => setEditing({ ...editing, duration: e.target.value })} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Thời lượng (VI)' : 'Duration (VI)'}
                <input className={fieldCls} value={editing.durationVi} onChange={e => setEditing({ ...editing, durationVi: e.target.value })} />
              </label>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium">
                  {lang === 'vi' ? 'Ảnh bìa (URL hoặc chọn từ thư viện)' : 'Cover Image (URL or pick from library)'}
                </label>
                <div className="mt-1 flex gap-2">
                  <input className={`${fieldCls} mt-0 flex-1`} value={editing.image} onChange={e => setEditing({ ...editing, image: e.target.value })} />
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="shrink-0 rounded-xl border border-teal bg-teal/5 px-4 py-2 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {lang === 'vi' ? 'Chọn ảnh' : 'Pick image'}
                  </button>
                </div>
              </div>
              <label className="text-sm font-medium sm:col-span-2">
                {lang === 'vi' ? 'Tóm tắt (EN)' : 'Summary (EN)'}
                <textarea rows={2} className={fieldCls} value={editing.summary} onChange={e => setEditing({ ...editing, summary: e.target.value })} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {lang === 'vi' ? 'Tóm tắt (VI)' : 'Summary (VI)'}
                <textarea rows={2} className={fieldCls} value={editing.summaryVi} onChange={e => setEditing({ ...editing, summaryVi: e.target.value })} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {lang === 'vi' ? 'Điểm dừng (mỗi dòng 1 điểm)' : 'Stops (one per line)'}
                <textarea rows={3} className={fieldCls} value={stopsText} onChange={e => setStopsText(e.target.value)} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Bao gồm (VI, mỗi dòng 1 mục)' : 'Included (VI, one per line)'}
                <textarea rows={3} className={fieldCls} value={includedViText} onChange={e => setIncludedViText(e.target.value)} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Bao gồm (EN, mỗi dòng 1 mục)' : 'Included (EN, one per line)'}
                <textarea rows={3} className={fieldCls} value={includedEnText} onChange={e => setIncludedEnText(e.target.value)} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Không bao gồm (VI)' : 'Excluded (VI)'}
                <textarea rows={2} className={fieldCls} value={excludedViText} onChange={e => setExcludedViText(e.target.value)} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Không bao gồm (EN)' : 'Excluded (EN)'}
                <textarea rows={2} className={fieldCls} value={excludedEnText} onChange={e => setExcludedEnText(e.target.value)} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {lang === 'vi' ? 'Tiêu đề SEO' : 'SEO Title'}
                <input className={fieldCls} value={editing.seo.title} onChange={e => setEditing({ ...editing, seo: { ...editing.seo, title: e.target.value } })} />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {lang === 'vi' ? 'Mô tả SEO' : 'SEO Meta Description'}
                <textarea rows={2} className={fieldCls} value={editing.seo.description} onChange={e => setEditing({ ...editing, seo: { ...editing.seo, description: e.target.value } })} />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={editing.active !== false} onChange={e => setEditing({ ...editing, active: e.target.checked })} />
                {lang === 'vi' ? 'Hiển thị trên website' : 'Published on website'}
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={Boolean(editing.featured)} onChange={e => setEditing({ ...editing, featured: e.target.checked })} />
                {lang === 'vi' ? 'Đánh dấu tour nổi bật' : 'Mark as featured'}
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-sand pt-4">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold">
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white hover:bg-teal-dark">
                {lang === 'vi' ? 'Lưu Tour' : 'Save Tour'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPicker && editing && (
        <MediaPickerModal
          onSelect={url => setEditing(prev => (prev ? { ...prev, image: url } : null))}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  )
}

/* ------------------- VEHICLES CMS ------------------- */
export function VehiclesManager({
  vehicles,
  onSave,
  onDelete,
}: {
  vehicles: Vehicle[]
  onSave: (vehicle: Vehicle) => void
  onDelete: (id: string) => void
}) {
  const { lang } = useI18n()
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [featuresEn, setFeaturesEn] = useState('')
  const [featuresVi, setFeaturesVi] = useState('')
  const pager = usePagination(vehicles, 6)

  const openEdit = (v: Vehicle) => {
    setIsNew(false)
    setEditing({ ...v })
    setFeaturesEn(v.featuresEn.join('\n'))
    setFeaturesVi(v.featuresVi.join('\n'))
  }

  const openNew = () => {
    const id = `car-${Date.now().toString(36)}`
    setIsNew(true)
    setEditing({
      id,
      slug: id,
      seats: 4,
      nameEn: '',
      nameVi: '',
      passengersLabel: '',
      passengersLabelVi: '',
      luggageEn: '',
      luggageVi: '',
      examplesEn: '',
      examplesVi: '',
      featuresEn: [],
      featuresVi: [],
      serviceAreasEn: ['Da Nang', 'Hoi An', 'Hue'],
      serviceAreasVi: ['Đà Nẵng', 'Hội An', 'Huế'],
      image: '',
      imageAlt: '',
      pricing: { mode: 'contact', unit: 'per_vehicle', needsConfirmation: true },
    })
    setFeaturesEn('')
    setFeaturesVi('')
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    onSave({
      ...editing,
      image: editing.image.trim() || '/images/fleet-cars.webp',
      imageAlt: editing.imageAlt.trim() || editing.nameEn.trim() || editing.nameVi.trim() || 'Private car DAD Explore',
      featuresEn: featuresEn.split('\n').map(x => x.trim()).filter(Boolean),
      featuresVi: featuresVi.split('\n').map(x => x.trim()).filter(Boolean),
    })
    setEditing(null)
    setIsNew(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {lang === 'vi' ? 'Quản lý loại xe' : 'Vehicles Management'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {lang === 'vi'
              ? 'Quản lý danh sách xe riêng (4, 7, 9, 16 chỗ) hiển thị trên website.'
              : 'Manage private vehicle types (4, 7, 9, 16 seats) displayed on the website.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {lang === 'vi' ? 'Thêm xe mới' : 'Add Vehicle'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {pager.pageItems.map(v => (
          <div key={v.id} className="flex gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm transition hover:shadow-md">
            <img src={v.image} alt={lang === 'vi' ? v.nameVi : v.nameEn} className="h-24 w-28 shrink-0 rounded-xl bg-sand object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-ink px-2.5 py-0.5 text-xs font-bold text-ivory">
                  {v.seats} {lang === 'vi' ? 'chỗ' : 'seats'}
                </span>
                <PriceDisplay price={v.pricing} variant="inline" />
              </div>
              <h3 className="mt-1.5 font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? v.nameVi : v.nameEn}
              </h3>
              <p className="text-sm text-ink/65">
                {lang === 'vi' ? `${v.passengersLabelVi} - ${v.luggageVi}` : `${v.passengersLabel} - ${v.luggageEn}`}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {lang === 'vi' ? 'Sửa' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const msg = lang === 'vi' ? `Xóa xe "${v.nameVi}"?` : `Delete vehicle "${v.nameEn}"?`
                    if (window.confirm(msg)) onDelete(v.id)
                  }}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  {lang === 'vi' ? 'Xóa' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Pagination
        page={pager.page}
        totalPages={pager.totalPages}
        total={pager.total}
        pageSize={pager.pageSize}
        onChange={pager.setPage}
      />

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">
              {isNew
                ? lang === 'vi'
                  ? 'Thêm xe mới'
                  : 'Add New Vehicle'
                : lang === 'vi'
                  ? 'Chỉnh sửa thông tin xe'
                  : 'Edit Vehicle'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tên xe (VI)' : 'Vehicle Name (VI)'}
                <input
                  required
                  className={fieldCls}
                  placeholder={lang === 'vi' ? 'VD: Xe 7 chỗ SUV / MPV' : 'e.g. Xe 7 chỗ SUV / MPV'}
                  value={editing.nameVi}
                  onChange={e => setEditing({ ...editing, nameVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tên xe (EN)' : 'Vehicle Name (EN)'}
                <input
                  required
                  className={fieldCls}
                  placeholder="e.g. 7-Seat SUV / MPV"
                  value={editing.nameEn}
                  onChange={e => setEditing({ ...editing, nameEn: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Số chỗ' : 'Seats'}
                <select
                  className={fieldCls}
                  value={editing.seats}
                  onChange={e => setEditing({ ...editing, seats: Number(e.target.value) as Vehicle['seats'] })}
                >
                  <option value={4}>4 {lang === 'vi' ? 'chỗ' : 'seats'}</option>
                  <option value={7}>7 {lang === 'vi' ? 'chỗ' : 'seats'}</option>
                  <option value={9}>9 {lang === 'vi' ? 'chỗ' : 'seats'}</option>
                  <option value={16}>16 {lang === 'vi' ? 'chỗ' : 'seats'}</option>
                </select>
              </label>
              <div>
                <label className="block text-sm font-medium">
                  {lang === 'vi' ? 'Ảnh xe' : 'Vehicle Image'}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    className={`${fieldCls} mt-0 flex-1`}
                    placeholder="/images/fleet-cars.webp"
                    value={editing.image}
                    onChange={e => setEditing({ ...editing, image: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="shrink-0 rounded-xl border border-teal bg-teal/5 px-3 py-2 text-xs font-semibold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {lang === 'vi' ? 'Chọn ảnh' : 'Pick'}
                  </button>
                </div>
              </div>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Sức chứa (VI)' : 'Capacity (VI)'}
                <input
                  className={fieldCls}
                  placeholder={lang === 'vi' ? 'VD: Tối đa 6 khách' : 'e.g. Tối đa 6 khách'}
                  value={editing.passengersLabelVi}
                  onChange={e => setEditing({ ...editing, passengersLabelVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Hành lý (VI)' : 'Luggage (VI)'}
                <input
                  className={fieldCls}
                  placeholder={lang === 'vi' ? 'VD: 4 vali tiêu chuẩn' : 'e.g. 4 vali tiêu chuẩn'}
                  value={editing.luggageVi}
                  onChange={e => setEditing({ ...editing, luggageVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tiện ích (VI, mỗi dòng 1 mục)' : 'Features (VI, one per line)'}
                <textarea
                  rows={3}
                  className={fieldCls}
                  placeholder={lang === 'vi' ? 'VD:\nĐiều hòa mát lạnh\nNước suối miễn phí' : 'e.g.\nĐiều hòa mát lạnh\nNước suối miễn phí'}
                  value={featuresVi}
                  onChange={e => setFeaturesVi(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tiện ích (EN)' : 'Features (EN)'}
                <textarea
                  rows={3}
                  className={fieldCls}
                  placeholder={'e.g.\nAir conditioning\nBottled water'}
                  value={featuresEn}
                  onChange={e => setFeaturesEn(e.target.value)}
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold">
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white">
                {isNew
                  ? lang === 'vi'
                    ? 'Thêm xe'
                    : 'Add Vehicle'
                  : lang === 'vi'
                    ? 'Lưu xe'
                    : 'Save Vehicle'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPicker && editing && (
        <MediaPickerModal
          onSelect={url => setEditing(prev => (prev ? { ...prev, image: url } : null))}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  )
}

/* ------------------- REVIEWS CMS ------------------- */
export function ReviewsManager({
  reviews,
  onSave,
  onDelete,
}: {
  reviews: (Review & { published?: boolean })[]
  onSave: (review: Review & { published?: boolean }) => void
  onDelete: (id: string) => void
}) {
  const { lang } = useI18n()
  const [editing, setEditing] = useState<(Review & { published?: boolean }) | null>(null)
  const [reviewLang, setReviewLang] = useState<'en' | 'vi' | 'other'>('en')
  const [singleText, setSingleText] = useState('')
  const [saving, setSaving] = useState(false)
  const pager = usePagination(reviews, 6)

  const openEditor = (review: Review & { published?: boolean }, defaultLang?: 'en' | 'vi' | 'other') => {
    const inferred: 'en' | 'vi' | 'other' =
      defaultLang ??
      (review.sourceLang === 'vi'
        ? 'vi'
        : review.sourceLang === 'other'
          ? 'other'
          : review.text?.trim()
            ? 'en'
            : review.textVi?.trim()
              ? 'vi'
              : 'en')
    setReviewLang(inferred)
    setSingleText(inferred === 'vi' ? review.textVi || review.text || '' : review.text || review.textVi || '')
    setEditing({ ...review })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const raw = singleText.trim()
    if (!raw) return
    setSaving(true)
    try {
      let textEn = raw
      let textVi = raw
      if (reviewLang === 'vi') {
        textVi = raw
        textEn = await translateText(raw, 'vi', 'en')
      } else if (reviewLang === 'en') {
        textEn = raw
        textVi = await translateText(raw, 'en', 'vi')
      } else {
        // Other language: keep original text in EN slot (or show everywhere) and translate to VI & EN
        const [trEn, trVi] = await Promise.all([
          translateText(raw, 'other', 'en'),
          translateText(raw, 'other', 'vi'),
        ])
        textEn = trEn || raw
        textVi = trVi || raw
      }
      onSave({
        ...editing,
        sourceLang: reviewLang,
        text: textEn,
        textVi,
      })
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {lang === 'vi' ? 'Quản lý đánh giá' : 'Guest Reviews'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {lang === 'vi'
              ? 'Chỉ cần nhập đánh giá bằng 1 ngôn ngữ gốc, hệ thống sẽ tự động dịch khi chuyển ngôn ngữ và vẫn hiển thị đầy đủ trên cả bản tiếng Việt lẫn tiếng Anh.'
              : 'Enter each review in a single language; the site automatically translates it when switching languages and displays all guest reviews.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openEditor(
              {
                id: `rev-${Date.now().toString(36)}`,
                name: '',
                country: '',
                category: 'City Tours',
                text: '',
                textVi: '',
                sourceLang: 'en',
                isSample: false,
                published: true,
              },
              'en'
            )
          }
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {lang === 'vi' ? 'Thêm đánh giá' : 'Add Review'}
        </button>
      </div>

      <div className="space-y-3">
        {pager.pageItems.map(r => (
          <div key={r.id} className="rounded-2xl border border-sand bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-base font-bold text-ink">
                  {r.name}{' '}
                  <span className="font-normal text-ink/65">
                    ({r.country}) - {lang === 'vi' ? categoryLabelsVi[r.category] : r.category}
                  </span>
                </p>
                <div className="mt-1 flex gap-1.5">
                  {r.isSample && (
                    <span className="rounded bg-amber-soft px-2 py-0.5 text-xs font-bold text-ink">
                      {lang === 'vi' ? 'Đánh giá mẫu' : 'Sample'}
                    </span>
                  )}
                  {r.published === false && (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                      {lang === 'vi' ? 'Đang ẩn' : 'Hidden'}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onSave({ ...r, published: r.published === false })}
                  className="rounded-full border border-sand bg-ivory px-3.5 py-1.5 text-sm font-semibold hover:border-teal"
                >
                  {r.published === false
                    ? lang === 'vi' ? 'Hiện' : 'Show'
                    : lang === 'vi' ? 'Ẩn' : 'Hide'}
                </button>
                <button
                  type="button"
                  onClick={() => openEditor(r)}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {lang === 'vi' ? 'Sửa' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(r.id)}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  {lang === 'vi' ? 'Xóa' : 'Delete'}
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-ink/90">{lang === 'vi' ? r.textVi : r.text}</p>
            <p className="mt-1 text-xs italic text-ink/60">{lang === 'vi' ? r.text : r.textVi}</p>
          </div>
        ))}
      </div>

      <Pagination
        page={pager.page}
        totalPages={pager.totalPages}
        total={pager.total}
        pageSize={pager.pageSize}
        onChange={pager.setPage}
      />

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">
              {lang === 'vi' ? 'Thêm / Sửa đánh giá' : 'Add / Edit Review'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Tên khách' : 'Guest Name'}
                <input required className={fieldCls} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
              </label>
              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Quốc gia' : 'Country'}
                <input required className={fieldCls} value={editing.country} onChange={e => setEditing({ ...editing, country: e.target.value })} />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                {lang === 'vi' ? 'Nhóm tour' : 'Tour Category'}
                <select className={fieldCls} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Category })}>
                  {categories.map(c => (
                    <option key={c} value={c}>{lang === 'vi' ? categoryLabelsVi[c] : c}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                {lang === 'vi' ? 'Ngôn ngữ đánh giá' : 'Review Language'}
                <select
                  className={fieldCls}
                  value={reviewLang}
                  onChange={e => setReviewLang(e.target.value as 'en' | 'vi' | 'other')}
                >
                  <option value="en">{lang === 'vi' ? 'Tiếng Anh (EN)' : 'English (EN)'}</option>
                  <option value="vi">{lang === 'vi' ? 'Tiếng Việt (VI)' : 'Vietnamese (VI)'}</option>
                  <option value="other">{lang === 'vi' ? 'Ngôn ngữ khác (tự động nhận diện)' : 'Other language (auto-detect)'}</option>
                </select>
              </label>
            </div>
            <label className="block text-sm font-medium">
              {lang === 'vi' ? 'Nội dung đánh giá' : 'Review Text'}
              <textarea
                required
                rows={4}
                className={fieldCls}
                placeholder={
                  lang === 'vi'
                    ? 'Nhập nội dung đánh giá gốc của khách (sẽ tự động dịch khi đổi ngôn ngữ trên website)...'
                    : 'Enter the original guest review (auto-translated across site languages)...'
                }
                value={singleText}
                onChange={e => setSingleText(e.target.value)}
              />
            </label>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
                {lang === 'vi' ? 'Công khai' : 'Published'}
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={Boolean(editing.isSample)} onChange={e => setEditing({ ...editing, isSample: e.target.checked })} />
                {lang === 'vi' ? 'Là đánh giá mẫu' : 'Mark as sample'}
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" disabled={saving} onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold disabled:opacity-50">
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" disabled={saving} className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white disabled:opacity-60">
                {saving ? (lang === 'vi' ? 'Đang dịch & lưu...' : 'Translating & saving...') : (lang === 'vi' ? 'Lưu' : 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

/* ------------------- FAQS CMS ------------------- */
export function FaqsManager({
  faqs,
  onSave,
  onDelete,
}: {
  faqs: (FaqItem & { published?: boolean })[]
  onSave: (faq: FaqItem & { published?: boolean }) => void
  onDelete: (id: string) => void
}) {
  const { lang } = useI18n()
  const [editing, setEditing] = useState<(FaqItem & { published?: boolean }) | null>(null)
  const pager = usePagination(faqs, 6)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    onSave(editing)
    setEditing(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {lang === 'vi' ? 'Quản lý câu hỏi thường gặp' : 'FAQs Management'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {lang === 'vi'
              ? 'Quản lý câu hỏi thường gặp (tự động đồng bộ Schema.org FAQPage SEO trên Google).'
              : 'Manage frequently asked questions synced automatically with Google FAQPage Schema.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `faq-${Date.now().toString(36)}`,
              topic: 'Booking',
              qEn: '',
              qVi: '',
              aEn: '',
              aVi: '',
              published: true,
            })
          }
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {lang === 'vi' ? 'Thêm câu hỏi' : 'Add FAQ'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {pager.pageItems.map(f => (
          <div key={f.id} className="flex flex-col rounded-2xl border border-sand bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-sand px-2.5 py-0.5 text-xs font-bold uppercase text-ink/80">{f.topic}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onSave({ ...f, published: f.published === false })}
                  className="rounded-full border border-sand bg-ivory px-3.5 py-1.5 text-sm font-semibold hover:border-teal"
                >
                  {f.published === false
                    ? lang === 'vi' ? 'Hiện' : 'Show'
                    : lang === 'vi' ? 'Ẩn' : 'Hide'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing({ ...f })}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {lang === 'vi' ? 'Sửa' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(f.id)}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  {lang === 'vi' ? 'Xóa' : 'Delete'}
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-base font-bold text-ink">{lang === 'vi' ? f.qVi : f.qEn}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/85">{lang === 'vi' ? f.aVi : f.aEn}</p>
          </div>
        ))}
      </div>

      <Pagination
        page={pager.page}
        totalPages={pager.totalPages}
        total={pager.total}
        pageSize={pager.pageSize}
        onChange={pager.setPage}
      />

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">
              {lang === 'vi' ? 'Thêm / Sửa câu hỏi' : 'Add / Edit FAQ'}
            </h3>
            <label className="block text-sm font-medium">
              {lang === 'vi' ? 'Chủ đề (Đặt chỗ / Giá / Xe riêng / Thời tiết...)' : 'Topic (Booking / Pricing / Cars / Weather...)'}
              <input required className={fieldCls} value={editing.topic} onChange={e => setEditing({ ...editing, topic: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {lang === 'vi' ? 'Câu hỏi (VI)' : 'Question (VI)'}
              <input required className={fieldCls} value={editing.qVi} onChange={e => setEditing({ ...editing, qVi: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {lang === 'vi' ? 'Trả lời (VI)' : 'Answer (VI)'}
              <textarea required rows={3} className={fieldCls} value={editing.aVi} onChange={e => setEditing({ ...editing, aVi: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {lang === 'vi' ? 'Câu hỏi (EN)' : 'Question (EN)'}
              <input required className={fieldCls} value={editing.qEn} onChange={e => setEditing({ ...editing, qEn: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {lang === 'vi' ? 'Trả lời (EN)' : 'Answer (EN)'}
              <textarea required rows={3} className={fieldCls} value={editing.aEn} onChange={e => setEditing({ ...editing, aEn: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
              {lang === 'vi' ? 'Hiển thị trên website' : 'Show on website'}
            </label>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold">
                {lang === 'vi' ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white">
                {lang === 'vi' ? 'Lưu câu hỏi' : 'Save FAQ'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
