import { FormEvent, useState } from 'react'
import { FaqItem } from '../../data/faqs'
import { Review } from '../../data/reviews'
import { categories, Category, Tour } from '../../data/tours'
import { Vehicle } from '../../data/vehicles'
import PriceDisplay from '../PriceDisplay'

const fieldCls =
  'mt-1 block min-h-[2.4rem] w-full rounded-lg border border-sand bg-ivory px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none'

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
  const [editing, setEditing] = useState<Tour | null>(null)
  const [stopsText, setStopsText] = useState('')
  const [includedEnText, setIncludedEnText] = useState('')
  const [includedViText, setIncludedViText] = useState('')
  const [excludedEnText, setExcludedEnText] = useState('')
  const [excludedViText, setExcludedViText] = useState('')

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
      nameVi: 'Tour rieng moi',
      category: 'City Tours',
      pricing: { mode: 'contact', unit: 'per_person', needsConfirmation: true },
      duration: 'Full day',
      durationVi: '1 ngay',
      departureTime: '08:00 (flexible)',
      departureTimeVi: '08:00 (linh hoat)',
      groupSize: '1-16 guests',
      groupSizeVi: '1-16 khach',
      vehicle: 'Private 4, 7, 9, or 16-seat car',
      vehicleVi: 'Xe rieng 4, 7, 9 hoac 16 cho',
      pickup: 'Hotel in Da Nang or Hoi An',
      pickupVi: 'Khach san tai Da Nang hoac Hoi An',
      summary: 'Customizable private tour in Central Vietnam.',
      summaryVi: 'Hanh trinh rieng linh hoat tai mien Trung Viet Nam.',
      description: 'Private tour tailored to your schedule.',
      descriptionVi: 'Tour rieng duoc thiet ke theo lich trinh cua ban.',
      image: '/images/danang-city.webp',
      imageAlt: 'DAD Explore private tour in Da Nang',
      imageAltVi: 'Tour rieng DAD Explore tai Da Nang',
      gallery: [{ src: '/images/danang-city.webp', alt: 'Tour cover', altVi: 'Anh tour' }],
      destinations: ['Da Nang'],
      stops: ['Stop 1', 'Stop 2'],
      itinerary: [],
      included: ['Private air-conditioned car', 'Bottled water'],
      includedVi: ['Xe rieng may lanh', 'Nuoc uong'],
      excluded: ['Personal expenses'],
      excludedVi: ['Chi phi ca nhan'],
      optionalServices: [],
      faqs: [],
      cancellationPolicyEn: 'Free reschedule up to 24h before departure.',
      cancellationPolicyVi: 'Ho tro doi lich mien phi truoc 24 gio.',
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
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink/75">Them, sua, bat/tat hien thi va toi uu SEO cho tung tour (cap nhat truc tiep ra website).</p>
        <button type="button" onClick={openNew} className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white hover:bg-teal-dark">
          + Them Tour moi
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {tours.map(t => (
          <div key={t.id} className="flex gap-4 rounded-2xl border border-sand bg-white p-4">
            <img src={t.image} alt={t.name} className="h-24 w-28 shrink-0 rounded-xl object-cover bg-sand" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${t.active === false ? 'bg-red-100 text-red-700' : 'bg-teal/15 text-teal-dark'}`}>
                  {t.active === false ? 'Dang an' : 'Dang hien'}
                </span>
                <PriceDisplay price={t.pricing} variant="inline" />
              </div>
              <h3 className="mt-1 truncate font-serif text-base font-bold text-ink">{t.nameVi}</h3>
              <p className="truncate text-xs text-ink/65">{t.name} | /tours/{t.slug}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => openEdit(t)} className="rounded-full border border-teal px-3 py-1 text-xs font-semibold text-teal hover:bg-teal hover:text-white">
                  Sua / SEO
                </button>
                <button
                  type="button"
                  onClick={() => onSave({ ...t, active: t.active === false ? true : false })}
                  className="rounded-full border border-sand px-3 py-1 text-xs font-medium hover:border-teal"
                >
                  {t.active === false ? 'Bat hien thi' : 'An tour'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Xoa tour "${t.name}"?`)) onDelete(t.id)
                  }}
                  className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Xoa
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onClick={() => setEditing(null)}>
          <form
            onSubmit={handleSubmit}
            onClick={e => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-xl font-bold text-teal-dark">Chinh sua Tour</h3>
              <button type="button" onClick={() => setEditing(null)} className="px-2 text-lg">x</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">
                Ten Tour (EN)
                <input required className={fieldCls} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Ten Tour (VI)
                <input required className={fieldCls} value={editing.nameVi} onChange={e => setEditing({ ...editing, nameVi: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                URL Slug
                <input required className={fieldCls} value={editing.slug} onChange={e => setEditing({ ...editing, slug: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Danh muc
                <select className={fieldCls} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Category })}>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium">
                Thoi luong (EN)
                <input className={fieldCls} value={editing.duration} onChange={e => setEditing({ ...editing, duration: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Thoi luong (VI)
                <input className={fieldCls} value={editing.durationVi} onChange={e => setEditing({ ...editing, durationVi: e.target.value })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Anh bia (URL hoac /images/...)
                <input className={fieldCls} value={editing.image} onChange={e => setEditing({ ...editing, image: e.target.value })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Tom tat (EN)
                <textarea rows={2} className={fieldCls} value={editing.summary} onChange={e => setEditing({ ...editing, summary: e.target.value })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Tom tat (VI)
                <textarea rows={2} className={fieldCls} value={editing.summaryVi} onChange={e => setEditing({ ...editing, summaryVi: e.target.value })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                Diem dung (moi dong 1 diem)
                <textarea rows={3} className={fieldCls} value={stopsText} onChange={e => setStopsText(e.target.value)} />
              </label>
              <label className="text-xs font-medium">
                Bao gom (VI, moi dong 1 muc)
                <textarea rows={3} className={fieldCls} value={includedViText} onChange={e => setIncludedViText(e.target.value)} />
              </label>
              <label className="text-xs font-medium">
                Included (EN, moi dong 1 muc)
                <textarea rows={3} className={fieldCls} value={includedEnText} onChange={e => setIncludedEnText(e.target.value)} />
              </label>
              <label className="text-xs font-medium">
                Khong bao gom (VI)
                <textarea rows={2} className={fieldCls} value={excludedViText} onChange={e => setExcludedViText(e.target.value)} />
              </label>
              <label className="text-xs font-medium">
                Excluded (EN)
                <textarea rows={2} className={fieldCls} value={excludedEnText} onChange={e => setExcludedEnText(e.target.value)} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                SEO Title
                <input className={fieldCls} value={editing.seo.title} onChange={e => setEditing({ ...editing, seo: { ...editing.seo, title: e.target.value } })} />
              </label>
              <label className="text-xs font-medium sm:col-span-2">
                SEO Meta Description
                <textarea rows={2} className={fieldCls} value={editing.seo.description} onChange={e => setEditing({ ...editing, seo: { ...editing.seo, description: e.target.value } })} />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={editing.active !== false} onChange={e => setEditing({ ...editing, active: e.target.checked })} />
                Hien thi tren website
              </label>
              <label className="flex items-center gap-2 text-xs font-medium">
                <input type="checkbox" checked={Boolean(editing.featured)} onChange={e => setEditing({ ...editing, featured: e.target.checked })} />
                Danh dau tour noi bat
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-sand pt-4">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Huy</button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white hover:bg-teal-dark">Luu Tour</button>
            </div>
          </form>
        </div>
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
  const [editing, setEditing] = useState<Vehicle | null>(null)
  const [featuresEn, setFeaturesEn] = useState('')
  const [featuresVi, setFeaturesVi] = useState('')

  const openEdit = (v: Vehicle) => {
    setEditing({ ...v })
    setFeaturesEn(v.featuresEn.join('\n'))
    setFeaturesVi(v.featuresVi.join('\n'))
  }

  const openNew = () => {
    const id = `car-${Date.now().toString(36)}`
    openEdit({
      id,
      slug: id,
      seats: 7,
      nameEn: '7-Seat SUV / MPV',
      nameVi: 'Xe 7 chỗ SUV / MPV',
      passengersLabel: 'Up to 6 guests',
      passengersLabelVi: 'Tối đa 6 khách',
      luggageEn: '4 standard bags',
      luggageVi: '4 vali tiêu chuẩn',
      examplesEn: 'Toyota Innova, Mitsubishi Xpander, Fortuner',
      examplesVi: 'Toyota Innova, Mitsubishi Xpander, Fortuner',
      featuresEn: ['Air conditioning', 'Bottled water'],
      featuresVi: ['Điều hòa mát lạnh', 'Nước suối miễn phí'],
      serviceAreasEn: ['Da Nang', 'Hoi An', 'Hue'],
      serviceAreasVi: ['Đà Nẵng', 'Hội An', 'Huế'],
      image: '/images/fleet-cars.webp',
      imageAlt: 'Private car DAD Explore',
      pricing: { mode: 'contact', unit: 'per_vehicle', needsConfirmation: true },
    })
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    onSave({
      ...editing,
      featuresEn: featuresEn.split('\n').map(x => x.trim()).filter(Boolean),
      featuresVi: featuresVi.split('\n').map(x => x.trim()).filter(Boolean),
    })
    setEditing(null)
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink/75">Quan ly danh sach xe rieng (4, 7, 9, 16 cho) hien thi tren website.</p>
        <button type="button" onClick={openNew} className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white hover:bg-teal-dark">
          + Them xe moi
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {vehicles.map(v => (
          <div key={v.id} className="flex gap-4 rounded-2xl border border-sand bg-white p-4">
            <img src={v.image} alt={v.nameEn} className="h-20 w-24 shrink-0 rounded-xl object-cover bg-sand" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-ink px-2 py-0.5 text-[10px] font-bold text-ivory">{v.seats} cho</span>
                <PriceDisplay price={v.pricing} variant="inline" />
              </div>
              <h3 className="mt-1 font-serif text-base font-bold">{v.nameVi}</h3>
              <p className="text-xs text-ink/65">{v.passengersLabelVi} | {v.luggageVi}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => openEdit(v)} className="rounded-full border border-teal px-3 py-1 text-xs font-semibold text-teal hover:bg-teal hover:text-white">Sua</button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Xoa xe "${v.nameVi}"?`)) onDelete(v.id)
                  }}
                  className="rounded-full border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Xoa
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onClick={() => setEditing(null)}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">Chinh sua thong tin xe</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">
                Ten xe (VI)
                <input required className={fieldCls} value={editing.nameVi} onChange={e => setEditing({ ...editing, nameVi: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Ten xe (EN)
                <input required className={fieldCls} value={editing.nameEn} onChange={e => setEditing({ ...editing, nameEn: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Số chỗ
                <select
                  className={fieldCls}
                  value={editing.seats}
                  onChange={e => setEditing({ ...editing, seats: Number(e.target.value) as Vehicle['seats'] })}
                >
                  <option value={4}>4 chỗ</option>
                  <option value={7}>7 chỗ</option>
                  <option value={9}>9 chỗ</option>
                  <option value={16}>16 chỗ</option>
                </select>
              </label>
              <label className="text-xs font-medium">
                Anh xe (URL)
                <input className={fieldCls} value={editing.image} onChange={e => setEditing({ ...editing, image: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Suc chua (VI)
                <input className={fieldCls} value={editing.passengersLabelVi} onChange={e => setEditing({ ...editing, passengersLabelVi: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Hanh ly (VI)
                <input className={fieldCls} value={editing.luggageVi} onChange={e => setEditing({ ...editing, luggageVi: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Tien ich (VI, moi dong 1 muc)
                <textarea rows={3} className={fieldCls} value={featuresVi} onChange={e => setFeaturesVi(e.target.value)} />
              </label>
              <label className="text-xs font-medium">
                Features (EN)
                <textarea rows={3} className={fieldCls} value={featuresEn} onChange={e => setFeaturesEn(e.target.value)} />
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Huy</button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white">Luu xe</button>
            </div>
          </form>
        </div>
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
  const [editing, setEditing] = useState<(Review & { published?: boolean }) | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    onSave(editing)
    setEditing(null)
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink/75">Quan ly danh gia thuc te tu du khach (tu dong dong bo ra trang chu va trang chi tiet tour).</p>
        <button
          type="button"
          onClick={() =>
            setEditing({
              id: `rev-${Date.now().toString(36)}`,
              name: '',
              country: '',
              category: 'City Tours',
              text: '',
              textVi: '',
              isSample: false,
              published: true,
            })
          }
          className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white hover:bg-teal-dark"
        >
          + Them danh gia
        </button>
      </div>

      <div className="space-y-3">
        {reviews.map(r => (
          <div key={r.id} className="rounded-2xl border border-sand bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-ink">{r.name} <span className="font-normal text-ink/60">({r.country}) - {r.category}</span></p>
                {r.isSample && <span className="rounded bg-amber-soft px-2 py-0.5 text-[10px] font-bold text-ink">Sample</span>}
                {r.published === false && <span className="ml-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">Hidden</span>}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => onSave({ ...r, published: r.published === false })} className="rounded-full border border-sand px-3 py-1 text-xs">
                  {r.published === false ? 'Hien' : 'An'}
                </button>
                <button type="button" onClick={() => setEditing({ ...r })} className="rounded-full border border-teal px-3 py-1 text-xs font-semibold text-teal">Sua</button>
                <button type="button" onClick={() => onDelete(r.id)} className="rounded-full border border-red-200 px-3 py-1 text-xs text-red-700">Xoa</button>
              </div>
            </div>
            <p className="mt-2 text-xs text-ink/85">{r.textVi}</p>
            <p className="mt-1 text-xs italic text-ink/60">{r.text}</p>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onClick={() => setEditing(null)}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">Them / Sua danh gia</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium">
                Ten khach
                <input required className={fieldCls} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
              </label>
              <label className="text-xs font-medium">
                Quoc gia
                <input required className={fieldCls} value={editing.country} onChange={e => setEditing({ ...editing, country: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-medium">
              Nhom tour
              <select className={fieldCls} value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value as Category })}>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="block text-xs font-medium">
              Noi dung (EN)
              <textarea required rows={3} className={fieldCls} value={editing.text} onChange={e => setEditing({ ...editing, text: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              Noi dung (VI)
              <textarea required rows={3} className={fieldCls} value={editing.textVi} onChange={e => setEditing({ ...editing, textVi: e.target.value })} />
            </label>
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
                Cong khai
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={Boolean(editing.isSample)} onChange={e => setEditing({ ...editing, isSample: e.target.checked })} />
                La danh gia mau
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Huy</button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white">Luu</button>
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
  const [editing, setEditing] = useState<(FaqItem & { published?: boolean }) | null>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!editing) return
    onSave(editing)
    setEditing(null)
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink/75">Quan ly FAQ (tu dong dong bo Schema.org FAQPage SEO tren Google).</p>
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
          className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white hover:bg-teal-dark"
        >
          + Them FAQ
        </button>
      </div>

      <div className="space-y-3">
        {faqs.map(f => (
          <div key={f.id} className="rounded-2xl border border-sand bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded bg-sand px-2 py-0.5 text-[10px] font-bold uppercase text-ink/70">{f.topic}</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => onSave({ ...f, published: f.published === false })} className="rounded-full border border-sand px-3 py-1 text-xs">
                  {f.published === false ? 'Hien' : 'An'}
                </button>
                <button type="button" onClick={() => setEditing({ ...f })} className="rounded-full border border-teal px-3 py-1 text-xs font-semibold text-teal">Sua</button>
                <button type="button" onClick={() => onDelete(f.id)} className="rounded-full border border-red-200 px-3 py-1 text-xs text-red-700">Xoa</button>
              </div>
            </div>
            <p className="mt-2 text-sm font-bold text-ink">{f.qVi}</p>
            <p className="mt-1 text-xs text-ink/80">{f.aVi}</p>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4" onClick={() => setEditing(null)}>
          <form onSubmit={submit} onClick={e => e.stopPropagation()} className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-teal-dark">Them / Sua FAQ</h3>
            <label className="block text-xs font-medium">
              Chu de (Booking / Pricing / Cars / Guides...)
              <input required className={fieldCls} value={editing.topic} onChange={e => setEditing({ ...editing, topic: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              Cau hoi (VI)
              <input required className={fieldCls} value={editing.qVi} onChange={e => setEditing({ ...editing, qVi: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              Tra loi (VI)
              <textarea required rows={3} className={fieldCls} value={editing.aVi} onChange={e => setEditing({ ...editing, aVi: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              Question (EN)
              <input required className={fieldCls} value={editing.qEn} onChange={e => setEditing({ ...editing, qEn: e.target.value })} />
            </label>
            <label className="block text-xs font-medium">
              Answer (EN)
              <textarea required rows={3} className={fieldCls} value={editing.aEn} onChange={e => setEditing({ ...editing, aEn: e.target.value })} />
            </label>
            <label className="flex items-center gap-1.5 text-xs">
              <input type="checkbox" checked={editing.published !== false} onChange={e => setEditing({ ...editing, published: e.target.checked })} />
              Hien thi tren website
            </label>
            <div className="flex justify-end gap-2 pt-3">
              <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-sand px-5 py-2 text-xs font-semibold">Huy</button>
              <button type="submit" className="rounded-full bg-teal px-6 py-2 text-xs font-bold text-white">Luu FAQ</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
