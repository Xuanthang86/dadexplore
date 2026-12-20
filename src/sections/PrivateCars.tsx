import PriceDisplay from '../components/PriceDisplay'
import { Vehicle } from '../data/vehicles'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface PrivateCarsProps {
  vehicles: Vehicle[]
  onBookCar: (vehicle: Vehicle, isAirport?: boolean) => void
}

export default function PrivateCars({ vehicles, onBookCar }: PrivateCarsProps) {
  const { lang, t } = useI18n()

  return (
    <section id="cars" className="bg-sand/60 py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {lang === 'vi' ? 'Đội xe riêng & Đưa đón sân bay' : 'Private Car Services & Airport Transfers'}
            </p>
            <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">
              {lang === 'vi' ? 'Xe riêng 4 – 7 – 9 – 16 chỗ' : 'Private Cars (4, 7, 9 & 16 Seats)'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              {lang === 'vi'
                ? 'Xe máy lạnh đời mới, tài xế địa phương tận tâm. Nhận đưa đón sân bay quốc tế Đà Nẵng (DAD), chuyển khách sạn Đà Nẵng – Hội An – Huế và thuê xe theo ngày.'
                : 'Clean air-conditioned vehicles with local drivers for Da Nang Airport (DAD) transfers, hotel-to-hotel rides between Da Nang, Hoi An, and Hue, or full-day charters.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onBookCar(vehicles[1] ?? vehicles[0], true)}
            className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-dark"
          >
            {lang === 'vi' ? 'Đặt đón tiễn sân bay DAD' : 'Book Airport Transfer (DAD)'}
          </button>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {vehicles.map(v => (
            <article key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-sand bg-white shadow-sm">
              <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                <img
                  src={v.image}
                  alt={v.imageAlt}
                  loading="lazy"
                  className="h-full w-full object-cover"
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
                  <PriceDisplay price={v.pricing} variant="inline" />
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
                    href={wa(`Hi DAD Explore, I need a quote for a ${v.nameEn}.`)}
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
