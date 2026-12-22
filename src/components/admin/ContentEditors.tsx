import { FormEvent, useMemo, useState } from 'react'
import { FaqItem } from '../../data/faqs'
import { Review, reviews as defaultReviews } from '../../data/reviews'
import { getCountryOptions } from '../../data/suggestions'
import { categories, Category, categoryLabelsVi, Tour } from '../../data/tours'
import { Vehicle } from '../../data/vehicles'
import { useI18n } from '../../lib/i18n'
import { isCanonicalKosmo, isLegacyDupKosmo } from '../../lib/reviewHelpers'
import { translateText } from '../../lib/translate'
import { SelectField } from '../DropdownIcon'
import PriceDisplay from '../PriceDisplay'
import { SearchableCombobox } from '../SearchableCombobox'
import { ConfirmModal } from './ConfirmModal'
import { MediaPickerModal } from './MediaPickerModal'
import { Pagination, usePagination } from './Pagination'

const fieldCls =
  'mt-1 block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory/70 px-3.5 py-2 text-sm text-ink focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/15'

const REVIEW_CHANNELS = [
  'WhatsApp',
  'Messenger',
  'Facebook',
  'LINE',
  'Message',
  'Google',
  'TripAdvisor',
  'Kosmo! Press',
  'Press / Báo chí',
] as const

const GENERATED_POOL: {
  name: string
  country: string
  category: Category
  channel: string
  rating: number
  textEn: string
  textVi: string
  sourceLang: 'en' | 'vi'
}[] = [
  {
    name: 'Anna & Jakub',
    country: 'Poland',
    category: 'Ba Na Hills',
    channel: 'WhatsApp',
    rating: 5,
    sourceLang: 'vi',
    textVi: 'Cảm ơn anh tài xế nhiều lắm vì hôm nay đã chở tụi mình an toàn nha! Thật sự rất vui và tuyệt vời, hy vọng sau này sẽ có dịp gặp lại anh.',
    textEn: 'Thank you so much to the driver for taking us safely today! Truly fun and wonderful, hope to see you again.',
  },
  {
    name: 'Kenji Takahashi',
    country: 'Japan',
    category: 'City Tours',
    channel: 'LINE',
    rating: 5,
    sourceLang: 'en',
    textEn: 'Thank you for being so flexible even with sudden schedule changes. It became a great family memory in Da Nang!',
    textVi: 'Cảm ơn bạn đã luôn linh hoạt hỗ trợ ngay cả khi lịch trình thay đổi đột xuất. Chuyến đi Đà Nẵng trở thành kỷ niệm tuyệt vời của gia đình tôi!',
  },
  {
    name: 'Mei-Ling Lin',
    country: 'Taiwan',
    category: 'Da Nang - Hue',
    channel: 'LINE',
    rating: 5,
    sourceLang: 'en',
    textEn: 'We had so much fun on the 4-day private car trip through Hai Van Pass and Hue. Clean car, thoughtful advice, already planning to come back!',
    textVi: 'Chúng tôi đã có chuyến xe riêng 4 ngày qua đèo Hải Vân và Huế rất vui. Xe sạch sẽ, tư vấn chu đáo, chắc chắn sẽ quay lại!',
  },
  {
    name: 'Daniel & Sarah',
    country: 'Australia',
    category: 'Hoi An',
    channel: 'WhatsApp',
    rating: 5,
    sourceLang: 'en',
    textEn: 'Best day in Central Vietnam! Coconut Village boat ride and Hoi An lanterns were magical, and our driver even surprised us with local banh mi.',
    textVi: 'Ngày tuyệt nhất ở miền Trung! Đi thuyền thúng rừng dừa Cẩm Thanh và phố đèn lồng Hội An quá đẹp, anh tài xế còn tặng thêm bánh mì địa phương.',
  },
  {
    name: 'Minh Thư',
    country: 'Vietnam',
    category: 'Ba Na Hills',
    channel: 'Facebook',
    rating: 5,
    sourceLang: 'vi',
    textVi: 'Gia đình mình đi 6 người thuê xe 7 chỗ đi Bà Nà Hills. Tài xế đến đúng giờ, lái êm, hỗ trợ lấy vé cáp treo nhanh gọn không phải xếp hàng lâu.',
    textEn: 'Our family of 6 booked a 7-seat car to Ba Na Hills. Punctual, smooth driving, and helped us get cable car tickets smoothly.',
  },
  {
    name: 'Farah & Amir',
    country: 'Malaysia',
    category: 'Customized',
    channel: 'WhatsApp',
    rating: 5,
    sourceLang: 'en',
    textEn: 'Super punctual airport pickup in Da Nang and zero deposit required. Friendly communication on WhatsApp the whole trip.',
    textVi: 'Đón sân bay Đà Nẵng cực kỳ đúng giờ và không cần đặt cọc trước. Giao tiếp thân thiện qua WhatsApp suốt chuyến đi.',
  },
  {
    name: 'Diana Gomez',
    country: 'Spain',
    category: 'City Tours',
    channel: 'Facebook',
    rating: 5,
    sourceLang: 'en',
    textEn: 'Felt safe and well-cared-for every single day. Amazing photos, local coffee stops, and smooth help with all tickets.',
    textVi: 'Cảm thấy an toàn và được chăm sóc chu đáo mỗi ngày. Chụp ảnh đẹp, dừng quán cà phê bản địa và hỗ trợ mua vé rất thuận tiện.',
  },
  {
    name: 'Hải Nam',
    country: 'Vietnam',
    category: 'Hoi An',
    channel: 'Google',
    rating: 4,
    sourceLang: 'vi',
    textVi: 'Xe đời mới sạch sẽ, điều hòa mát lạnh, bác tài nhiệt tình chỉ chỗ ăn ngon ở Hội An. Giá cả công khai rõ ràng nên rất yên tâm.',
    textEn: 'New clean car, cool A/C, friendly driver who recommended great food spots in Hoi An. Transparent pricing made us feel comfortable.',
  },
]

