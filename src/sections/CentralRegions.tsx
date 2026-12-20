import { DestinationRegion, destinations as defaultDestinations } from '../data/destinations'
import { useI18n } from '../lib/i18n'

interface CentralRegionsProps {
  onOpenTourSlug: (slug: string) => void
  destinations?: DestinationRegion[]
}

export default function CentralRegions({ onOpenTourSlug, destinations }: CentralRegionsProps) {
  const { lang } = useI18n()
  const list = destinations && destinations.length > 0 ? destinations : defaultDestinations

  return (
    <section id="regions" className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Điểm đến cốt lõi' : 'Explore Central Vietnam'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">
          {lang === 'vi' ? 'Miền Trung Việt Nam' : 'Central Regions of Vietnam'}
        </h2>
        <p className="mt-2 text-justify text-sm leading-relaxed text-ink/75">
          {lang === 'vi'
            ? 'Bốn vùng di sản, biển xanh và cung đường đèo đặc sắc - dễ dàng kết nối linh hoạt trong 1 đến 5 ngày.'
            : 'Four heritage hubs, coastlines, and scenic mountain passes - effortlessly linked across one to five private travel days.'}
        </p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 md:gap-5">
        {list.map(dest => (
          <article
            key={dest.id}
            className="group overflow-hidden rounded-2xl border border-sand bg-white shadow-sm transition hover:shadow-md"
          >
            <div className="grid sm:grid-cols-12">
              <div className="relative aspect-[4/3] overflow-hidden bg-sand sm:col-span-5 sm:aspect-auto">
                <img
                  src={dest.image}
                  alt={lang === 'vi' ? dest.imageAltVi : dest.imageAlt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-col p-5 sm:col-span-7">
                <h3 className="font-serif text-xl font-bold text-teal-dark">
                  {lang === 'vi' ? dest.nameVi : dest.nameEn}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-amber">
                  {lang === 'vi' ? dest.subtitleVi : dest.subtitleEn}
                </p>
                <p className="mt-2.5 text-justify text-sm leading-relaxed text-ink/80">
                  {lang === 'vi' ? dest.descriptionVi : dest.descriptionEn}
                </p>
                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => onOpenTourSlug(dest.relatedTourSlug)}
                    className="text-xs font-bold text-teal hover:text-teal-dark hover:underline"
                  >
                    {lang === 'vi' ? 'Xem lịch trình liên quan →' : 'View related tour →'}
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
