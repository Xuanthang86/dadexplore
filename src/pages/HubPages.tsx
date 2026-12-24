import { useMemo, useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import { DropdownIcon } from '../components/DropdownIcon'
import PriceDisplay from '../components/PriceDisplay'
import { SITE } from '../config'
import { DestinationRegion } from '../data/destinations'
import { FaqItem } from '../data/faqs'
import { categories, Category, categoryLabelsVi, getLocalizedStops, Tour } from '../data/tours'
import { sanitizeVehicleImageUrl, Vehicle, VEHICLE_IMG_CLASS } from '../data/vehicles'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface NavBaseProps {
  onBack: () => void
  onNavigate: (path: string, hash?: string) => void
  whatsappNumber?: string
}

function PageBreadcrumb({
  label,
  onBack,
}: {
  label: string
  onBack: () => void
}) {
  const { t } = useI18n()
  return (
    <Breadcrumb
      items={[
        { label: t('backHome'), onClick: onBack },
        { label },
      ]}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* /tours - Dedicated Tours Catalog Page                                      */
/* -------------------------------------------------------------------------- */
interface ToursCatalogPageProps extends NavBaseProps {
  tours: Tour[]
  initialFilter: 'All' | Category
  onOpenDetail: (slug: string) => void
  onCustomizeTour: (tour: Tour) => void
  usdToVnd?: number
}

export function ToursCatalogPage({
  tours,
  initialFilter,
  onBack,
  onNavigate,
  onOpenDetail,
  onCustomizeTour,
  usdToVnd,
  whatsappNumber,
}: ToursCatalogPageProps) {
  const { lang, t } = useI18n()
  const [filter, setFilter] = useState<'All' | Category>(initialFilter)
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tours.filter(tour => {
      if (filter !== 'All' && tour.category !== filter) return false
      if (!q) return true
      const stopsText = getLocalizedStops(tour, lang).join(' ').toLowerCase()
      return (
        tour.name.toLowerCase().includes(q) ||
        tour.nameVi.toLowerCase().includes(q) ||
        tour.summary.toLowerCase().includes(q) ||
        tour.summaryVi.toLowerCase().includes(q) ||
        stopsText.includes(q)
      )
    })
  }, [tours, filter, search, lang])

  const activeWa = whatsappNumber || SITE.whatsapp

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <PageBreadcrumb label={t('tours')} onBack={onBack} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Danh mục tour riêng' : 'Private Tour Collection'}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-ink md:text-4xl">
            {lang === 'vi'
              ? 'Tour Đà Nẵng, Bà Nà Hills, Hội An & Huế'
              : 'Private Tours Across Da Nang, Hoi An & Hue'}
          </h1>
          <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
            {lang === 'vi'
              ? 'Tất cả lịch trình đều phục vụ xe riêng 4 - 16 chỗ cho riêng đoàn của bạn. Linh hoạt giờ khởi hành, điểm dừng nghỉ và ăn uống theo yêu cầu.'
              : 'Every itinerary runs privately in a 4-16 seat air-conditioned car reserved exclusively for your group, with flexible timing and meal stops.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/', '#booking')}
          className="rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-ink hover:brightness-95"
        >
          {lang === 'vi' ? 'Thiết kế tour riêng' : 'Design Custom Tour'}
        </button>
      </div>

      {/* Filters & Search */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
        <div className="flex w-full items-center gap-2.5 md:w-auto">
          <label htmlFor="hub-tours-category" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Danh mục:' : 'Category:'}
          </label>
          <div className="relative flex-1 md:w-64">
            <select
              id="hub-tours-category"
              value={filter}
              onChange={e => setFilter(e.target.value as 'All' | Category)}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-ivory/40 px-4 py-2 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              <option value="All">
                {t('all')} ({tours.length})
              </option>
              {categories.map(cat => {
                const count = tours.filter(item => item.category === cat).length
                if (count === 0) return null
                return (
                  <option key={cat} value={cat}>
                    {lang === 'vi' ? categoryLabelsVi[cat] : cat} ({count})
                  </option>
                )
              })}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>
        <input
          type="search"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={t('searchToursPlaceholder')}
          className="w-full rounded-xl border border-sand bg-ivory/60 px-4 py-2 text-sm text-ink focus:border-teal focus:outline-none md:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-8 text-center">
          <p className="text-sm text-ink/75">
            {lang === 'vi'
              ? 'Không tìm thấy tour phù hợp với từ khóa đã chọn.'
              : 'No tours matched your current search or filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('All')
              setSearch('')
            }}
            className="mt-3 rounded-full border border-teal px-4 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
          >
            {lang === 'vi' ? 'Xem tất cả tour' : 'Show all tours'}
          </button>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(tour => {
            const name = lang === 'vi' ? tour.nameVi : tour.name
            const summary = lang === 'vi' ? tour.summaryVi : tour.summary
            const duration = lang === 'vi' ? tour.durationVi : tour.duration
            const stops = getLocalizedStops(tour, lang)
            return (
              <article
                key={tour.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(tour.slug)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-sand text-left"
                >
                  <img
                    src={tour.image}
                    alt={lang === 'vi' ? tour.imageAltVi || name : tour.imageAlt || name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-[11px] font-bold text-teal-dark shadow-sm">
                    {lang === 'vi' ? categoryLabelsVi[tour.category] : tour.category}
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-ink/65">
                    <span>{duration}</span>
                    <PriceDisplay
                      price={tour.pricing}
                      variant="inline"
                      usdToVnd={usdToVnd}
                      contactHref={wa(
                        lang === 'vi'
                          ? `Xin chào DAD Explore, tôi muốn xin báo giá cho tour ${name}.`
                          : `Hi DAD Explore, I'd like a quote for ${name}.`,
                        activeWa
                      )}
                    />
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-bold text-ink">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(tour.slug)}
                      className="text-left hover:text-teal"
                    >
                      {name}
                    </button>
                  </h2>
                  <p className="mt-2 text-justify text-xs leading-relaxed text-ink/80">{summary}</p>
                  {stops.length > 0 && (
                    <p className="mt-3 text-[11px] text-ink/65">
                      <span className="font-semibold text-ink/80">{t('stops')}: </span>
                      {stops.slice(0, 4).join(' - ')}
                      {stops.length > 4 ? '…' : ''}
                    </p>
                  )}
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenDetail(tour.slug)}
                      className="rounded-full border border-teal px-3 py-2 text-xs font-semibold text-teal transition hover:bg-teal hover:text-white"
                    >
                      {t('fullDetails')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onCustomizeTour(tour)}
                      className="rounded-full bg-teal px-3 py-2 text-xs font-semibold text-white transition hover:bg-teal-dark"
                    >
                      {t('bookNow')}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Helpful cross-navigation strip */}
      <div className="mt-10 grid gap-4 rounded-2xl border border-sand bg-sand/50 p-6 md:grid-cols-3 md:items-center">
        <div className="md:col-span-2">
          <h2 className="font-serif text-xl font-bold text-ink">
            {lang === 'vi' ? 'Chỉ cần thuê xe riêng hoặc đón sân bay?' : 'Only need a private car or airport transfer?'}
          </h2>
          <p className="mt-1 text-sm text-ink/80">
            {lang === 'vi'
              ? 'Xem bảng xe 4 - 7 - 9 - 16 chỗ hoặc nhắn WhatsApp để nhận báo giá theo đúng điểm đón/trả.'
              : 'Browse our 4, 7, 9, and 16-seat fleet or message us on WhatsApp for a tailored point-to-point quote.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          <button
            type="button"
            onClick={() => onNavigate('/cars')}
            className="rounded-full border border-teal bg-white px-4 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
          >
            {t('privateCars')}
          </button>
          <a
            href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi cần tư vấn chọn tour.' : 'Hi DAD Explore, please help me pick a tour.', activeWa)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink hover:brightness-95"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* /cars - Dedicated Private Cars & Airport Transfer Page                     */
/* -------------------------------------------------------------------------- */
interface PrivateCarsPageProps extends NavBaseProps {
  vehicles: Vehicle[]
  onBookCar: (vehicle: Vehicle, isAirport?: boolean) => void
  usdToVnd?: number
}

const POPULAR_ROUTES = [
  {
    routeVi: 'Sân bay DAD ↔ Trung tâm Đà Nẵng / Biển Mỹ Khê',
    routeEn: 'Da Nang Airport (DAD) ↔ Downtown Da Nang / My Khe Beach',
    timeVi: '15 - 25 phút',
    timeEn: '15-25 min',
    noteVi: 'Theo dõi giờ hạ cánh, chờ sẵn ở cổng ra',
    noteEn: 'Flight tracking included, meet-and-greet at arrivals',
  },
  {
    routeVi: 'Sân bay DAD / Đà Nẵng ↔ Phố cổ Hội An',
    routeEn: 'Da Nang Airport (DAD) / City ↔ Hoi An Ancient Town',
    timeVi: '40 - 55 phút',
    timeEn: '40-55 min',
    noteVi: 'Đón trả tận sảnh khách sạn/resort, giá trọn gói xe',
    noteEn: 'Door-to-door hotel/resort transfer, fixed vehicle rate',
  },
  {
    routeVi: 'Đà Nẵng / Hội An ↔ Lăng Cô / Đèo Hải Vân',
    routeEn: 'Da Nang / Hoi An ↔ Lang Co / Hai Van Pass',
    timeVi: '60 - 90 phút',
    timeEn: '60-90 min',
    noteVi: 'Có thể kết hợp dừng chụp ảnh đỉnh đèo & Đầm Lập An',
    noteEn: 'Optional scenic stops at pass summit & Lap An Lagoon',
  },
  {
    routeVi: 'Đà Nẵng / Hội An ↔ Thành phố Huế',
    routeEn: 'Da Nang / Hoi An ↔ Hue City',
    timeVi: '2 - 3 giờ',
    timeEn: '2-3 hours',
    noteVi: 'Tùy chọn đi hầm nhanh hoặc đi đường đèo Hải Vân',
    noteEn: 'Choose highway tunnel or scenic Hai Van Pass route',
  },
]

export function PrivateCarsPage({
  vehicles,
  onBookCar,
  onBack,
  onNavigate,
  usdToVnd,
  whatsappNumber,
}: PrivateCarsPageProps) {
  const { lang, t } = useI18n()
  const activeWa = whatsappNumber || SITE.whatsapp

  const waCarHref = (v: Vehicle) => {
    const msg =
      lang === 'vi'
        ? `Xin chào DAD Explore, tôi cần báo giá thuê ${v.nameVi}.`
        : `Hi DAD Explore, I need a quote for a ${v.nameEn}.`
    return wa(msg, activeWa)
  }

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <PageBreadcrumb label={t('privateCars')} onBack={onBack} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Đội xe riêng & Đưa đón sân bay DAD' : 'Private Fleet & Airport Transfers'}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-ink md:text-4xl">
            {lang === 'vi' ? 'Xe riêng 4 - 7 - 9 - 16 chỗ' : 'Private Cars (4, 7, 9 & 16 Seats)'}
          </h1>
          <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
            {lang === 'vi'
              ? 'Xe máy lạnh sạch sẽ, tài xế địa phương lịch sự và đúng giờ. Phục vụ đưa đón sân bay quốc tế Đà Nẵng (DAD), chuyển khách sạn giữa Đà Nẵng - Hội An - Huế và thuê xe riêng theo ngày.'
              : 'Clean, air-conditioned vehicles with courteous local drivers for Da Nang Airport (DAD) transfers, hotel-to-hotel rides between Da Nang, Hoi An, and Hue, or full-day private charters.'}
          </p>
        </div>
        {vehicles.length > 0 && (
          <button
            type="button"
            onClick={() => onBookCar(vehicles[1] ?? vehicles[0], true)}
            className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark"
          >
            {lang === 'vi' ? 'Đặt đưa đón sân bay DAD' : 'Book Airport Transfer (DAD)'}
          </button>
        )}
      </div>

      {/* Vehicle cards */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {vehicles.map(v => (
          <article key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
            <div className="relative aspect-[4/3] overflow-hidden bg-sand">
              <img
                src={sanitizeVehicleImageUrl(v.image)}
                alt={lang === 'vi' ? v.nameVi : v.imageAlt}
                loading="lazy"
                className={VEHICLE_IMG_CLASS}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/25 via-transparent to-ink/10"
              />
              <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-bold text-ivory">
                {v.seats} {lang === 'vi' ? 'chỗ' : 'seats'}
              </span>
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h2 className="font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? v.nameVi : v.nameEn}
              </h2>
              <div className="mt-2">
                <PriceDisplay
                  price={v.pricing}
                  variant="inline"
                  usdToVnd={usdToVnd}
                  contactHref={waCarHref(v)}
                />
              </div>
              <dl className="mt-3 space-y-1.5 text-xs text-ink/80">
                <div>
                  <dt className="inline font-semibold">{lang === 'vi' ? 'Số khách: ' : 'Capacity: '}</dt>
                  <dd className="inline">{lang === 'vi' ? v.passengersLabelVi : v.passengersLabel}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">{lang === 'vi' ? 'Hành lý: ' : 'Luggage: '}</dt>
                  <dd className="inline">{lang === 'vi' ? v.luggageVi : v.luggageEn}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">{lang === 'vi' ? 'Dòng xe tham khảo: ' : 'Examples: '}</dt>
                  <dd className="inline">{lang === 'vi' ? v.examplesVi : v.examplesEn}</dd>
                </div>
              </dl>
              <ul className="mt-3 space-y-1 border-t border-sand pt-3 text-xs text-ink/75">
                {(lang === 'vi' ? v.featuresVi : v.featuresEn).map(f => (
                  <li key={f} className="flex gap-1.5">
                    <span className="font-bold text-teal">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => onBookCar(v, false)}
                  className="rounded-full bg-teal px-3 py-2 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  {t('bookNow')}
                </button>
                <a
                  href={waCarHref(v)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-teal px-3 py-2 text-center text-xs font-semibold text-teal hover:bg-teal hover:text-white"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Popular routes table */}
      <div className="mt-10 rounded-2xl border border-sand bg-white p-6 shadow-sm">
        <h2 className="font-serif text-2xl font-bold text-ink">
          {lang === 'vi' ? 'Các tuyến di chuyển phổ biến' : 'Popular Private Transfer Routes'}
        </h2>
        <p className="mt-1 text-xs text-ink/70">
          {lang === 'vi'
            ? 'Chi phí chính xác phụ thuộc loại xe (4/7/9/16 chỗ), thời điểm đi và điểm dừng tham quan. Gửi yêu cầu để nhận báo giá trọn gói đã gồm xăng, phí cầu đường và đỗ xe.'
            : 'Exact totals depend on vehicle size (4/7/9/16 seats), travel date, and sightseeing stops. Request a written quote including fuel, tolls, and parking.'}
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-sand text-xs uppercase tracking-wide text-ink/65">
                <th className="py-2.5 pr-4">{lang === 'vi' ? 'Tuyến đường' : 'Route'}</th>
                <th className="py-2.5 pr-4">{lang === 'vi' ? 'Thời gian dự kiến' : 'Est. Time'}</th>
                <th className="py-2.5">{lang === 'vi' ? 'Ghi chú phục vụ' : 'Service Notes'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70 text-xs text-ink/85">
              {POPULAR_ROUTES.map(r => (
                <tr key={r.routeEn}>
                  <td className="py-3 pr-4 font-semibold text-ink">{lang === 'vi' ? r.routeVi : r.routeEn}</td>
                  <td className="py-3 pr-4 whitespace-nowrap text-teal-dark">{lang === 'vi' ? r.timeVi : r.timeEn}</td>
                  <td className="py-3">{lang === 'vi' ? r.noteVi : r.noteEn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Airport pickup 3 steps */}
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          {
            step: '01',
            titleVi: 'Gửi mã chuyến bay & số khách',
            titleEn: 'Share flight number & guests',
            bodyVi: 'Điền ngày đến, giờ hạ cánh dự kiến, số lượng hành lý và địa chỉ khách sạn trong biểu mẫu đặt xe.',
            bodyEn: 'Enter your arrival date, flight number, luggage count, and hotel address in our booking form.',
          },
          {
            step: '02',
            titleVi: 'Xác nhận giá & thông tin tài xế',
            titleEn: 'Receive written quote & driver info',
            bodyVi: 'Chúng tôi chốt loại xe, tổng giá minh bạch và gửi tên/số WhatsApp tài xế trước giờ đón.',
            bodyEn: 'We confirm the vehicle size, transparent total price, and driver contact details before arrival.',
          },
          {
            step: '03',
            titleVi: 'Đón tận sảnh & di chuyển thẳng',
            titleEn: 'Smooth airport meet & direct ride',
            bodyVi: 'Tài xế cầm bảng tên đợi tại cổng ra sân bay DAD, hỗ trợ hành lý và đưa bạn thẳng về khách sạn.',
            bodyEn: 'Your driver waits outside DAD arrivals with a name sign, assists with bags, and drives you directly to your door.',
          },
        ].map(item => (
          <div key={item.step} className="rounded-2xl border border-sand bg-sand/50 p-5">
            <span className="font-serif text-lg font-bold text-teal-dark">{item.step}</span>
            <h3 className="mt-1 font-serif text-base font-bold text-ink">
              {lang === 'vi' ? item.titleVi : item.titleEn}
            </h3>
            <p className="mt-1.5 text-justify text-xs leading-relaxed text-ink/80">
              {lang === 'vi' ? item.bodyVi : item.bodyEn}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand bg-white p-6">
        <div className="text-sm text-ink/85">
          {lang === 'vi'
            ? 'Cần xem chính sách hủy chuyến, thanh toán hoặc muốn kết hợp tour tham quan?'
            : 'Looking for cancellation terms, payment details, or a combined sightseeing tour?'}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/cancellation')}
            className="rounded-full border border-sand px-4 py-2 text-xs font-semibold text-ink hover:border-teal hover:text-teal"
          >
            {t('cancellationPolicy')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/tours')}
            className="rounded-full bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal-dark"
          >
            {t('viewTours')}
          </button>
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* /about - Dedicated About Us & Founder Story Page                           */
/* -------------------------------------------------------------------------- */
interface AboutPageProps extends NavBaseProps {
  destinations: DestinationRegion[]
}

export function AboutPage({ destinations, onBack, onNavigate, whatsappNumber }: AboutPageProps) {
  const { lang, t } = useI18n()
  const activeWa = whatsappNumber || SITE.whatsapp

  return (
    <article className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <PageBreadcrumb label={t('about')} onBack={onBack} />

      <div className="grid gap-8 md:grid-cols-12 md:items-center">
        <div className="md:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Câu chuyện thương hiệu' : 'Our Story'}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-bold text-ink md:text-4xl">
            {lang === 'vi' ? 'Về DAD Explore & Hoang Ngo' : 'About DAD Explore & Founder Story'}
          </h1>
          <p className="mt-4 text-justify text-sm leading-relaxed text-ink/90 md:text-base">
            {lang === 'vi'
              ? '“DAD” mang hai ý nghĩa đặc biệt gắn liền với chúng tôi: đó là mã sân bay quốc tế của quê hương Đà Nẵng (DAD) - nơi người sáng lập Hoang Ngo sinh ra và lớn lên - và cũng chính là tiếng gọi thân thương “DAD” của hai người con dành cho anh mỗi ngày.'
              : '“DAD” carries two personal meanings at the heart of our company: it is the airport code for Da Nang (DAD), where founder Hoang Ngo was born and raised, and it is what his two children call him every day.'}
          </p>
          <p className="mt-3 text-justify text-sm leading-relaxed text-ink/85 md:text-base">
            {lang === 'vi'
              ? 'Là đội ngũ gia đình bản địa, DAD Explore không chạy theo các tour ghép đông đúc hay điểm dừng ép mua sắm. Chúng tôi tập trung tổ chức chuyến đi xe riêng (4 - 7 - 9 - 16 chỗ) cùng hướng dẫn viên địa phương thân thiện, mức giá công khai rõ ràng trước khi chốt và sự quan tâm chân thành đến từng gia đình.'
              : 'As a family-run local team, DAD Explore stays away from rushed bus tours and commission shopping traps. We focus on comfortable private cars (4, 7, 9, and 16 seats), warm local hosts, transparent pricing agreed before departure, and genuine care for every traveler.'}
          </p>
        </div>
        <div className="space-y-4 md:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
            <img
              src="/images/custom-sunrise.webp"
              alt={lang === 'vi' ? 'Bình minh trên cung đường biển Đà Nẵng' : 'Sunrise along the coastal road in Da Nang'}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <figure className="border-l-4 border-amber pl-4">
            <blockquote className="text-justify font-serif text-lg leading-snug text-ink">
              {t('founderQuote')}
            </blockquote>
            <figcaption className="mt-2 text-xs font-semibold text-teal-dark">
              {t('founderAttribution')}
            </figcaption>
          </figure>
        </div>
      </div>

      {/* 4 Commitments */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            no: '01',
            titleVi: 'Chỉ phục vụ xe riêng',
            titleEn: 'Private Cars Only',
            descVi: 'Không ghép đoàn khách lạ. Phù hợp cặp đôi, gia đình có trẻ nhỏ và nhóm bạn lên đến 16 khách.',
            descEn: 'Never shared with strangers. Tailored for couples, families, and private groups up to 16 guests.',
          },
          {
            no: '02',
            titleVi: 'Minh bạch ngay từ đầu',
            titleEn: 'Upfront Transparency',
            descVi: 'Mọi khoản bao gồm và chưa bao gồm đều được ghi rõ bằng văn bản trước khi bạn xác nhận.',
            descEn: 'Everything included and excluded is clearly itemized in writing before you confirm.',
          },
          {
            no: '03',
            titleVi: 'Am hiểu địa phương',
            titleEn: 'Deep Local Knowledge',
            descVi: 'Đội ngũ sống tại Đà Nẵng, gợi ý quán ăn ngon, món chay/Halal và khung giờ ít đông khách.',
            descEn: 'Born and living in Da Nang, recommending authentic eateries, Halal/vegetarian stops, and quiet hours.',
          },
          {
            no: '04',
            titleVi: 'Hỗ trợ linh hoạt',
            titleEn: 'Flexible Family Care',
            descVi: 'Chủ động điều chỉnh giờ đi, điểm dừng nghỉ hoặc thay đổi kế hoạch khi thời tiết xấu.',
            descEn: 'Easy pacing adjustments, rest stops, and safety-first weather alternatives anytime.',
          },
        ].map(p => (
          <div key={p.no} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-soft font-serif text-sm font-bold text-teal-dark">
              {p.no}
            </span>
            <h2 className="mt-3 font-serif text-lg font-bold text-ink">
              {lang === 'vi' ? p.titleVi : p.titleEn}
            </h2>
            <p className="mt-1.5 text-justify text-xs leading-relaxed text-ink/80">
              {lang === 'vi' ? p.descVi : p.descEn}
            </p>
          </div>
        ))}
      </div>

      {/* Coverage areas */}
      <div className="mt-10 rounded-2xl border border-sand bg-sand/50 p-6">
        <h2 className="font-serif text-2xl font-bold text-ink">
          {lang === 'vi' ? 'Khu vực phục vụ chính' : 'Where We Operate'}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {destinations.map(dest => (
            <button
              key={dest.id}
              type="button"
              onClick={() => onNavigate(`/tours/${dest.relatedTourSlug}`)}
              className="flex items-center gap-4 rounded-xl border border-sand bg-white p-3 text-left transition hover:border-teal"
            >
              <img
                src={dest.image}
                alt={lang === 'vi' ? dest.imageAltVi : dest.imageAlt}
                className="h-16 w-20 shrink-0 rounded-lg object-cover"
              />
              <div>
                <p className="font-serif text-base font-bold text-teal-dark">
                  {lang === 'vi' ? dest.nameVi : dest.nameEn}
                </p>
                <p className="text-xs text-ink/70">{lang === 'vi' ? dest.subtitleVi : dest.subtitleEn}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-6 text-ivory">
        <div>
          <h2 className="font-serif text-xl font-bold">
            {lang === 'vi' ? 'Sẵn sàng lên lịch trình cùng DAD Explore?' : 'Ready to plan your trip with us?'}
          </h2>
          <p className="mt-1 text-xs text-ivory/80">
            {lang === 'vi'
              ? 'Xem các tour gợi ý hoặc nhắn trực tiếp cho đội ngũ để được tư vấn miễn phí.'
              : 'Explore our private tours or message our team directly for free itinerary advice.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/tours')}
            className="rounded-full bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal-dark"
          >
            {t('viewTours')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/contact')}
            className="rounded-full border border-ivory/35 px-4 py-2 text-xs font-semibold text-ivory hover:border-amber hover:text-amber"
          >
            {t('contact')}
          </button>
          <a
            href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi muốn tư vấn lịch trình.' : 'Hi DAD Explore, I would like to plan a trip.', activeWa)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink hover:brightness-95"
          >
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  )
}

/* -------------------------------------------------------------------------- */
/* /faq - Dedicated Searchable & Filterable FAQ Page                          */
/* -------------------------------------------------------------------------- */
const TOPIC_LABELS_VI: Record<string, string> = {
  Cancellation: 'Hủy chuyến',
  Payment: 'Thanh toán',
  Pricing: 'Giá cả',
  Children: 'Trẻ em & gia đình',
  Included: 'Dịch vụ bao gồm',
  'Halal Food': 'Ẩm thực Halal / Chay',
  Pickup: 'Đón trả khách',
  Duration: 'Thời lượng',
  'Private Car': 'Xe riêng',
  Weather: 'Thời tiết',
}

interface FaqPageProps extends NavBaseProps {
  items: FaqItem[]
}

const FAQ_INITIAL_VISIBLE = 4

export function FaqPage({ items, onBack, onNavigate, whatsappNumber }: FaqPageProps) {
  const { lang, t } = useI18n()
  const [topic, setTopic] = useState<string>('All')
  const [query, setQuery] = useState('')
  const [visibleCount, setVisibleCount] = useState(FAQ_INITIAL_VISIBLE)
  const activeWa = whatsappNumber || SITE.whatsapp

  const topics = useMemo(() => Array.from(new Set(items.map(i => i.topic))), [items])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(i => {
      if (topic !== 'All' && i.topic !== topic) return false
      if (!q) return true
      return (
        i.qEn.toLowerCase().includes(q) ||
        i.qVi.toLowerCase().includes(q) ||
        i.aEn.toLowerCase().includes(q) ||
        i.aVi.toLowerCase().includes(q) ||
        i.topic.toLowerCase().includes(q)
      )
    })
  }, [items, topic, query])

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 md:py-12">
      <PageBreadcrumb label={t('faq')} onBack={onBack} />

      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Trung tâm giải đáp' : 'Help Center'}
        </p>
        <h1 className="mt-2 font-serif text-2xl font-bold text-ink md:text-4xl">
          {lang === 'vi' ? 'Câu hỏi thường gặp' : 'Frequently Asked Questions'}
        </h1>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
          {lang === 'vi'
            ? 'Tìm nhanh câu trả lời về quy trình đặt tour, giá cả, đặt cọc, hủy chuyến, trẻ em, ẩm thực Halal/chay, điểm đón trả và xử lý thời tiết.'
            : 'Quick answers about booking steps, transparent pricing, deposits, cancellations, traveling with kids, Halal/vegetarian food, pickups, and weather.'}
        </p>
      </div>

      {/* Search & topic dropdown */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex w-full items-center gap-2.5 sm:w-auto">
          <label htmlFor="faq-topic-select" className="shrink-0 text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {lang === 'vi' ? 'Chủ đề:' : 'Topic:'}
          </label>
          <div className="relative flex-1 sm:w-64">
            <select
              id="faq-topic-select"
              value={topic}
              onChange={e => {
                setTopic(e.target.value)
                setVisibleCount(FAQ_INITIAL_VISIBLE)
              }}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-ivory/40 px-4 py-2 pr-9 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              <option value="All">
                {t('all')} ({items.length})
              </option>
              {topics.map(tp => {
                const count = items.filter(i => i.topic === tp).length
                return (
                  <option key={tp} value={tp}>
                    {lang === 'vi' ? TOPIC_LABELS_VI[tp] || tp : tp} ({count})
                  </option>
                )
              })}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder={lang === 'vi' ? 'Tìm câu hỏi (VD: hủy chuyến, đặt cọc, Halal, sân bay)...' : 'Search questions (e.g. refund, deposit, Halal, airport)...'}
          className="w-full flex-1 rounded-xl border border-sand bg-ivory/60 px-4 py-2 text-sm text-ink focus:border-teal focus:outline-none"
        />
      </div>

      {/* FAQ list */}
      {(() => {
        const isSearching = Boolean(query.trim())
        const displayed = isSearching ? filtered : filtered.slice(0, visibleCount)
        const remaining = filtered.length - displayed.length
        return (
          <>
            <div className="mt-6 space-y-3">
              {filtered.length === 0 ? (
                <div className="rounded-2xl border border-sand bg-white p-8 text-center text-sm text-ink/75">
                  {lang === 'vi'
                    ? 'Không tìm thấy câu hỏi phù hợp. Bạn hãy nhắn trực tiếp cho chúng tôi để được giải đáp ngay.'
                    : 'No matching questions found. Message our team directly and we will be glad to help.'}
                </div>
              ) : (
                displayed.map((item, idx) => (
                  <details
                    key={item.id}
                    open={idx === 0 || isSearching}
                    className="group rounded-2xl border border-sand bg-white p-5 shadow-sm open:border-teal/50"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink">
                      <div>
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-teal-dark">
                          {lang === 'vi' ? TOPIC_LABELS_VI[item.topic] || item.topic : item.topic}
                        </span>
                        <span>{lang === 'vi' ? item.qVi : item.qEn}</span>
                      </div>
                      <span className="shrink-0 text-xl font-normal text-teal transition group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 border-t border-sand/60 pt-3 text-justify text-sm leading-relaxed text-ink/85">
                      {lang === 'vi' ? item.aVi : item.aEn}
                    </p>
                  </details>
                ))
              )}
            </div>
            {!isSearching && filtered.length > FAQ_INITIAL_VISIBLE && (
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filtered.length)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-teal bg-white px-5 py-2 text-sm font-semibold text-teal transition hover:bg-teal hover:text-white"
                  >
                    {lang === 'vi'
                      ? `Xem thêm ${remaining} câu hỏi thường gặp`
                      : `Show ${remaining} more FAQs`}
                  </button>
                )}
                {visibleCount > FAQ_INITIAL_VISIBLE && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(FAQ_INITIAL_VISIBLE)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory px-5 py-2 text-sm font-semibold text-ink transition hover:border-teal hover:text-teal-dark"
                  >
                    {lang === 'vi' ? 'Thu gọn' : 'Show less'}
                  </button>
                )}
              </div>
            )}
          </>
        )
      })()}

      {/* Policy shortcuts */}
      <div className="mt-10 rounded-2xl border border-sand bg-sand/50 p-6">
        <h2 className="font-serif text-xl font-bold text-ink">
          {lang === 'vi' ? 'Xem thêm chính sách chi tiết' : 'Detailed Policy Documents'}
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            { path: '/booking-policy', label: t('bookingPolicy') },
            { path: '/cancellation', label: t('cancellationPolicy') },
            { path: '/payment', label: t('paymentPolicy') },
            { path: '/refund', label: t('refundPolicy') },
            { path: '/terms', label: t('termsConditions') },
            { path: '/privacy', label: t('privacyPolicy') },
          ].map(link => (
            <button
              key={link.path}
              type="button"
              onClick={() => onNavigate(link.path)}
              className="rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-ink hover:border-teal hover:text-teal"
            >
              {link.label}
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4">
          <p className="text-xs text-ink/75">
            {lang === 'vi' ? 'Vẫn còn câu hỏi riêng cho đoàn của bạn?' : 'Still have a question specific to your group?'}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="rounded-full border border-teal bg-white px-4 py-1.5 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
            >
              {t('contact')}
            </button>
            <a
              href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi có một câu hỏi.' : 'Hi DAD Explore, I have a question.', activeWa)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-amber px-4 py-1.5 text-xs font-bold text-ink hover:brightness-95"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