function StarDisplay({ count = 5 }: { count?: number }) {
  const safe = Math.min(5, Math.max(1, Math.round(count || 5)))
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${safe}/5`}>
      {[1, 2, 3, 4, 5].map(n => (
        <svg
          key={n}
          className={`h-4 w-4 ${n <= safe ? 'fill-amber text-amber' : 'fill-sand text-sand'}`}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 7.1-1.01L12 2z" />
        </svg>
      ))}
    </span>
  )
}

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
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<Tour | null>(null)
  const [initialSnapshot, setInitialSnapshot] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [stopsText, setStopsText] = useState('')
  const [includedEnText, setIncludedEnText] = useState('')
  const [includedViText, setIncludedViText] = useState('')
  const [excludedEnText, setExcludedEnText] = useState('')
  const [excludedViText, setExcludedViText] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<Tour | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const pager = usePagination(tours, 6)

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        editing,
        stopsText,
        includedEnText,
        includedViText,
        excludedEnText,
        excludedViText,
      }),
    [editing, stopsText, includedEnText, includedViText, excludedEnText, excludedViText]
  )

  const requestClose = () => {
    if (editing && currentSnapshot !== initialSnapshot) {
      setConfirmDiscard(true)
      return
    }
    setEditing(null)
    setIsNew(false)
  }

  const openEdit = (t: Tour) => {
    const nextStops = t.stops.join('\n')
    const nextIncEn = t.included.join('\n')
    const nextIncVi = t.includedVi.join('\n')
    const nextExcEn = t.excluded.join('\n')
    const nextExcVi = t.excludedVi.join('\n')
    const clone = { ...t }
    setIsNew(false)
    setEditing(clone)
    setStopsText(nextStops)
    setIncludedEnText(nextIncEn)
    setIncludedViText(nextIncVi)
    setExcludedEnText(nextExcEn)
    setExcludedViText(nextExcVi)
    setInitialSnapshot(
      JSON.stringify({
        editing: clone,
        stopsText: nextStops,
        includedEnText: nextIncEn,
        includedViText: nextIncVi,
        excludedEnText: nextExcEn,
        excludedViText: nextExcVi,
      })
    )
  }

  const openNew = () => {
    const id = `tour-${Date.now().toString(36)}`
    const blank: Tour = {
      id,
      slug: '',
      name: '',
      nameVi: '',
      category: 'City Tours',
      pricing: { mode: 'contact', unit: 'per_person', needsConfirmation: true },
      duration: '',
      durationVi: '',
      departureTime: '08:00 (flexible)',
      departureTimeVi: '08:00 (linh hoạt)',
      groupSize: '1-16 guests',
      groupSizeVi: '1-16 khách',
      vehicle: 'Private 4, 7, 9, or 16-seat car',
      vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
      pickup: 'Hotel in Da Nang or Hoi An',
      pickupVi: 'Khách sạn tại Đà Nẵng hoặc Hội An',
      summary: '',
      summaryVi: '',
      description: '',
      descriptionVi: '',
      image: '',
      imageAlt: '',
      imageAltVi: '',
      gallery: [],
      destinations: ['Da Nang'],
      stops: [],
      itinerary: [],
      included: [],
      includedVi: [],
      excluded: [],
      excludedVi: [],
      optionalServices: [],
      faqs: [],
      cancellationPolicyEn: 'Free reschedule up to 24h before departure.',
      cancellationPolicyVi: 'Hỗ trợ đổi lịch miễn phí trước 24 giờ.',
      seo: {
        title: '',
        description: '',
      },
      active: true,
      featured: false,
    }
    setIsNew(true)
    setEditing(blank)
    setStopsText('')
    setIncludedEnText('')
    setIncludedViText('')
    setExcludedEnText('')
    setExcludedViText('')
    setInitialSnapshot(
      JSON.stringify({
        editing: blank,
        stopsText: '',
        includedEnText: '',
        includedViText: '',
        excludedEnText: '',
        excludedViText: '',
      })
    )
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const splitLines = (s: string) => s.split('\n').map(x => x.trim()).filter(Boolean)
    const cleanImg = editing.image.trim() || '/images/danang-city.webp'
    const slug =
      editing.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') ||
      editing.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
      editing.id
    onSave({
      ...editing,
      slug,
      image: cleanImg,
      imageAlt: editing.imageAlt || editing.name || editing.nameVi || 'DAD Explore Tour',
      imageAltVi: editing.imageAltVi || editing.nameVi || editing.name || 'Tour DAD Explore',
      description: editing.description || editing.summary,
      descriptionVi: editing.descriptionVi || editing.summaryVi,
      gallery: editing.gallery.length > 0 ? editing.gallery : [{ src: cleanImg, alt: editing.name || 'Tour cover', altVi: editing.nameVi || 'Ảnh tour' }],
      stops: splitLines(stopsText),
      included: splitLines(includedEnText),
      includedVi: splitLines(includedViText),
      excluded: splitLines(excludedEnText),
      excludedVi: splitLines(excludedViText),
      seo: {
        title: editing.seo.title.trim() || `${editing.nameVi || editing.name} - DAD Explore`,
        description: editing.seo.description.trim() || editing.summaryVi || editing.summary,
      },
    })
    setEditing(null)
    setIsNew(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Quản lý Tour' : 'Tours Management'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Thêm, sửa, bật/tắt hiển thị và tối ưu SEO cho từng tour (cập nhật trực tiếp ra website).'
              : 'Create, edit, show/hide, and optimize SEO for every tour synced directly to the website.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {vi ? 'Thêm Tour mới' : 'Add New Tour'}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {pager.pageItems.map(t => (
          <div key={t.id} className="flex gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm transition hover:shadow-md">
            <img src={t.image} alt={vi ? t.nameVi : t.name} className="h-24 w-28 shrink-0 rounded-xl bg-sand object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
                    t.active === false ? 'bg-red-100 text-red-700' : 'bg-teal/15 text-teal-dark'
                  }`}
                >
                  {t.active === false
                    ? vi ? 'Đang ẩn' : 'Hidden'
                    : vi ? 'Đang hiển thị' : 'Published'}
                </span>
                <PriceDisplay price={t.pricing} variant="inline" />
              </div>
              <h3 className="mt-1.5 truncate font-serif text-lg font-bold text-ink">
                {vi ? t.nameVi : t.name}
              </h3>
              <p className="truncate text-sm text-ink/65">
                {vi
                  ? `${categoryLabelsVi[t.category] || t.category}${t.durationVi ? ` • ${t.durationVi}` : ''}`
                  : `${t.category}${t.duration ? ` • ${t.duration}` : ''}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark transition hover:bg-teal hover:text-white"
                >
                  {vi ? 'Sửa / SEO' : 'Edit / SEO'}
                </button>
                <button
                  type="button"
                  onClick={() => onSave({ ...t, active: t.active === false })}
                  className="rounded-full border border-sand bg-ivory px-3.5 py-1.5 text-sm font-semibold text-ink/80 transition hover:border-teal"
                >
                  {t.active === false
                    ? vi ? 'Hiện tour' : 'Show'
                    : vi ? 'Ẩn tour' : 'Hide'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(t)}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                >
                  {vi ? 'Xóa' : 'Delete'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={requestClose}>
          <form
            onSubmit={handleSubmit}
            onClick={e => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {isNew
                  ? vi ? 'Thêm tour mới' : 'Add New Tour'
                  : vi ? 'Chỉnh sửa Tour' : 'Edit Tour'}
              </h3>
              <button type="button" onClick={requestClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg hover:border-teal">×</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {vi ? 'Tên Tour (VI)' : 'Tour Name (VI)'} <span className="text-red-600">*</span>
                <input
                  required
                  className={fieldCls}
                  placeholder={vi ? 'VD: Tour Bà Nà Hills trọn ngày' : 'e.g. Tour Bà Nà Hills trọn ngày'}
                  value={editing.nameVi}
                  onChange={e => setEditing({ ...editing, nameVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Tên Tour (EN)' : 'Tour Name (EN)'} <span className="text-red-600">*</span>
                <input
                  required
                  className={fieldCls}
                  placeholder="e.g. Ba Na Hills Full-Day Private Tour"
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Đường dẫn (Slug)' : 'URL Slug'}
                <input
                  className={fieldCls}
                  placeholder={vi ? 'Tự tạo nếu để trống (vd: ba-na-hills)' : 'Auto-generated if empty'}
                  value={editing.slug}
                  onChange={e => setEditing({ ...editing, slug: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Danh mục' : 'Category'}
                <SelectField className={fieldCls} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Category })}>
                  {categories.map(c => (
                    <option key={c} value={c}>{vi ? categoryLabelsVi[c] : c}</option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Thời lượng (VI)' : 'Duration (VI)'}
                <input
                  className={fieldCls}
                  placeholder={vi ? 'VD: 1 ngày / 4-5 giờ' : 'e.g. 1 ngày'}
                  value={editing.durationVi}
                  onChange={e => setEditing({ ...editing, durationVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Thời lượng (EN)' : 'Duration (EN)'}
                <input
                  className={fieldCls}
                  placeholder="e.g. Full day / 4-5 hours"
                  value={editing.duration}
                  onChange={e => setEditing({ ...editing, duration: e.target.value })}
                />
              </label>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium">
                  {vi ? 'Ảnh bìa tour' : 'Cover Image'}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    className={`${fieldCls} mt-0 flex-1`}
                    placeholder={vi ? 'Dán đường dẫn ảnh hoặc bấm Chọn ảnh' : 'Paste image URL or click Pick image'}
                    value={editing.image}
                    onChange={e => setEditing({ ...editing, image: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="shrink-0 rounded-xl border border-teal bg-teal/5 px-4 py-2 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {vi ? 'Chọn ảnh' : 'Pick image'}
                  </button>
                </div>
                {editing.image.trim() && (
                  <img
                    src={editing.image.trim()}
                    alt={vi ? 'Xem trước ảnh tour' : 'Tour image preview'}
                    className="mt-2 h-28 w-44 rounded-xl border border-sand bg-ivory object-cover"
                  />
                )}
              </div>
              <label className="text-sm font-medium sm:col-span-2">
                {vi ? 'Tóm tắt (VI)' : 'Summary (VI)'}
                <textarea
                  rows={2}
                  className={fieldCls}
                  placeholder={vi ? 'Mô tả ngắn gọn lịch trình nổi bật...' : 'Brief summary in Vietnamese...'}
                  value={editing.summaryVi}
                  onChange={e => setEditing({ ...editing, summaryVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {vi ? 'Tóm tắt (EN)' : 'Summary (EN)'}
                <textarea
                  rows={2}
                  className={fieldCls}
                  placeholder="Short tour summary in English..."
                  value={editing.summary}
                  onChange={e => setEditing({ ...editing, summary: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {vi ? 'Điểm dừng (mỗi dòng 1 điểm)' : 'Stops (one per line)'}
                <textarea
                  rows={3}
                  className={fieldCls}
                  placeholder={vi ? 'VD:\nCầu Vàng\nLàng Pháp' : 'e.g.\nGolden Bridge\nFrench Village'}
                  value={stopsText}
                  onChange={e => setStopsText(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Bao gồm (VI, mỗi dòng 1 mục)' : 'Included (VI, one per line)'}
                <textarea
                  rows={3}
                  className={fieldCls}
                  placeholder={vi ? 'VD:\nXe riêng máy lạnh\nNước suối miễn phí' : 'e.g.\nXe riêng máy lạnh'}
                  value={includedViText}
                  onChange={e => setIncludedViText(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Bao gồm (EN, mỗi dòng 1 mục)' : 'Included (EN, one per line)'}
                <textarea
                  rows={3}
                  className={fieldCls}
                  placeholder={'e.g.\nPrivate A/C car\nBottled water'}
                  value={includedEnText}
                  onChange={e => setIncludedEnText(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Không bao gồm (VI)' : 'Excluded (VI)'}
                <textarea
                  rows={2}
                  className={fieldCls}
                  placeholder={vi ? 'VD: Chi phí cá nhân, bữa trưa' : 'e.g. Personal expenses'}
                  value={excludedViText}
                  onChange={e => setExcludedViText(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Không bao gồm (EN)' : 'Excluded (EN)'}
                <textarea
                  rows={2}
                  className={fieldCls}
                  placeholder="e.g. Personal expenses, lunch"
                  value={excludedEnText}
                  onChange={e => setExcludedEnText(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {vi ? 'Tiêu đề SEO' : 'SEO Title'}
                <input
                  className={fieldCls}
                  placeholder={vi ? 'Tự động lấy theo tên tour nếu để trống' : 'Defaults to tour title'}
                  value={editing.seo.title}
                  onChange={e => setEditing({ ...editing, seo: { ...editing.seo, title: e.target.value } })}
                />
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                {vi ? 'Mô tả SEO' : 'SEO Meta Description'}
                <textarea
                  rows={2}
                  className={fieldCls}
                  placeholder={vi ? 'Tự động lấy theo phần tóm tắt nếu để trống' : 'Defaults to tour summary'}
                  value={editing.seo.description}
                  onChange={e => setEditing({ ...editing, seo: { ...editing.seo, description: e.target.value } })}
                />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={editing.active !== false} onChange={e => setEditing({ ...editing, active: e.target.checked })} />
                {vi ? 'Hiển thị trên website' : 'Published on website'}
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={Boolean(editing.featured)} onChange={e => setEditing({ ...editing, featured: e.target.checked })} />
                {vi ? 'Đánh dấu tour nổi bật' : 'Mark as featured'}
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-sand pt-4">
              <button type="button" onClick={requestClose} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold">
                {vi ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white hover:bg-teal-dark">
                {isNew ? (vi ? 'Thêm tour' : 'Add Tour') : (vi ? 'Lưu Tour' : 'Save Tour')}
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

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={vi ? 'Xác nhận xóa tour' : 'Confirm delete tour'}
        message={
          confirmDelete
            ? vi
              ? `Bạn có chắc chắn muốn xóa tour "${confirmDelete.nameVi || confirmDelete.name}"? Thao tác không thể hoàn tác.`
              : `Delete tour "${confirmDelete.name || confirmDelete.nameVi}"? This cannot be undone.`
            : ''
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) onDelete(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />

      <ConfirmModal
        open={confirmDiscard}
        variant="warning"
        title={vi ? 'Bỏ thay đổi chưa lưu?' : 'Discard unsaved changes?'}
        message={
          vi
            ? 'Bạn đang nhập dở dữ liệu tour. Đóng cửa sổ sẽ làm mất các thay đổi chưa lưu.'
            : 'You have unsaved tour changes. Closing now will discard them.'
        }
        confirmLabel={vi ? 'Đóng & bỏ thay đổi' : 'Discard & close'}
        cancelLabel={vi ? 'Tiếp tục nhập' : 'Keep editing'}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false)
          setEditing(null)
          setIsNew(false)
        }}
      />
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
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [initialSnapshot, setInitialSnapshot] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [nameLang, setNameLang] = useState<'vi' | 'en'>('vi')
  const [singleName, setSingleName] = useState('')
  const [saving, setSaving] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [featuresEn, setFeaturesEn] = useState('')
  const [featuresVi, setFeaturesVi] = useState('')
  const [confirmDelete, setConfirmDelete] = useState<Vehicle | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const pager = usePagination(vehicles, 6)

  const currentSnapshot = useMemo(
    () => JSON.stringify({ editing, singleName, nameLang, featuresEn, featuresVi }),
    [editing, singleName, nameLang, featuresEn, featuresVi]
  )

  const requestClose = () => {
    if (editing && currentSnapshot !== initialSnapshot) {
      setConfirmDiscard(true)
      return
    }
    setEditing(null)
    setIsNew(false)
  }

  const openEdit = (v: Vehicle) => {
    const inferred: 'vi' | 'en' = vi ? 'vi' : 'en'
    const nextName = inferred === 'vi' ? v.nameVi || v.nameEn : v.nameEn || v.nameVi
    const nextFEn = v.featuresEn.join('\n')
    const nextFVi = v.featuresVi.join('\n')
    const clone = { ...v }
    setIsNew(false)
    setEditing(clone)
    setNameLang(inferred)
    setSingleName(nextName)
    setFeaturesEn(nextFEn)
    setFeaturesVi(nextFVi)
    setInitialSnapshot(
      JSON.stringify({ editing: clone, singleName: nextName, nameLang: inferred, featuresEn: nextFEn, featuresVi: nextFVi })
    )
  }

  const openNew = () => {
    const id = `car-${Date.now().toString(36)}`
    const blank: Vehicle = {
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
    }
    const defaultLang: 'vi' | 'en' = vi ? 'vi' : 'en'
    setIsNew(true)
    setEditing(blank)
    setNameLang(defaultLang)
    setSingleName('')
    setFeaturesEn('')
    setFeaturesVi('')
    setInitialSnapshot(
      JSON.stringify({ editing: blank, singleName: '', nameLang: defaultLang, featuresEn: '', featuresVi: '' })
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const rawName = singleName.trim()
    if (!rawName) return
    setSaving(true)
    try {
      let nameVi = rawName
      let nameEn = rawName
      if (nameLang === 'vi') {
        nameVi = rawName
        nameEn = await translateText(rawName, 'vi', 'en')
      } else {
        nameEn = rawName
        nameVi = await translateText(rawName, 'en', 'vi')
      }
      onSave({
        ...editing,
        nameVi: nameVi || rawName,
        nameEn: nameEn || rawName,
        image: editing.image.trim() || '/images/fleet-cars.webp',
        imageAlt: editing.imageAlt.trim() || nameEn || nameVi || 'Private car DAD Explore',
        featuresEn: featuresEn.split('\n').map(x => x.trim()).filter(Boolean),
        featuresVi: featuresVi.split('\n').map(x => x.trim()).filter(Boolean),
      })
      setEditing(null)
      setIsNew(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Quản lý loại xe' : 'Vehicles Management'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Quản lý danh sách xe riêng (4, 7, 9, 16 chỗ). Tên xe chỉ cần nhập 1 ngôn ngữ, hệ thống tự động dịch chuẩn.'
              : 'Manage private vehicle types (4, 7, 9, 16 seats). Enter vehicle name once; it auto-translates across languages.'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {vi ? 'Thêm xe mới' : 'Add Vehicle'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {pager.pageItems.map(v => (
          <div key={v.id} className="flex gap-4 rounded-2xl border border-sand bg-white p-4 shadow-sm transition hover:shadow-md">
            <img src={v.image} alt={vi ? v.nameVi : v.nameEn} className="h-24 w-28 shrink-0 rounded-xl bg-sand object-cover" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-ink px-2.5 py-0.5 text-xs font-bold text-ivory">
                  {v.seats} {vi ? 'chỗ' : 'seats'}
                </span>
                <PriceDisplay price={v.pricing} variant="inline" />
              </div>
              <h3 className="mt-1.5 font-serif text-lg font-bold text-ink">
                {vi ? v.nameVi : v.nameEn}
              </h3>
              <p className="text-sm text-ink/65">
                {vi ? `${v.passengersLabelVi} - ${v.luggageVi}` : `${v.passengersLabel} - ${v.luggageEn}`}
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(v)}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {vi ? 'Sửa' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(v)}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  {vi ? 'Xóa' : 'Delete'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={requestClose}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {isNew
                  ? vi ? 'Thêm xe mới' : 'Add New Vehicle'
                  : vi ? 'Chỉnh sửa thông tin xe' : 'Edit Vehicle'}
              </h3>
              <button type="button" onClick={requestClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg hover:border-teal">×</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium sm:col-span-2">
                {vi ? 'Tên xe (tự động dịch sang ngôn ngữ còn lại)' : 'Vehicle Name (auto-translated)'} <span className="text-red-600">*</span>
                <div className="mt-1 flex gap-2">
                  <input
                    required
                    className={`${fieldCls} mt-0 flex-1`}
                    placeholder={vi ? 'VD: Xe 7 chỗ SUV / MPV' : 'e.g. 7-Seat SUV / MPV'}
                    value={singleName}
                    onChange={e => setSingleName(e.target.value)}
                  />
                  <SelectField
                    wrapperClassName="shrink-0"
                    iconClassName="right-2 h-4 w-4 text-teal-dark"
                    aria-label={vi ? 'Ngôn ngữ nhập tên xe' : 'Name language'}
                    value={nameLang}
                    onChange={e => setNameLang(e.target.value as 'vi' | 'en')}
                    className="min-h-[2.6rem] rounded-xl border border-sand bg-ivory pl-3 pr-7 text-sm font-semibold text-teal-dark focus:border-teal focus:outline-none"
                  >
                    <option value="vi">VI</option>
                    <option value="en">EN</option>
                  </SelectField>
                </div>
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Số chỗ' : 'Seats'}
                <SelectField
                  className={fieldCls}
                  value={editing.seats}
                  onChange={e => setEditing({ ...editing, seats: Number(e.target.value) as Vehicle['seats'] })}
                >
                  <option value={4}>4 {vi ? 'chỗ' : 'seats'}</option>
                  <option value={7}>7 {vi ? 'chỗ' : 'seats'}</option>
                  <option value={9}>9 {vi ? 'chỗ' : 'seats'}</option>
                  <option value={16}>16 {vi ? 'chỗ' : 'seats'}</option>
                </SelectField>
              </label>
              <div>
                <label className="block text-sm font-medium">
                  {vi ? 'Ảnh xe' : 'Vehicle Image'}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    className={`${fieldCls} mt-0 flex-1`}
                    placeholder={vi ? 'Chọn ảnh hoặc dán link...' : 'Pick or paste URL...'}
                    value={editing.image}
                    onChange={e => setEditing({ ...editing, image: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="shrink-0 rounded-xl border border-teal bg-teal/5 px-3 py-2 text-xs font-semibold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {vi ? 'Chọn ảnh' : 'Pick'}
                  </button>
                </div>
              </div>
              {editing.image.trim() && (
                <div className="sm:col-span-2">
                  <img
                    src={editing.image.trim()}
                    alt={vi ? 'Xem trước ảnh xe' : 'Vehicle preview'}
                    className="h-28 w-44 rounded-xl border border-sand bg-ivory object-cover"
                  />
                </div>
              )}
              <label className="text-sm font-medium">
                {vi ? 'Sức chứa (VI)' : 'Capacity (VI)'}
                <input
                  className={fieldCls}
                  placeholder={vi ? 'VD: Tối đa 6 khách' : 'e.g. Tối đa 6 khách'}
                  value={editing.passengersLabelVi}
                  onChange={e => setEditing({ ...editing, passengersLabelVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Hành lý (VI)' : 'Luggage (VI)'}
                <input
                  className={fieldCls}
                  placeholder={vi ? 'VD: 4 vali tiêu chuẩn' : 'e.g. 4 vali tiêu chuẩn'}
                  value={editing.luggageVi}
                  onChange={e => setEditing({ ...editing, luggageVi: e.target.value })}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Tiện ích (VI, mỗi dòng 1 mục)' : 'Features (VI, one per line)'}
                <textarea
                  rows={3}
                  className={fieldCls}
                  placeholder={vi ? 'VD:\nĐiều hòa mát lạnh\nNước suối miễn phí' : 'e.g.\nĐiều hòa mát lạnh'}
                  value={featuresVi}
                  onChange={e => setFeaturesVi(e.target.value)}
                />
              </label>
              <label className="text-sm font-medium">
                {vi ? 'Tiện ích (EN)' : 'Features (EN)'}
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
              <button type="button" disabled={saving} onClick={requestClose} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold disabled:opacity-50">
                {vi ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" disabled={saving} className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white disabled:opacity-60">
                {saving
                  ? vi ? 'Đang dịch & lưu...' : 'Translating & saving...'
                  : isNew ? (vi ? 'Thêm xe' : 'Add Vehicle') : (vi ? 'Lưu xe' : 'Save Vehicle')}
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

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={vi ? 'Xác nhận xóa xe' : 'Confirm delete vehicle'}
        message={
          confirmDelete
            ? vi
              ? `Bạn có chắc chắn muốn xóa xe "${confirmDelete.nameVi || confirmDelete.nameEn}"?`
              : `Delete vehicle "${confirmDelete.nameEn || confirmDelete.nameVi}"?`
            : ''
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) onDelete(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />

      <ConfirmModal
        open={confirmDiscard}
        variant="warning"
        title={vi ? 'Bỏ thay đổi chưa lưu?' : 'Discard unsaved changes?'}
        message={
          vi
            ? 'Bạn đang nhập dở thông tin xe. Đóng cửa sổ sẽ làm mất các thay đổi chưa lưu.'
            : 'You have unsaved vehicle changes. Closing now will discard them.'
        }
        confirmLabel={vi ? 'Đóng & bỏ thay đổi' : 'Discard & close'}
        cancelLabel={vi ? 'Tiếp tục nhập' : 'Keep editing'}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false)
          setEditing(null)
          setIsNew(false)
        }}
      />
    </div>
  )
}

/* ------------------- REVIEWS CMS ------------------- */
export function ReviewsManager({
  reviews,
  onSave,
  onDelete,
  onSyncHomepage,
  onCleanupLegacy,
  canWrite = true,
  canDelete = true,
}: {
  reviews: (Review & { published?: boolean })[]
  onSave: (review: Review & { published?: boolean }) => void
  onDelete: (id: string) => void
  onSyncHomepage?: (missing: (Review & { published?: boolean })[]) => Promise<void> | void
  onCleanupLegacy?: (legacyIds: string[]) => Promise<void> | void
  canWrite?: boolean
  canDelete?: boolean
}) {
  const { lang } = useI18n()
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<(Review & { published?: boolean }) | null>(null)
  const [initialSnapshot, setInitialSnapshot] = useState('')
  const [reviewLang, setReviewLang] = useState<'en' | 'vi' | 'other'>('en')
  const [singleText, setSingleText] = useState('')
  const [bilingualMode, setBilingualMode] = useState(false)
  const [translatingPair, setTranslatingPair] = useState<'vi-to-en' | 'en-to-vi' | null>(null)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [cleaning, setCleaning] = useState(false)
  const [confirmCleanup, setConfirmCleanup] = useState(false)
  const [filterMode, setFilterMode] = useState<'all' | 'photo' | 'text' | 'highlight'>('all')
  const [showPicker, setShowPicker] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<(Review & { published?: boolean }) | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [showGenerator, setShowGenerator] = useState(false)
  const [genCount, setGenCount] = useState(3)
  const [genLang, setGenLang] = useState<'mix' | 'vi' | 'en'>('mix')
  const [genDrafts, setGenDrafts] = useState<(Review & { published?: boolean })[]>([])

  const existingIds = useMemo(() => new Set(reviews.map(r => r.id)), [reviews])
  const missingHomepage = useMemo(
    () =>
      defaultReviews
        .filter(dr => !existingIds.has(dr.id))
        .map(dr => ({ ...dr, isSample: false, published: true })),
    [existingIds]
  )
  const legacyRows = useMemo(() => {
    const hasCanonical = reviews.some(
      r => isCanonicalKosmo(r) && !r.isSample && !String(r.id).startsWith('sample-')
    )
    return reviews.filter(
      r =>
        r.isSample ||
        String(r.id).startsWith('sample-') ||
        isLegacyDupKosmo(r, hasCanonical)
    )
  }, [reviews])

  const photoCount = useMemo(() => reviews.filter(r => Boolean(r.imageUrl)).length, [reviews])
  const textCount = useMemo(() => reviews.filter(r => !r.imageUrl).length, [reviews])
  const highlightCount = useMemo(() => reviews.filter(r => Boolean(r.isHighlight)).length, [reviews])

  const filteredReviews = useMemo(() => {
    if (filterMode === 'photo') return reviews.filter(r => Boolean(r.imageUrl))
    if (filterMode === 'text') return reviews.filter(r => !r.imageUrl)
    if (filterMode === 'highlight') return reviews.filter(r => Boolean(r.isHighlight))
    return reviews
  }, [reviews, filterMode])

  const pager = usePagination(filteredReviews, 6)

  const currentSnapshot = useMemo(
    () => JSON.stringify({ editing, reviewLang, singleText, bilingualMode }),
    [editing, reviewLang, singleText, bilingualMode]
  )

  const requestClose = () => {
    if (editing && currentSnapshot !== initialSnapshot) {
      setConfirmDiscard(true)
      return
    }
    setEditing(null)
  }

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
    const isPressItem =
      String(review.id || '').startsWith('press-') ||
      Boolean(review.channel?.toLowerCase().includes('press'))
    const hasBothLanguages =
      Boolean(review.text?.trim()) &&
      Boolean(review.textVi?.trim()) &&
      review.text.trim() !== review.textVi.trim()
    const nextBilingual = isPressItem || hasBothLanguages
    const nextText = inferred === 'vi' ? review.textVi || review.text || '' : review.text || review.textVi || ''
    const clone: Review & { published?: boolean } = {
      ...review,
      rating: review.rating || 5,
      isHighlight: Boolean(review.isHighlight),
    }
    setReviewLang(inferred)
    setBilingualMode(nextBilingual)
    setSingleText(nextText)
    setEditing(clone)
    setInitialSnapshot(
      JSON.stringify({ editing: clone, reviewLang: inferred, singleText: nextText, bilingualMode: nextBilingual })
    )
  }

  const generateDrafts = (count: number, languageMode: 'mix' | 'vi' | 'en') => {
    const filtered =
      languageMode === 'mix'
        ? GENERATED_POOL
        : GENERATED_POOL.filter(x => x.sourceLang === languageMode)
    const pool = filtered.length > 0 ? filtered : GENERATED_POOL
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(count, pool.length))
    const ts = Date.now().toString(36)
    setGenDrafts(
      shuffled.map((item, idx) => ({
        id: `rev-gen-${ts}-${idx}`,
        name: item.name,
        country: item.country,
        category: item.category,
        channel: item.channel,
        rating: item.rating,
        text: item.textEn,
        textVi: item.textVi,
        sourceLang: item.sourceLang,
        isHighlight: false,
        isSample: false,
        published: true,
      }))
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    const normalizeDashes = (s: string) => s.replace(/[\u2013\u2014]/g, '-')

    if (bilingualMode) {
      const textEn = normalizeDashes((editing.text || '').trim())
      const textVi = normalizeDashes((editing.textVi || '').trim())
      if (!textEn && !textVi && !editing.imageUrl?.trim()) return
      setSaving(true)
      try {
        onSave({
          ...editing,
          name: normalizeDashes(editing.name.trim()),
          sourceLang: editing.sourceLang || 'en',
          rating: Math.min(5, Math.max(1, Number(editing.rating) || 5)),
          imageUrl: editing.imageUrl?.trim() || undefined,
          isHighlight: Boolean(editing.isHighlight),
          text: textEn || textVi,
          textVi: textVi || textEn,
        })
        setEditing(null)
      } finally {
        setSaving(false)
      }
      return
    }

    const raw = normalizeDashes(singleText.trim())
    if (!raw && !editing.imageUrl?.trim()) return
    setSaving(true)
    try {
      let textEn = raw
      let textVi = raw
      if (raw) {
        if (reviewLang === 'vi') {
          textVi = raw
          textEn = normalizeDashes(await translateText(raw, 'vi', 'en'))
        } else if (reviewLang === 'en') {
          textEn = raw
          textVi = normalizeDashes(await translateText(raw, 'en', 'vi'))
        } else {
          const [trEn, trVi] = await Promise.all([
            translateText(raw, 'other', 'en'),
            translateText(raw, 'other', 'vi'),
          ])
          textEn = normalizeDashes(trEn || raw)
          textVi = normalizeDashes(trVi || raw)
        }
      }
      onSave({
        ...editing,
        name: normalizeDashes(editing.name.trim()),
        sourceLang: reviewLang,
        rating: Math.min(5, Math.max(1, Number(editing.rating) || 5)),
        imageUrl: editing.imageUrl?.trim() || undefined,
        isHighlight: Boolean(editing.isHighlight),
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
            {vi ? 'Quản lý đánh giá' : 'Guest Reviews'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Chỉ cần nhập 1 ngôn ngữ gốc (hệ thống tự dịch), đính kèm ảnh chụp tin nhắn / bài báo và bật Highlight để hiển thị nổi bật.'
              : 'Enter reviews in one language (auto-translated), attach screenshots or press clippings, and toggle Highlight for featured display.'}
          </p>
        </div>
        {canWrite && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                generateDrafts(genCount, genLang)
                setShowGenerator(true)
              }}
              className="rounded-full border border-teal bg-white px-4 py-2.5 text-sm font-bold text-teal-dark shadow-sm transition hover:bg-teal/5"
            >
              {vi ? 'Tạo mẫu tin nhắn khách' : 'Generate messages'}
            </button>
            <button
              type="button"
              onClick={() =>
                openEditor(
                  {
                    id: `rev-${Date.now().toString(36)}`,
                    name: '',
                    country: '',
                    category: 'City Tours',
                    channel: 'WhatsApp',
                    rating: 5,
                    text: '',
                    textVi: '',
                    imageUrl: '',
                    isHighlight: false,
                    sourceLang: vi ? 'vi' : 'en',
                    isSample: false,
                    published: true,
                  },
                  vi ? 'vi' : 'en'
                )
              }
              className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
            >
              {vi ? 'Thêm đánh giá' : 'Add Review'}
            </button>
          </div>
        )}
      </div>

      {(missingHomepage.length > 0 || legacyRows.length > 0) && (canWrite || canDelete) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber/60 bg-amber-soft/55 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1 text-sm text-ink">
            {missingHomepage.length > 0 && (
              <p className="font-bold">
                {vi
                  ? `Phát hiện ${missingHomepage.length}/${defaultReviews.length} đánh giá hình ảnh & văn bản trên trang chủ chưa được đồng bộ vào Admin.`
                  : `${missingHomepage.length}/${defaultReviews.length} photo & text reviews shown on the homepage are not synced into Admin yet.`}
              </p>
            )}
            <p className="text-xs leading-relaxed text-ink/80">
              {vi
                ? 'Trang chủ đang hiển thị bộ đánh giá mặc định tích hợp sẵn vì cơ sở dữ liệu chưa có đầy đủ. Nhấn nút bên cạnh để đưa toàn bộ vào Admin để sửa, ẩn, bật Highlight hoặc xóa trực tiếp.'
                : 'The homepage falls back to built-in reviews until they are saved in the database. Sync them into Admin to edit, hide, pin, or delete directly.'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {missingHomepage.length > 0 && canWrite && onSyncHomepage && (
              <button
                type="button"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true)
                  try {
                    await onSyncHomepage(missingHomepage)
                  } finally {
                    setSyncing(false)
                  }
                }}
                className="rounded-full bg-teal-dark px-4 py-2 text-xs font-bold text-ivory shadow-sm transition hover:bg-teal disabled:opacity-60"
              >
                {syncing
                  ? vi
                    ? 'Đang đồng bộ...'
                    : 'Syncing...'
                  : vi
                    ? `Đồng bộ ${missingHomepage.length} đánh giá trang chủ`
                    : `Sync ${missingHomepage.length} homepage reviews`}
              </button>
            )}
            {legacyRows.length > 0 && canDelete && onCleanupLegacy && (
              <button
                type="button"
                disabled={cleaning}
                onClick={() => setConfirmCleanup(true)}
                className="rounded-full border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
              >
                {cleaning
                  ? vi
                    ? 'Đang xóa...'
                    : 'Cleaning...'
                  : vi
                    ? `Xóa ${legacyRows.length} đánh giá mẫu cũ`
                    : `Remove ${legacyRows.length} legacy samples`}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', vi ? `Tất cả (${reviews.length})` : `All (${reviews.length})`],
            ['photo', vi ? `Hình ảnh / Báo chí (${photoCount})` : `Photos & Press (${photoCount})`],
            ['text', vi ? `Nhận xét chữ (${textCount})` : `Text reviews (${textCount})`],
            ['highlight', vi ? `Nổi bật (${highlightCount})` : `Highlight (${highlightCount})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setFilterMode(key)
              pager.setPage(1)
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              filterMode === key
                ? 'bg-teal-dark text-ivory shadow-sm'
                : 'border border-sand bg-white text-ink/80 hover:border-teal hover:text-teal-dark'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {pager.pageItems.map(r => (
          <div
            key={r.id}
            className={`rounded-2xl border bg-white p-4 shadow-sm ${
              r.isHighlight ? 'border-2 border-amber/70' : 'border-sand'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-base font-bold text-ink">
                  {r.name}{' '}
                  <span className="font-normal text-ink/65">
                    ({r.country}) - {vi ? categoryLabelsVi[r.category] : r.category}
                  </span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <StarDisplay count={r.rating} />
                  {r.isHighlight && (
                    <span className="rounded bg-amber px-2 py-0.5 text-xs font-bold text-ink">
                      {vi ? 'Highlight / Nổi bật' : 'Highlight'}
                    </span>
                  )}
                  {r.channel && (
                    <span className="rounded bg-teal/10 px-2 py-0.5 text-xs font-semibold text-teal-dark">
                      {r.channel}
                    </span>
                  )}
                  {r.isSample && (
                    <span className="rounded bg-amber-soft px-2 py-0.5 text-xs font-bold text-ink">
                      {vi ? 'Đánh giá mẫu' : 'Sample'}
                    </span>
                  )}
                  {r.published === false && (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">
                      {vi ? 'Đang ẩn' : 'Hidden'}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {canWrite && (
                  <>
                    <button
                      type="button"
                      onClick={() => onSave({ ...r, isHighlight: !r.isHighlight })}
                      className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                        r.isHighlight
                          ? 'border-amber bg-amber/25 text-ink hover:bg-amber/40'
                          : 'border-sand bg-ivory text-ink/75 hover:border-amber'
                      }`}
                    >
                      {r.isHighlight ? (vi ? 'Bỏ Highlight' : 'Unpin') : 'Highlight'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSave({ ...r, published: r.published === false })}
                      className="rounded-full border border-sand bg-ivory px-3 py-1 text-xs font-semibold hover:border-teal"
                    >
                      {r.published === false ? (vi ? 'Hiện' : 'Show') : (vi ? 'Ẩn' : 'Hide')}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditor(r)}
                      className="rounded-full border border-teal bg-teal/5 px-3 py-1 text-xs font-semibold text-teal-dark hover:bg-teal hover:text-white"
                    >
                      {vi ? 'Sửa' : 'Edit'}
                    </button>
                  </>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(r)}
                    className="rounded-full border border-red-200 bg-red-50/60 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    {vi ? 'Xóa' : 'Delete'}
                  </button>
                )}
              </div>
            </div>
            {r.imageUrl && (
              <img
                src={r.imageUrl}
                alt={r.name}
                className="mt-3 max-h-48 w-full rounded-xl border border-sand bg-ivory object-cover object-top"
              />
            )}
            {(r.textVi || r.text) && (
              <>
                <p className="mt-2.5 text-sm leading-relaxed text-ink/90">{vi ? r.textVi || r.text : r.text || r.textVi}</p>
                {r.text && r.textVi && r.text !== r.textVi && (
                  <p className="mt-1 text-xs italic text-ink/60">{vi ? r.text : r.textVi}</p>
                )}
              </>
            )}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={requestClose}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {vi ? 'Thêm / Sửa đánh giá' : 'Add / Edit Review'}
              </h3>
              <button type="button" onClick={requestClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg hover:border-teal">×</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">
                {vi ? 'Tên khách / Nguồn' : 'Guest Name / Outlet'} <span className="text-red-600">*</span>
                <input
                  required
                  className={fieldCls}
                  placeholder={vi ? 'VD: Gia đình anh Minh / Báo Kosmo!' : 'e.g. Anna & Jakub / Kosmo!'}
                  value={editing.name}
                  onChange={e => setEditing({ ...editing, name: e.target.value })}
                />
              </label>
              <div className="text-sm font-medium">
                <label htmlFor="review-country-input">
                  {vi ? 'Quốc gia' : 'Country'} <span className="text-red-600">*</span>
                </label>
                <SearchableCombobox
                  id="review-country-input"
                  required
                  value={editing.country}
                  onChange={val => setEditing({ ...editing, country: val })}
                  options={getCountryOptions(vi ? 'vi' : 'en')}
                  inputClassName={fieldCls}
                  suggestedLabel={vi ? 'Chọn hoặc gõ tên quốc gia' : 'Select or type country'}
                  emptyText={
                    vi
                      ? 'Không có trong danh sách - giữ nguyên tên bạn vừa nhập.'
                      : 'Not in list - your custom country will be kept.'
                  }
                  placeholder={vi ? 'VD: Malaysia, Poland, Việt Nam...' : 'e.g. Malaysia, Poland, Vietnam...'}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                {vi ? 'Nhóm tour' : 'Tour Category'}
                <SelectField className={fieldCls} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Category })}>
                  {categories.map(c => (
                    <option key={c} value={c}>{vi ? categoryLabelsVi[c] : c}</option>
                  ))}
                </SelectField>
              </label>
              <label className="block text-sm font-medium">
                {vi ? 'Kênh đánh giá' : 'Channel'}
                <SelectField
                  className={fieldCls}
                  value={editing.channel || 'WhatsApp'}
                  onChange={e => setEditing({ ...editing, channel: e.target.value })}
                >
                  {editing.channel && !(REVIEW_CHANNELS as readonly string[]).includes(editing.channel) && (
                    <option value={editing.channel}>{editing.channel}</option>
                  )}
                  {REVIEW_CHANNELS.map(ch => (
                    <option key={ch} value={ch}>{ch}</option>
                  ))}
                </SelectField>
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <div>
                <span className="block text-sm font-medium">{vi ? 'Số sao đánh giá' : 'Star Rating'}</span>
                <div className="mt-1.5 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setEditing({ ...editing, rating: star })}
                      aria-label={`${star} stars`}
                      className="rounded p-1 transition hover:scale-110"
                    >
                      <svg
                        className={`h-6 w-6 ${star <= (editing.rating || 5) ? 'fill-amber text-amber' : 'fill-sand text-sand'}`}
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14l-5-4.87 7.1-1.01L12 2z" />
                      </svg>
                    </button>
                  ))}
                  <span className="ml-1 text-xs font-bold text-ink/70">{editing.rating || 5}/5</span>
                </div>
              </div>
              <label className="block text-sm font-medium">
                {vi ? 'Ngôn ngữ nội dung' : 'Review Language'}
                <SelectField
                  className={fieldCls}
                  value={reviewLang}
                  onChange={e => setReviewLang(e.target.value as 'en' | 'vi' | 'other')}
                >
                  <option value="vi">{vi ? 'Tiếng Việt (VI)' : 'Vietnamese (VI)'}</option>
                  <option value="en">{vi ? 'Tiếng Anh (EN)' : 'English (EN)'}</option>
                  <option value="other">{vi ? 'Ngôn ngữ khác (tự dịch)' : 'Other (auto-translate)'}</option>
                </SelectField>
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium">
                {vi ? 'Ảnh chụp tin nhắn / bài báo (tùy chọn)' : 'Screenshot / Press image (optional)'}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  className={`${fieldCls} mt-0 flex-1`}
                  placeholder={vi ? 'Dán link ảnh hoặc bấm Chọn / Tải ảnh' : 'Paste URL or click Pick / Upload'}
                  value={editing.imageUrl || ''}
                  onChange={e => setEditing({ ...editing, imageUrl: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPicker(true)}
                  className="shrink-0 rounded-xl border border-teal bg-teal/5 px-3 py-2 text-xs font-semibold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {vi ? 'Chọn / Tải ảnh' : 'Pick / Upload'}
                </button>
              </div>
              {editing.imageUrl?.trim() && (
                <img
                  src={editing.imageUrl.trim()}
                  alt={vi ? 'Xem trước ảnh đánh giá' : 'Review image preview'}
                  className="mt-2 max-h-40 w-full rounded-xl border border-sand bg-ivory object-contain"
                />
              )}
            </div>
            <div className="rounded-xl border border-sand bg-ivory/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">
                  {vi ? 'Nội dung hiển thị (VI / EN)' : 'Review Content (VI / EN)'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (!bilingualMode) {
                      const nextVi =
                        reviewLang === 'vi' ? singleText : editing.textVi || singleText
                      const nextEn =
                        reviewLang === 'en' ? singleText : editing.text || singleText
                      setEditing({ ...editing, text: nextEn, textVi: nextVi })
                      setBilingualMode(true)
                    } else {
                      const nextSingle =
                        reviewLang === 'vi'
                          ? editing.textVi || editing.text || ''
                          : editing.text || editing.textVi || ''
                      setSingleText(nextSingle)
                      setBilingualMode(false)
                    }
                  }}
                  className="rounded-full border border-teal/35 bg-white px-3 py-1 text-xs font-semibold text-teal-dark transition hover:border-teal hover:bg-teal hover:text-white"
                >
                  {bilingualMode
                    ? vi
                      ? 'Chuyển sang nhập 1 ngôn ngữ'
                      : 'Switch to single language'
                    : vi
                      ? 'Chỉnh sửa riêng VI / EN'
                      : 'Edit VI / EN separately'}
                </button>
              </div>

              {bilingualMode ? (
                <div className="mt-3 space-y-3">
                  {(editing.channel?.toLowerCase().includes('press') ||
                    String(editing.id || '').startsWith('press-')) && (
                    <p className="rounded-lg border border-amber/40 bg-amber/10 px-3 py-2 text-xs leading-relaxed text-ink/85">
                      {vi
                        ? 'Mẹo bài báo: Dòng 1 là ngày đăng & chuyên mục. Mỗi dòng tiếp theo sẽ hiển thị thành 1 ý gạch đầu dòng sắc nét.'
                        : 'Press card tip: Line 1 is the date & section subtitle. Each following line renders as a crisp bullet point.'}
                    </p>
                  )}
                  <label className="block text-sm font-medium">
                    <span className="flex items-center justify-between gap-2">
                      <span>{vi ? 'Nội dung tiếng Việt (VI)' : 'Vietnamese content (VI)'}</span>
                      <button
                        type="button"
                        disabled={translatingPair !== null || !(editing.text || '').trim()}
                        onClick={async () => {
                          setTranslatingPair('en-to-vi')
                          try {
                            const translated = await translateText(editing.text || '', 'en', 'vi')
                            if (translated) setEditing(prev => (prev ? { ...prev, textVi: translated } : prev))
                          } finally {
                            setTranslatingPair(null)
                          }
                        }}
                        className="text-xs font-semibold text-teal-dark hover:underline disabled:opacity-45"
                      >
                        {translatingPair === 'en-to-vi'
                          ? vi
                            ? 'Đang dịch...'
                            : 'Translating...'
                          : vi
                            ? 'Tự dịch từ EN'
                            : 'Translate from EN'}
                      </button>
                    </span>
                    <textarea
                      rows={5}
                      className={fieldCls}
                      placeholder={
                        vi
                          ? 'Dòng 1: Chủ nhật, ngày 21 tháng 9 năm 2025 - Chuyên mục...'
                          : 'Line 1: Date & section...\nBullet 1...\nBullet 2...'
                      }
                      value={editing.textVi || ''}
                      onChange={e => setEditing({ ...editing, textVi: e.target.value })}
                    />
                  </label>
                  <label className="block text-sm font-medium">
                    <span className="flex items-center justify-between gap-2">
                      <span>{vi ? 'Nội dung tiếng Anh (EN)' : 'English content (EN)'}</span>
                      <button
                        type="button"
                        disabled={translatingPair !== null || !(editing.textVi || '').trim()}
                        onClick={async () => {
                          setTranslatingPair('vi-to-en')
                          try {
                            const translated = await translateText(editing.textVi || '', 'vi', 'en')
                            if (translated) setEditing(prev => (prev ? { ...prev, text: translated } : prev))
                          } finally {
                            setTranslatingPair(null)
                          }
                        }}
                        className="text-xs font-semibold text-teal-dark hover:underline disabled:opacity-45"
                      >
                        {translatingPair === 'vi-to-en'
                          ? vi
                            ? 'Đang dịch...'
                            : 'Translating...'
                          : vi
                            ? 'Tự dịch từ VI'
                            : 'Translate from VI'}
                      </button>
                    </span>
                    <textarea
                      rows={5}
                      className={fieldCls}
                      placeholder={
                        vi
                          ? 'Line 1: Sunday, 21 September 2025 - Travel Section...'
                          : 'Line 1: Date & section...\nBullet 1...\nBullet 2...'
                      }
                      value={editing.text || ''}
                      onChange={e => setEditing({ ...editing, text: e.target.value })}
                    />
                  </label>
                </div>
              ) : (
                <label className="mt-2.5 block text-sm font-medium">
                  <textarea
                    rows={4}
                    className={fieldCls}
                    placeholder={
                      vi
                        ? 'Nhập nội dung đánh giá gốc của khách (có thể để trống nếu chỉ đăng ảnh bài báo / tin nhắn)...'
                        : 'Enter original guest review (optional when uploading screenshot/press clipping)...'
                    }
                    value={singleText}
                    onChange={e => setSingleText(e.target.value)}
                  />
                </label>
              )}
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2 font-semibold text-teal-dark">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isHighlight)}
                  onChange={e => setEditing({ ...editing, isHighlight: e.target.checked })}
                />
                {vi ? 'Highlight (hiển thị nổi bật)' : 'Highlight (featured)'}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editing.published !== false}
                  onChange={e => setEditing({ ...editing, published: e.target.checked })}
                />
                {vi ? 'Công khai' : 'Published'}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editing.isSample)}
                  onChange={e => setEditing({ ...editing, isSample: e.target.checked })}
                />
                {vi ? 'Là đánh giá mẫu' : 'Mark as sample'}
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" disabled={saving} onClick={requestClose} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold disabled:opacity-50">
                {vi ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" disabled={saving} className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white disabled:opacity-60">
                {saving ? (vi ? 'Đang dịch & lưu...' : 'Translating & saving...') : (vi ? 'Lưu' : 'Save')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Generate Guest Message Drafts Modal */}
      {showGenerator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={() => setShowGenerator(false)}>
          <div
            onClick={e => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {vi ? 'Tạo mẫu tin nhắn khách kèm sao' : 'Generate guest message cards'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGenerator(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg hover:border-teal"
              >
                ×
              </button>
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="text-xs font-semibold text-ink">
                {vi ? 'Số lượng' : 'Count'}
                <SelectField
                  wrapperClassName="mt-1"
                  value={genCount}
                  onChange={e => {
                    const n = Number(e.target.value)
                    setGenCount(n)
                    generateDrafts(n, genLang)
                  }}
                  className="block rounded-xl border border-sand bg-ivory py-2 pl-3 pr-8 text-sm font-semibold"
                >
                  <option value={3}>3</option>
                  <option value={5}>5</option>
                  <option value={8}>8</option>
                </SelectField>
              </label>
              <label className="text-xs font-semibold text-ink">
                {vi ? 'Ngôn ngữ' : 'Language'}
                <SelectField
                  wrapperClassName="mt-1"
                  value={genLang}
                  onChange={e => {
                    const mode = e.target.value as 'mix' | 'vi' | 'en'
                    setGenLang(mode)
                    generateDrafts(genCount, mode)
                  }}
                  className="block rounded-xl border border-sand bg-ivory py-2 pl-3 pr-8 text-sm font-semibold"
                >
                  <option value="mix">{vi ? 'Hỗn hợp (VI + EN)' : 'Mixed (VI + EN)'}</option>
                  <option value="vi">{vi ? 'Tiếng Việt' : 'Vietnamese'}</option>
                  <option value="en">{vi ? 'Tiếng Anh' : 'English'}</option>
                </SelectField>
              </label>
              <button
                type="button"
                onClick={() => generateDrafts(genCount, genLang)}
                className="rounded-full border border-teal px-4 py-2 text-xs font-bold text-teal-dark hover:bg-teal/5"
              >
                {vi ? 'Đổi mẫu khác' : 'Shuffle drafts'}
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {genDrafts.map(d => (
                <div key={d.id} className="rounded-xl border border-sand bg-ivory/60 p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-ink">{d.name}</span>
                      <span className="text-xs text-ink/65">({d.country})</span>
                      {d.channel && <span className="rounded bg-teal/10 px-2 py-0.5 text-[11px] font-semibold text-teal-dark">{d.channel}</span>}
                      <StarDisplay count={d.rating} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setGenDrafts(prev => prev.filter(x => x.id !== d.id))}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      {vi ? 'Bỏ' : 'Remove'}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink/85">{vi ? d.textVi : d.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-sand pt-4">
              <button
                type="button"
                onClick={() => setShowGenerator(false)}
                className="rounded-full border border-sand px-5 py-2 text-sm font-semibold"
              >
                {vi ? 'Đóng' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={genDrafts.length === 0}
                onClick={() => {
                  genDrafts.forEach(item => onSave(item))
                  setShowGenerator(false)
                }}
                className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white hover:bg-teal-dark disabled:opacity-50"
              >
                {vi ? `Thêm ${genDrafts.length} tin nhắn` : `Add ${genDrafts.length} messages`}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPicker && editing && (
        <MediaPickerModal
          onSelect={url => setEditing(prev => (prev ? { ...prev, imageUrl: url } : null))}
          onClose={() => setShowPicker(false)}
        />
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={vi ? 'Xác nhận xóa đánh giá' : 'Confirm delete review'}
        message={
          confirmDelete
            ? vi
              ? `Bạn có chắc chắn muốn xóa đánh giá của "${confirmDelete.name}"?`
              : `Delete review by "${confirmDelete.name}"?`
            : ''
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) onDelete(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />

      <ConfirmModal
        open={confirmCleanup}
        title={vi ? 'Xóa đánh giá mẫu cũ' : 'Remove legacy sample reviews'}
        message={
          vi
            ? `Xóa ${legacyRows.length} dòng đánh giá mẫu/trùng lặp cũ (Sample guest / bản trùng báo Kosmo)? Thao tác không thể hoàn tác.`
            : `Delete ${legacyRows.length} legacy sample/duplicate rows? This cannot be undone.`
        }
        onCancel={() => setConfirmCleanup(false)}
        onConfirm={async () => {
          setConfirmCleanup(false)
          if (!onCleanupLegacy) return
          setCleaning(true)
          try {
            await onCleanupLegacy(legacyRows.map(r => r.id))
          } finally {
            setCleaning(false)
          }
        }}
      />

      <ConfirmModal
        open={confirmDiscard}
        variant="warning"
        title={vi ? 'Bỏ thay đổi chưa lưu?' : 'Discard unsaved changes?'}
        message={
          vi
            ? 'Bạn đang nhập dở đánh giá. Đóng cửa sổ sẽ làm mất các thay đổi chưa lưu.'
            : 'You have unsaved review changes. Closing now will discard them.'
        }
        confirmLabel={vi ? 'Đóng & bỏ thay đổi' : 'Discard & close'}
        cancelLabel={vi ? 'Tiếp tục nhập' : 'Keep editing'}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false)
          setEditing(null)
        }}
      />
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
  const vi = lang === 'vi'
  const [editing, setEditing] = useState<(FaqItem & { published?: boolean }) | null>(null)
  const [initialSnapshot, setInitialSnapshot] = useState('')
  const [isNew, setIsNew] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<(FaqItem & { published?: boolean }) | null>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const pager = usePagination(faqs, 6)

  const requestClose = () => {
    if (editing && JSON.stringify(editing) !== initialSnapshot) {
      setConfirmDiscard(true)
      return
    }
    setEditing(null)
    setIsNew(false)
  }

  const openFaq = (item: FaqItem & { published?: boolean }, creating: boolean) => {
    setIsNew(creating)
    setEditing({ ...item })
    setInitialSnapshot(JSON.stringify(item))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    onSave(editing)
    setEditing(null)
    setIsNew(false)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
            {vi ? 'Quản lý câu hỏi thường gặp' : 'FAQs Management'}
          </h1>
          <p className="mt-1 text-sm font-medium text-ink/80">
            {vi
              ? 'Quản lý câu hỏi thường gặp (tự động đồng bộ Schema.org FAQPage SEO trên Google).'
              : 'Manage frequently asked questions synced automatically with Google FAQPage Schema.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openFaq(
              {
                id: `faq-${Date.now().toString(36)}`,
                topic: 'Booking',
                qEn: '',
                qVi: '',
                aEn: '',
                aVi: '',
                published: true,
              },
              true
            )
          }
          className="rounded-full bg-teal px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark"
        >
          {vi ? 'Thêm câu hỏi' : 'Add FAQ'}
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
                  {f.published === false ? (vi ? 'Hiện' : 'Show') : (vi ? 'Ẩn' : 'Hide')}
                </button>
                <button
                  type="button"
                  onClick={() => openFaq(f, false)}
                  className="rounded-full border border-teal bg-teal/5 px-3.5 py-1.5 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                >
                  {vi ? 'Sửa' : 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(f)}
                  className="rounded-full border border-red-200 bg-red-50/60 px-3.5 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  {vi ? 'Xóa' : 'Delete'}
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-base font-bold text-ink">{vi ? f.qVi : f.qEn}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/85">{vi ? f.aVi : f.aEn}</p>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm" onClick={requestClose}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {isNew ? (vi ? 'Thêm câu hỏi mới' : 'Add New FAQ') : (vi ? 'Sửa câu hỏi' : 'Edit FAQ')}
              </h3>
              <button type="button" onClick={requestClose} className="flex h-8 w-8 items-center justify-center rounded-full border border-sand text-lg hover:border-teal">×</button>
            </div>
            <label className="block text-sm font-medium">
              {vi ? 'Chủ đề (Đặt chỗ / Giá / Xe riêng / Thời tiết...)' : 'Topic (Booking / Pricing / Cars / Weather...)'} <span className="text-red-600">*</span>
              <input required className={fieldCls} value={editing.topic} onChange={e => setEditing({ ...editing, topic: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {vi ? 'Câu hỏi (VI)' : 'Question (VI)'} <span className="text-red-600">*</span>
              <input required className={fieldCls} value={editing.qVi} onChange={e => setEditing({ ...editing, qVi: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {vi ? 'Trả lời (VI)' : 'Answer (VI)'} <span className="text-red-600">*</span>
              <textarea required rows={3} className={fieldCls} value={editing.aVi} onChange={e => setEditing({ ...editing, aVi: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {vi ? 'Câu hỏi (EN)' : 'Question (EN)'} <span className="text-red-600">*</span>
              <input required className={fieldCls} value={editing.qEn} onChange={e => setEditing({ ...editing, qEn: e.target.value })} />
            </label>
            <label className="block text-sm font-medium">
              {vi ? 'Trả lời (EN)' : 'Answer (EN)'} <span className="text-red-600">*</span>
              <textarea required rows={3} className={fieldCls} value={editing.aEn} onChange={e => setEditing({ ...editing, aEn: e.target.value })} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
              {vi ? 'Hiển thị trên website' : 'Show on website'}
            </label>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={requestClose} className="rounded-full border border-sand px-5 py-2 text-sm font-semibold">
                {vi ? 'Hủy' : 'Cancel'}
              </button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-sm font-bold text-white">
                {isNew ? (vi ? 'Thêm câu hỏi' : 'Add FAQ') : (vi ? 'Lưu câu hỏi' : 'Save FAQ')}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmDelete)}
        title={vi ? 'Xác nhận xóa câu hỏi' : 'Confirm delete FAQ'}
        message={
          confirmDelete
            ? vi
              ? `Bạn có chắc chắn muốn xóa câu hỏi "${confirmDelete.qVi || confirmDelete.qEn}"?`
              : `Delete FAQ "${confirmDelete.qEn || confirmDelete.qVi}"?`
            : ''
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) onDelete(confirmDelete.id)
          setConfirmDelete(null)
        }}
      />

      <ConfirmModal
        open={confirmDiscard}
        variant="warning"
        title={vi ? 'Bỏ thay đổi chưa lưu?' : 'Discard unsaved changes?'}
        message={
          vi
            ? 'Bạn đang nhập dở câu hỏi. Đóng cửa sổ sẽ làm mất các thay đổi chưa lưu.'
            : 'You have unsaved FAQ changes. Closing now will discard them.'
        }
        confirmLabel={vi ? 'Đóng & bỏ thay đổi' : 'Discard & close'}
        cancelLabel={vi ? 'Tiếp tục nhập' : 'Keep editing'}
        onCancel={() => setConfirmDiscard(false)}
        onConfirm={() => {
          setConfirmDiscard(false)
          setEditing(null)
          setIsNew(false)
        }}
      />
    </div>
  )
}
