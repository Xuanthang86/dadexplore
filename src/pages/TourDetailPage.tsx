import { useState } from 'react'
import { Breadcrumb } from '../components/Breadcrumb'
import PriceDisplay from '../components/PriceDisplay'
import { ReviewTextCard } from '../components/ReviewParts'
import { SITE } from '../config'
import { Review } from '../data/reviews'
import { categoryLabelsVi, getLocalizedStops, Tour } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { getPriceDisplay } from '../lib/pricing'
import { sortHighlightFirst } from '../lib/reviewHelpers'
import { shareUrl, wa } from '../lib/share'

interface TourDetailPageProps {
  tour: Tour
  allTours: Tour[]
  reviews: Review[]
  onBack: () => void
  onOpenTours?: () => void
  onOpenTour: (slug: string) => void
  onBookTour: (tour: Tour) => void
  usdToVnd?: number
  whatsappNumber?: string
}

export default function TourDetailPage({
  tour,
  allTours,
  reviews,
  onBack,
  onOpenTours,
  onOpenTour,
  onBookTour,
  usdToVnd,
  whatsappNumber,
}: TourDetailPageProps) {
  const { t, lang, currency } = useI18n()
  const [heroImg, setHeroImg] = useState(tour.image)
  const [copied, setCopied] = useState(false)

  const activeRate = usdToVnd || SITE.usdToVnd
  const name = lang === 'vi' ? tour.nameVi : tour.name
  const duration = lang === 'vi' ? tour.durationVi : tour.duration
  const departure = lang === 'vi' ? tour.departureTimeVi : tour.departureTime
  const groupSize = lang === 'vi' ? tour.groupSizeVi : tour.groupSize
  const vehicle = lang === 'vi' ? tour.vehicleVi : tour.vehicle
  const pickup = lang === 'vi' ? tour.pickupVi : tour.pickup
  const description = lang === 'vi' ? tour.descriptionVi : tour.description
  const included = lang === 'vi' ? tour.includedVi : tour.included
  const excluded = lang === 'vi' ? tour.excludedVi : tour.excluded
  const stops = getLocalizedStops(tour, lang)
  const policy = lang === 'vi' ? tour.cancellationPolicyVi : tour.cancellationPolicyEn
  const catLabel = lang === 'vi' ? categoryLabelsVi[tour.category] : tour.category
  const priceDisplay = getPriceDisplay(tour.pricing, currency, lang, activeRate)
  const waMsg =
    lang === 'vi'
      ? `Xin chào DAD Explore, tôi muốn hỏi thêm về tour ${name}${priceDisplay.isContact ? ' (vui lòng báo giá)' : ` (${priceDisplay.label})`}.`
      : `Hi DAD Explore, I'd like to inquire about ${name}${priceDisplay.isContact ? ' (please quote)' : ` (${priceDisplay.label})`}.`

  const related = allTours.filter(item => item.id !== tour.id).slice(0, 3)
  const matchingReviews = sortHighlightFirst(reviews.filter(r => r.category === tour.category))

  const copyClean = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(`/tours/${tour.slug}`))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article className="bg-ivory">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-5 md:pt-6">
        <Breadcrumb
          className="mb-4"
          items={[
            { label: t('backHome'), onClick: onBack },
            { label: t('tours'), onClick: onOpenTours },
            { label: name },
          ]}
        />

        <div className="mt-4 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-sand bg-sand">
              <img
                src={heroImg}
                alt={lang === 'vi' ? tour.imageAltVi : tour.imageAlt}
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            {tour.gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {tour.gallery.map(img => (
                  <button
                    key={img.src}
                    type="button"
                    onClick={() => setHeroImg(img.src)}
                    className={`overflow-hidden rounded-xl border-2 transition ${
                      heroImg === img.src ? 'border-teal' : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.src}
                      alt={lang === 'vi' ? img.altVi : img.alt}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className="flex flex-col rounded-2xl border border-sand bg-white p-6 shadow-sm lg:col-span-5">
            <span className="w-fit rounded bg-sand px-2.5 py-1 text-xs font-semibold text-ink">
              {catLabel}
            </span>
            <h1 className="mt-3 text-2xl font-bold text-teal-dark md:text-4xl">{name}</h1>
            <p className="mt-3 text-justify text-sm leading-relaxed text-ink/85">{description}</p>

            <div className="mt-5 rounded-xl border border-sand bg-ivory p-4">
              <PriceDisplay
                price={tour.pricing}
                variant="large"
                usdToVnd={activeRate}
                contactHref={wa(waMsg, whatsappNumber)}
                contactLabel={lang === 'vi' ? 'Liên hệ báo giá' : 'Contact for quote'}
              />
              {(lang === 'vi' ? tour.pricing.noteVi : tour.pricing.noteEn) && (
                <p className="mt-2 text-justify text-xs leading-relaxed text-ink/70">
                  {lang === 'vi' ? tour.pricing.noteVi : tour.pricing.noteEn}
                </p>
              )}
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-sand/50 p-3">
                <dt className="font-semibold text-ink/60">{t('duration')}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{duration}</dd>
              </div>
              <div className="rounded-lg bg-sand/50 p-3">
                <dt className="font-semibold text-ink/60">{lang === 'vi' ? 'Khởi hành' : 'Departure'}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{departure}</dd>
              </div>
              <div className="rounded-lg bg-sand/50 p-3">
                <dt className="font-semibold text-ink/60">{lang === 'vi' ? 'Quy mô nhóm' : 'Group size'}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{groupSize}</dd>
              </div>
              <div className="rounded-lg bg-sand/50 p-3">
                <dt className="font-semibold text-ink/60">{lang === 'vi' ? 'Phương tiện' : 'Vehicle'}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{vehicle}</dd>
              </div>
            </dl>

            <div className="mt-auto space-y-2.5 pt-6">
              <button
                type="button"
                onClick={() => onBookTour(tour)}
                className="w-full rounded-full bg-teal px-4 py-2 text-center text-xs font-semibold leading-snug text-white transition hover:bg-teal-dark sm:px-5 sm:py-3 sm:text-sm"
              >
                {t('bookNow')} - {name}
              </button>
              <a
                href={wa(waMsg, whatsappNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-full bg-amber px-4 py-2 text-center text-xs font-bold leading-snug text-ink transition hover:brightness-95 sm:px-5 sm:py-3 sm:text-sm"
              >
                {t('bookWa')}
              </a>
              <button
                type="button"
                onClick={copyClean}
                className="w-full rounded-full border border-sand px-4 py-2 text-xs font-semibold text-ink/80 hover:border-teal"
              >
                {copied ? t('linkCopied') : t('copyLink')}
              </button>
            </div>
          </aside>
        </div>

        <div className="mt-8 grid gap-6 md:mt-10 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <h2 className="text-xl font-bold text-ink sm:text-2xl">
              {lang === 'vi' ? 'Lịch trình chi tiết' : 'Detailed Itinerary'}
            </h2>
            <ol className="mt-4 space-y-3 border-l-2 border-teal/40 pl-5">
              {tour.itinerary.map(item => (
                <li key={`${item.time}-${item.titleEn}`} className="relative rounded-xl border border-sand bg-white p-4">
                  <span className="inline-block rounded bg-teal/10 px-2 py-0.5 text-xs font-bold text-teal-dark">
                    {item.time}
                  </span>
                  <h3 className="mt-1.5 font-serif text-lg font-bold text-ink">
                    {lang === 'vi' ? item.titleVi : item.titleEn}
                  </h3>
                  <p className="mt-1 text-justify text-sm leading-relaxed text-ink/80">
                    {lang === 'vi' ? item.detailVi : item.detailEn}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
            <div className="rounded-2xl border border-sand bg-sand/50 p-5 text-sm">
              <h2 className="font-serif text-lg font-bold text-ink">{t('pickup')}</h2>
              <p className="mt-2 text-justify leading-relaxed text-ink/85">{pickup}</p>
            </div>
            <div className="rounded-2xl border border-sand bg-sand/50 p-5 text-sm">
              <h2 className="font-serif text-lg font-bold text-ink">{t('cancellationPolicy')}</h2>
              <p className="mt-2 text-justify leading-relaxed text-ink/85">{policy}</p>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5">
              <h2 className="font-serif text-lg font-bold text-ink">{t('stops')}</h2>
              <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
                {stops.map(s => (
                  <li key={s} className="rounded-full bg-sand px-2.5 py-1 font-medium text-ink">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        <section
          className={`mt-8 grid gap-4 md:mt-10 ${
            tour.optionalServices.length > 0 ? 'md:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'
          }`}
        >
          <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-teal-dark">{t('included')}</h2>
            <ul className="mt-3 space-y-2 text-sm text-ink/85">
              {included.map(item => (
                <li key={item} className="flex gap-2">
                  <span className="shrink-0 font-bold text-teal">✓</span>
                  <span className="text-justify">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-ink">{t('excluded')}</h2>
            <ul className="mt-3 space-y-2 text-sm text-ink/85">
              {excluded.map(item => (
                <li key={item} className="flex gap-2">
                  <span className="shrink-0 font-bold text-ink/45">-</span>
                  <span className="text-justify">{item}</span>
                </li>
              ))}
            </ul>
          </div>
          {tour.optionalServices.length > 0 && (
            <div className="rounded-2xl border border-sand bg-white p-5 shadow-sm md:col-span-2 lg:col-span-1">
              <h2 className="text-lg font-bold text-ink">
                {lang === 'vi' ? 'Dịch vụ tùy chọn' : 'Optional Add-ons'}
              </h2>
              <ul className="mt-3 divide-y divide-sand text-sm">
                {tour.optionalServices.map(opt => (
                  <li key={opt.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <span className="font-medium text-ink">
                      {lang === 'vi' ? opt.nameVi : opt.nameEn}
                    </span>
                    <PriceDisplay
                      price={opt.price}
                      variant="inline"
                      usdToVnd={activeRate}
                      contactHref={wa(
                        lang === 'vi'
                          ? `Xin chào DAD Explore, tôi muốn hỏi giá dịch vụ "${opt.nameVi}" cho tour ${name}.`
                          : `Hi DAD Explore, I'd like a quote for "${opt.nameEn}" on ${name}.`,
                        whatsappNumber
                      )}
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {tour.faqs.length > 0 && (
          <section className="mt-8 md:mt-10">
            <h2 className="text-2xl font-bold text-ink">{t('faq')}</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {tour.faqs.map(faq => (
                <details key={faq.qEn} className="rounded-xl border border-sand bg-white p-4 shadow-sm">
                  <summary className="cursor-pointer font-semibold text-ink">
                    {lang === 'vi' ? faq.qVi : faq.qEn}
                  </summary>
                  <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
                    {lang === 'vi' ? faq.aVi : faq.aEn}
                  </p>
                </details>
              ))}
            </div>
          </section>
        )}

        {matchingReviews.length > 0 && (
          <section className="mt-8 md:mt-10">
            <h2 className="text-2xl font-bold text-ink">{t('reviews')}</h2>
            <div
              className={`mt-4 grid gap-4 ${
                matchingReviews.length === 1
                  ? 'max-w-2xl grid-cols-1'
                  : matchingReviews.length === 2 || matchingReviews.length === 4
                    ? 'sm:grid-cols-2'
                    : 'sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {matchingReviews.map((r, idx) => {
                const spanTwo =
                  matchingReviews.length >= 5 &&
                  matchingReviews.length % 3 === 2 &&
                  idx === 0
                return (
                  <div key={r.id} className={spanTwo ? 'sm:col-span-2 lg:col-span-2' : ''}>
                    <ReviewTextCard review={r} lang={lang} />
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <section className="mt-8 border-t border-sand py-8 md:mt-10 md:py-10">
          <h2 className="text-2xl font-bold text-ink">
            {lang === 'vi' ? 'Các hành trình liên quan' : 'Related Tours'}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-3">
            {related.map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenTour(item.slug)}
                className="group overflow-hidden rounded-2xl border border-sand bg-white text-left transition hover:shadow-md"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-sand">
                  <img
                    src={item.image}
                    alt={lang === 'vi' ? item.imageAltVi : item.imageAlt}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <p className="font-serif text-lg font-bold text-ink">
                    {lang === 'vi' ? item.nameVi : item.name}
                  </p>
                  <div className="mt-1.5">
                    <PriceDisplay price={item.pricing} variant="inline" usdToVnd={activeRate} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </article>
  )
}
