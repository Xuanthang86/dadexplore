import PriceDisplay from '../components/PriceDisplay'
import { sanitizeVehicleImageUrl, Vehicle, VEHICLE_IMG_CLASS } from '../data/vehicles'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface PrivateCarsProps {
  vehicles: Vehicle[]
  onBookCar: (vehicle: Vehicle, isAirport?: boolean) => void
  usdToVnd?: number
  whatsappNumber?: string
}

export default function PrivateCars({ vehicles, onBookCar, usdToVnd, whatsappNumber }: PrivateCarsProps) {
  const { lang, t } = useI18n()
  const waCarHref = (v: Vehicle) => {
    const msg =
      lang === 'vi'
        ? `Xin chào DAD Explore, tôi cần báo giá thuê ${v.nameVi}.`
        : `Hi DAD Explore, I need a quote for a ${v.nameEn}.`
    return whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}` : wa(msg)
  }

  return (
    <section id="cars" className="w-full overflow-x-clip bg-sand/60 py-8 md:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {lang === 'vi' ? 'Đội xe riêng & Đưa đón sân bay' : 'Private Car Services & Airport Transfers'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">
              {lang === 'vi' ? 'Xe riêng 4 - 7 - 9 - 16 chỗ' : 'Private Cars (4, 7, 9 & 16 Seats)'}
            </h2>
            <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
              {lang === 'vi'
                ? 'Xe máy lạnh đời mới, tài xế địa phương tận tâm. Nhận đưa đón sân bay quốc tế Đà Nẵng (DAD), chuyển khách sạn Đà Nẵng - Hội An - Huế và thuê xe theo ngày.'
                : 'Clean air-conditioned vehicles with local drivers for Da Nang Airport (DAD) transfers, hotel-to-hotel rides between Da Nang, Hoi An, and Hue, or full-day charters.'}
            </p>
          </div>
          {vehicles.length > 0 && (
            <button
              type="button"
              onClick={() => onBookCar(vehicles[1] ?? vehicles[0], true)}
              className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-dark"
            >
              {lang === 'vi' ? 'Đặt đưa đón sân bay DAD' : 'Book Airport Transfer (DAD)'}
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
          {vehicles.map(v => (
            <article key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
              <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                <img
                  src={sanitizeVehicleImageUrl(v.image)}
                  alt={lang === 'vi' ? v.nameVi : v.imageAlt}
                  loading="lazy"
                  decoding="async"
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
                <h3 className="font-serif text-lg font-bold text-ink">
                  {lang === 'vi' ? v.nameVi : v.nameEn}
                </h3>
                <div className="mt-2">
                  <PriceDisplay
                    price={v.pricing}
                    variant="inline"
                    usdToVnd={usdToVnd}
                    contactHref={waCarHref(v)}
                  />
                </div>

                <dl className="mt-3 space-y-1 text-xs text-ink/80">
                  <div>
                    <dt className="inline font-semibold">{lang === 'vi' ? 'Số khách: ' : 'Capacity: '}</dt>
                    <dd className="inline">{lang === 'vi' ? v.passengersLabelVi : v.passengersLabel}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">{lang === 'vi' ? 'Hành lý: ' : 'Luggage: '}</dt>
                    <dd className="inline">{lang === 'vi' ? v.luggageVi : v.luggageEn}</dd>
                  </div>
                  <div>
                    <dt className="inline font-semibold">{lang === 'vi' ? 'Khu vực: ' : 'Areas: '}</dt>
                    <dd className="inline">{(lang === 'vi' ? v.serviceAreasVi : v.serviceAreasEn).slice(0, 3).join(', ')}</dd>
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
                    className="rounded-full bg-teal px-3 py-2 text-center text-xs font-semibold leading-snug text-white transition hover:bg-teal-dark"
                  >
                    {t('bookNow')}
                  </button>
                  <a
                    href={waCarHref(v)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-teal px-3 py-2 text-center text-xs font-semibold leading-snug text-teal transition hover:bg-teal hover:text-white"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
