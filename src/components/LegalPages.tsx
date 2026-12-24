import { FormEvent, useState } from 'react'
import { Breadcrumb } from './Breadcrumb'
import { SITE } from '../config'
import { getResolvedPolicy, POLICY_ORDER, PolicyKind } from '../data/policies'
import { getAdAttribution } from '../lib/analytics'
import { createBooking } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { getPhoneValidationMessage, isValidPhone, shouldShowPhoneWarning } from '../lib/phone'
import { wa } from '../lib/share'
import { formatIsoToDdMmYyyy } from './DateField'

export type { PolicyKind }

interface LegalPageProps {
  onBack: () => void
  settings?: Record<string, string>
}

export function PolicyPage({
  kind,
  onBack,
  onNavigate,
  settings,
}: {
  kind: PolicyKind
  onBack: () => void
  onNavigate?: (path: string, hash?: string) => void
  settings?: Record<string, string>
}) {
  const { t, lang } = useI18n()
  const doc = getResolvedPolicy(kind, settings)
  const sections = lang === 'vi' ? doc.sectionsVi : doc.sectionsEn
  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeEmail = settings?.contact_email || SITE.email
  const updatedDisplay = formatIsoToDdMmYyyy(doc.updatedAt) || '20/12/2026'

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <Breadcrumb
        items={[
          { label: t('backHome'), onClick: onBack },
          { label: lang === 'vi' ? doc.titleVi : doc.titleEn },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Convenient sticky Policy switcher sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="rounded-2xl border border-sand bg-white p-4 shadow-sm lg:sticky lg:top-24">
            <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-dark">
              {lang === 'vi' ? 'Tất cả chính sách' : 'All Policies'}
            </p>
            <nav aria-label={lang === 'vi' ? 'Danh mục chính sách' : 'Policy navigation'} className="mt-2.5 flex flex-col gap-1">
              {POLICY_ORDER.map(item => {
                const active = item.kind === kind
                return (
                  <a
                    key={item.kind}
                    href={item.path}
                    onClick={e => {
                      e.preventDefault()
                      if (onNavigate) onNavigate(item.path)
                    }}
                    className={`rounded-xl px-3 py-2 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-teal/35 focus-visible:ring-offset-0 ${
                      active
                        ? 'bg-teal font-semibold text-white'
                        : 'text-ink/80 hover:bg-sand/60 hover:text-teal-dark'
                    }`}
                  >
                    {lang === 'vi' ? item.labelVi : item.labelEn}
                  </a>
                )
              })}
            </nav>

            <div className="mt-4 space-y-1 border-t border-sand pt-3 text-xs">
              {[
                { path: '/faq', label: t('faq') },
                { path: '/track-booking', label: t('trackBooking') },
                { path: '/contact', label: t('contact') },
              ].map(link => (
                <a
                  key={link.path}
                  href={link.path}
                  onClick={e => {
                    e.preventDefault()
                    onNavigate?.(link.path)
                  }}
                  className="flex items-center justify-between rounded-xl px-3 py-2 font-semibold text-teal-dark outline-none transition hover:bg-sand/60 hover:text-teal focus-visible:ring-2 focus-visible:ring-teal/35"
                >
                  <span>{link.label}</span>
                  <span aria-hidden="true" className="text-teal/70">→</span>
                </a>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Policy Content */}
        <div className="lg:col-span-8 xl:col-span-9">
          <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {t('legalUpdated')}: {updatedDisplay}
            </p>
            <h1 className="mt-2 font-serif text-2xl font-bold text-teal-dark md:text-4xl">
              {lang === 'vi' ? doc.titleVi : doc.titleEn}
            </h1>
            <p className="mt-3 text-justify text-sm leading-relaxed text-ink/80 md:text-base">
              {lang === 'vi' ? doc.summaryVi : doc.summaryEn}
            </p>

            <div className="mt-6 space-y-6 border-t border-sand pt-6 text-justify text-sm leading-relaxed text-ink/90">
              {sections.map(s => (
                <section key={s.heading}>
                  <h2 className="font-serif text-xl font-bold text-ink">{s.heading}</h2>
                  <p className="mt-2 text-justify">{s.body}</p>
                </section>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-sand bg-sand/50 p-5">
              <p className="font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? 'Cần giải đáp thêm về chính sách này?' : 'Need clarification on this policy?'}
              </p>
              <p className="mt-1 text-xs text-ink/75">
                {lang === 'vi'
                  ? `Liên hệ trực tiếp đội ngũ DAD Explore qua WhatsApp hoặc email ${activeEmail}.`
                  : `Reach the DAD Explore team directly on WhatsApp or email ${activeEmail}.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={wa(
                    lang === 'vi'
                      ? `Xin chào DAD Explore, tôi muốn hỏi về ${doc.titleVi}.`
                      : `Hi DAD Explore, I have a question about your ${doc.titleEn}.`,
                    activeWa
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink hover:brightness-95"
                >
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/contact')}
                  className="rounded-full border border-teal bg-white px-4 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
                >
                  {t('contact')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/', '#booking')}
                  className="rounded-full bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  {t('bookNow')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export function ContactPage({
  onBack,
  onNavigate,
  settings,
}: LegalPageProps & { onNavigate?: (path: string, hash?: string) => void }) {
  const { t, lang, currency } = useI18n()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [statusIsError, setStatusIsError] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeWaDisplay = settings?.whatsapp_display || SITE.whatsappDisplay
  const activeEmail = settings?.contact_email || SITE.email
  const activeHours = lang === 'vi' ? settings?.hours_vi || SITE.hours.vi : settings?.hours_en || SITE.hours.en
  const activeSocial = {
    Facebook: settings?.social_facebook || SITE.social.Facebook,
    Instagram: settings?.social_instagram || SITE.social.Instagram,
    TikTok: settings?.social_tiktok || SITE.social.TikTok,
  }
  const activeLocation = lang === 'vi' ? 'Đà Nẵng, Việt Nam' : SITE.location
  const fleetLabel = lang === 'vi' ? '4 chỗ - 7 chỗ - 9 chỗ - 16 chỗ' : SITE.fleet.join(' - ')
  const areaLabel = lang === 'vi' ? 'Đà Nẵng - Hội An - Huế - Miền Trung Việt Nam' : SITE.areaServed.join(' - ')

  const composed =
    lang === 'vi'
      ? [
          'Xin chào DAD Explore,',
          `Họ tên: ${name || '-'}`,
          phone ? `Điện thoại / WhatsApp: ${phone}` : '',
          email ? `Email: ${email}` : '',
          message ? `Nội dung: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          'Hi DAD Explore,',
          `Name: ${name || '-'}`,
          phone ? `Phone / WhatsApp: ${phone}` : '',
          email ? `Email: ${email}` : '',
          message ? `Message: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('')
    setStatusIsError(false)
    if (phone.trim() && !isValidPhone(phone)) {
      setPhoneTouched(true)
      setStatusIsError(true)
      setStatus(getPhoneValidationMessage(lang, false))
      return
    }
    setSubmitting(true)
    const idempotencyKey = `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const res = await createBooking({
      serviceType: 'custom',
      tourName: lang === 'vi' ? 'Liên hệ tư vấn chung' : 'General Contact Inquiry',
      adults: 1,
      children: 0,
      vehicleType: lang === 'vi' ? '4 chỗ' : SITE.fleet[0],
      optionalServices: [],
      customerName: name.trim(),
      customerEmail: email.trim() || undefined,
      customerPhone: phone.trim() || email.trim() || '-',
      notes: message.trim(),
      currency,
      priceMode: 'contact',
      lang,
      attribution: getAdAttribution(),
      idempotencyKey,
    })
    setSubmitting(false)
    if (res.ok && res.data) {
      setStatusIsError(false)
      setStatus(
        lang === 'vi'
          ? `Đã lưu yêu cầu (${res.data.bookingCode}). Chúng tôi sẽ liên hệ sớm!`
          : `Saved inquiry (${res.data.bookingCode}). Our team will reply soon!`
      )
      setName('')
      setPhone('')
      setPhoneTouched(false)
      setEmail('')
      setMessage('')
      return
    }
    setStatusIsError(true)
    setStatus(
      lang === 'vi'
        ? 'Máy chủ đặt tour chưa kết nối ở bản xem trước - hãy dùng nút WhatsApp hoặc Email bên cạnh để gửi trực tiếp.'
        : 'API backend is not attached in this static preview - please use the WhatsApp or Email buttons below to reach us directly.'
    )
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-sand bg-white px-3 py-2 text-sm'

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 md:py-10">
      <Breadcrumb
        items={[
          { label: t('backHome'), onClick: onBack },
          { label: t('contact') },
        ]}
      />

      <h1 className="text-2xl font-bold text-teal-dark md:text-4xl">{t('contact')}</h1>
      <p className="mt-3 text-justify text-sm leading-relaxed text-ink/80 md:text-[15px]">
        {lang === 'vi'
          ? 'Đội ngũ gia đình DAD Explore tại Đà Nẵng sẵn sàng tư vấn lịch trình và báo giá xe riêng (4-7-9-16 chỗ).'
          : 'Our family-run team in Da Nang replies quickly with honest starting prices and private itinerary advice.'}
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-6 rounded-2xl border border-sand bg-white p-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">{t('directChannels')}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <span className="font-semibold">WhatsApp: </span>
                <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  {SITE.whatsappNumbers.map((num, idx) => (
                    <span key={num.digits}>
                      {idx > 0 && <span className="mr-1.5 text-ink/40">·</span>}
                      <a
                        className="text-teal underline hover:text-teal-dark"
                        href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi có câu hỏi.' : 'Hi DAD Explore, I have a question.', num.digits)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {num.display}
                      </a>
                    </span>
                  ))}
                  {activeWa && !SITE.whatsappNumbers.some(n => n.digits === activeWa) && (
                    <span>
                      <span className="mr-1.5 text-ink/40">·</span>
                      <a
                        className="text-teal underline hover:text-teal-dark"
                        href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi có câu hỏi.' : 'Hi DAD Explore, I have a question.', activeWa)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {activeWaDisplay}
                      </a>
                    </span>
                  )}
                </span>
              </li>
              <li>
                <span className="font-semibold">Email: </span>
                <a className="text-teal underline" href={`mailto:${activeEmail}`}>
                  {activeEmail}
                </a>
              </li>
              <li>
                <span className="font-semibold">{t('locationLabel')}: </span>
                {activeLocation}
              </li>
              <li>
                <span className="font-semibold">{t('hoursLabel')}: </span>
                {activeHours}
              </li>
            </ul>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-teal-dark">{t('fleetLabel')}</h3>
            <p className="mt-1 text-sm text-ink">{fleetLabel}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-teal-dark">{t('serviceAreaLabel')}</h3>
            <p className="mt-1 text-sm text-ink">{areaLabel}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-teal-dark">{t('socialLabel')}</h3>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-medium sm:flex sm:flex-wrap sm:gap-3 sm:text-sm">
              {Object.entries(activeSocial).map(([platform, href]) => (
                <a
                  key={platform}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="whitespace-nowrap rounded-full border border-sand px-2.5 py-1.5 text-center hover:border-teal hover:text-teal sm:px-3.5"
                >
                  {platform}
                </a>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-sand bg-sand/60 p-6">
          <h2 className="font-serif text-xl font-bold text-ink">{t('quickMessage')}</h2>
          <div className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              {t('yourName')} <span className="text-red-600">*</span>
              <input required className={inputCls} value={name} placeholder={t('namePlaceholder')} onChange={e => setName(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('phoneLabel')}
              <input
                type="tel"
                inputMode="tel"
                aria-invalid={shouldShowPhoneWarning(phone, phoneTouched, false)}
                className={`${inputCls}${shouldShowPhoneWarning(phone, phoneTouched, false) ? ' !border-red-500 focus:!border-red-500 focus:!outline-none focus:!ring-2 focus:!ring-red-200' : ''}`}
                value={phone}
                placeholder="+84 ..."
                onChange={e => {
                  setPhone(e.target.value)
                  if (statusIsError) {
                    setStatus('')
                    setStatusIsError(false)
                  }
                }}
                onBlur={() => setPhoneTouched(true)}
              />
              {shouldShowPhoneWarning(phone, phoneTouched, false) && (
                <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
                  {getPhoneValidationMessage(lang, false)}
                </span>
              )}
            </label>
            <label className="block text-sm font-medium">
              {t('contactEmail')}
              <input type="email" className={inputCls} value={email} placeholder={t('emailPlaceholder')} onChange={e => setEmail(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('messageLabel')} <span className="text-red-600">*</span>
              <textarea required rows={4} className={inputCls} value={message} placeholder={t('messagePlaceholder')} onChange={e => setMessage(e.target.value)} />
            </label>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap lg:flex-nowrap">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 whitespace-nowrap rounded-full bg-teal px-4 py-2.5 text-center text-[13px] font-semibold text-white transition hover:bg-teal-dark disabled:opacity-60"
            >
              {submitting ? t('sending') : t('sendMessage')}
            </button>
            <a
              href={wa(composed, activeWa)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 whitespace-nowrap rounded-full bg-amber px-4 py-2.5 text-center text-[13px] font-bold text-ink transition hover:brightness-95"
            >
              {t('send')}
            </a>
            <a
              href={`mailto:${activeEmail}?subject=${encodeURIComponent(lang === 'vi' ? 'Liên hệ từ DAD Explore' : 'DAD Explore Inquiry')}&body=${encodeURIComponent(composed)}`}
              className="flex-1 whitespace-nowrap rounded-full border border-teal bg-white px-4 py-2.5 text-center text-[13px] font-semibold text-teal transition hover:bg-teal hover:text-white"
            >
              {t('email')}
            </a>
          </div>
          {status && (
            <p role={statusIsError ? 'alert' : 'status'} className={`mt-3 text-sm font-medium ${statusIsError ? 'text-red-700' : 'text-teal-dark'}`}>
              {status}
            </p>
          )}
        </form>
      </div>

      {onNavigate && (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-dark">
            {lang === 'vi' ? 'Truy cập nhanh' : 'Quick Links'}
          </p>
          <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { path: '/tours', label: t('tours') },
              { path: '/cars', label: t('privateCars') },
              { path: '/faq', label: t('faq') },
              { path: '/track-booking', label: t('trackBooking') },
              { path: '/booking-policy', label: t('bookingPolicy') },
              { path: '/cancellation', label: t('cancellationPolicy') },
            ].map(item => (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className="flex items-center justify-center rounded-xl border border-sand bg-ivory/60 px-3 py-2.5 text-center text-xs font-semibold text-teal-dark transition hover:border-teal hover:bg-teal hover:text-white"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
