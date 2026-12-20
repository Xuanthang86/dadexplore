import { FormEvent, useState } from 'react'
import { SITE } from '../config'
import { useI18n } from '../lib/i18n'
import { sendLead, wa } from '../lib/share'

interface LegalPageProps {
  onBack: () => void
}

export function PrivacyPage({ onBack }: LegalPageProps) {
  const { t, lang } = useI18n()
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 text-sm font-semibold text-teal hover:text-teal-dark"
      >
        ← {t('backHome')}
      </button>
      <h1 className="text-4xl font-bold text-teal-dark">{t('privacyPolicy')}</h1>
      <p className="mt-2 text-sm text-ink/60">{t('legalUpdated')}: 2026-12-20</p>

      {lang === 'en' ? (
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink/90">
          <section>
            <h2 className="text-xl font-bold text-ink">1. Who we are</h2>
            <p className="mt-2">
              {SITE.name} (“DAD Explore”), founded by {SITE.founder} in {SITE.location}, operates private tours and vehicle transfers across {SITE.areaServed.join(', ')}. You can reach us at{' '}
              <a className="font-medium text-teal underline" href={`mailto:${SITE.email}`}>{SITE.email}</a> or via WhatsApp.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">2. Information we collect</h2>
            <p className="mt-2">
              We only collect information you voluntarily send when inquiring about a trip, booking a private vehicle, or subscribing to our travel notes: name, email address, travel dates, group size, pickup area, vehicle preference, and itinerary notes.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">3. How we use your information</h2>
            <p className="mt-2">
              We use your details solely to prepare your quote, coordinate drivers or English-speaking guides, confirm tickets (such as Ba Na Hills cable car tickets), and send travel notes if you subscribed. We never sell or rent your personal information to third parties.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">4. Clean links &amp; tracking parameters</h2>
            <p className="mt-2">
              This website does not intentionally inject third-party advertising trackers into canonical URLs or share links, and automatically removes click-tracking parameters such as <code>fbclid</code>, <code>aem_*</code>, and <code>gclid</code> from the address bar when you load the page.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">5. Third-party services</h2>
            <p className="mt-2">
              When you choose to contact us via WhatsApp, email, or social channels (Facebook, Instagram, TikTok), those platforms handle data under their own privacy policies. If a booking webhook is enabled by the site administrator, form data is forwarded over HTTPS strictly to process your inquiry.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">6. Your choices</h2>
            <p className="mt-2">
              To update, export, or delete any inquiry details or unsubscribe from travel notes, email{' '}
              <a className="font-medium text-teal underline" href={`mailto:${SITE.email}`}>{SITE.email}</a>.
            </p>
          </section>
        </div>
      ) : (
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink/90">
          <section>
            <h2 className="text-xl font-bold text-ink">1. Đơn vị vận hành</h2>
            <p className="mt-2">
              {SITE.name} (“DAD Explore”), sáng lập bởi {SITE.founder} tại {SITE.location}, cung cấp tour riêng và xe đưa đón (4–7–9–16 chỗ) tại {SITE.areaServed.join(', ')}. Liên hệ qua{' '}
              <a className="font-medium text-teal underline" href={`mailto:${SITE.email}`}>{SITE.email}</a> hoặc WhatsApp.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">2. Thông tin thu thập</h2>
            <p className="mt-2">
              Chúng tôi chỉ tiếp nhận thông tin bạn chủ động gửi khi hỏi tour, đặt xe hoặc đăng ký bản tin: họ tên, email, ngày khởi hành, số lượng khách, điểm đón, loại xe và ghi chú lịch trình.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">3. Mục đích sử dụng</h2>
            <p className="mt-2">
              Thông tin chỉ được dùng để báo giá, sắp xếp tài xế hoặc hướng dẫn viên tiếng Anh, đặt vé tham quan (như cáp treo Bà Nà Hills) và gửi bản tin du lịch nếu bạn đã đăng ký. Chúng tôi không bán hay cho thuê dữ liệu cá nhân cho bên thứ ba.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">4. Link sạch &amp; tham số theo dõi</h2>
            <p className="mt-2">
              Website không giữ lại các tham số theo dõi như <code>fbclid</code>, <code>aem_*</code> hay <code>gclid</code> trong thẻ canonical hoặc link chia sẻ, và tự động làm sạch thanh địa chỉ ngay khi tải trang.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">5. Dịch vụ bên thứ ba</h2>
            <p className="mt-2">
              Khi bạn liên hệ qua WhatsApp, email hoặc mạng xã hội (Facebook, Instagram, TikTok), dữ liệu được xử lý theo chính sách riêng của từng nền tảng đó. Nếu webhook đặt tour được cấu hình, dữ liệu biểu mẫu chỉ được gửi qua HTTPS để xử lý yêu cầu của bạn.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">6. Quyền của bạn</h2>
            <p className="mt-2">
              Bạn có thể yêu cầu chỉnh sửa, xóa thông tin đặt tour hoặc hủy đăng ký bản tin bất kỳ lúc nào qua email{' '}
              <a className="font-medium text-teal underline" href={`mailto:${SITE.email}`}>{SITE.email}</a>.
            </p>
          </section>
        </div>
      )}
    </article>
  )
}

export function TermsPage({ onBack }: LegalPageProps) {
  const { t, lang } = useI18n()
  return (
    <article className="mx-auto max-w-3xl px-4 py-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 text-sm font-semibold text-teal hover:text-teal-dark"
      >
        ← {t('backHome')}
      </button>
      <h1 className="text-4xl font-bold text-teal-dark">{t('termsConditions')}</h1>
      <p className="mt-2 text-sm text-ink/60">{t('legalUpdated')}: 2026-12-20</p>

      {lang === 'en' ? (
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink/90">
          <section>
            <h2 className="text-xl font-bold text-ink">1. Starting prices &amp; quotes</h2>
            <p className="mt-2">
              All rates displayed on the website (such as City Tours from $20/pax, Ba Na Hills ticket included from $50/pax, Da Nang – Hue from $30/pax, and Hoi An from $20/pax) are transparent starting prices per guest. Final confirmed pricing depends on group size, vehicle type (4, 7, 9, or 16 seats), travel date, pickup location, and optional tickets or guides.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">2. Booking confirmation</h2>
            <p className="mt-2">
              Submitting the trip builder form or messaging via WhatsApp is an inquiry. A booking is confirmed once both sides agree on the final itinerary, pickup time, total price, and any deposit needed for prepaid tickets (e.g., Sun World Ba Na Hills).
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">3. Changes &amp; cancellations</h2>
            <p className="mt-2">
              Because every trip is private, schedule adjustments for weather, flights, or personal pace are handled flexibly whenever possible. Please notify us at least 24 hours before departure for route changes or cancellations. Non-refundable third-party tickets already issued follow the attraction operator’s policy.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">4. Safety &amp; local conditions</h2>
            <p className="mt-2">
              Routes such as Hai Van Pass, Ba Na Hills cable cars, and Cam Thanh boat rides may be adjusted during severe weather or official advisories for guest safety. Guests are encouraged to maintain personal travel insurance covering medical and trip interruptions.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">5. Contact</h2>
            <p className="mt-2">
              Questions about these terms can be directed to{' '}
              <a className="font-medium text-teal underline" href={`mailto:${SITE.email}`}>{SITE.email}</a> or via WhatsApp.
            </p>
          </section>
        </div>
      ) : (
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink/90">
          <section>
            <h2 className="text-xl font-bold text-ink">1. Giá khởi điểm &amp; báo giá</h2>
            <p className="mt-2">
              Mức giá hiển thị trên website (City Tours từ $20/khách, Bà Nà Hills gồm vé từ $50/khách, Đà Nẵng – Huế từ $30/khách, Hội An từ $20/khách) là giá khởi điểm minh bạch. Báo giá chốt phụ thuộc vào số lượng khách, loại xe (4, 7, 9 hoặc 16 chỗ), ngày đi, điểm đón và các vé/HDV tùy chọn.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">2. Xác nhận đặt tour</h2>
            <p className="mt-2">
              Việc gửi biểu mẫu thiết kế tour hoặc nhắn tin WhatsApp là yêu cầu tư vấn. Đặt dịch vụ được xác nhận sau khi hai bên thống nhất lịch trình, giờ đón, tổng chi phí và khoản đặt cọc (nếu cần mua trước vé Sun World Ba Na Hills hoặc dịch vụ bên thứ ba).
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">3. Thay đổi &amp; hủy chuyến</h2>
            <p className="mt-2">
              Vì là tour xe riêng, chúng tôi hỗ trợ linh hoạt điều chỉnh giờ giấc khi chuyến bay trễ hoặc thay đổi thời tiết. Vui lòng thông báo trước ít nhất 24 giờ nếu cần đổi lịch hoặc hủy. Các vé tham quan đã xuất trước tuân theo chính sách hoàn/đổi của khu du lịch.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">4. An toàn &amp; điều kiện thời tiết</h2>
            <p className="mt-2">
              Cung đường đèo Hải Vân, cáp treo Bà Nà Hills hoặc thuyền thúng Cẩm Thanh có thể được điều chỉnh khi thời tiết xấu hoặc có khuyến cáo an toàn. Du khách nên chủ động trang bị bảo hiểm du lịch cá nhân.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-bold text-ink">5. Liên hệ</h2>
            <p className="mt-2">
              Mọi thắc mắc về điều khoản xin gửi về{' '}
              <a className="font-medium text-teal underline" href={`mailto:${SITE.email}`}>{SITE.email}</a> hoặc nhắn trực tiếp qua WhatsApp.
            </p>
          </section>
        </div>
      )}
    </article>
  )
}

export function ContactPage({ onBack }: LegalPageProps) {
  const { t, lang } = useI18n()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const composed = [
    `Hi DAD Explore,`,
    `Name: ${name || '-'}`,
    email ? `Email: ${email}` : '',
    message ? `Message: ${message}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!SITE.webhook) {
      setStatus(t('noWebhookHint'))
      return
    }
    setSubmitting(true)
    const ok = await sendLead({ type: 'contact', name, email, message })
    setSubmitting(false)
    setStatus(ok ? t('webhookSent') : t('webhookError'))
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-sand bg-white px-3 py-2 text-sm'

  return (
    <section className="mx-auto max-w-5xl px-4 py-14">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 text-sm font-semibold text-teal hover:text-teal-dark"
      >
        ← {t('backHome')}
      </button>

      <h1 className="text-4xl font-bold text-teal-dark">{t('contact')}</h1>
      <p className="mt-3 max-w-2xl text-ink/80">
        {lang === 'vi'
          ? 'Đội ngũ gia đình DAD Explore tại Đà Nẵng sẵn sàng tư vấn lịch trình và báo giá xe riêng (4–7–9–16 chỗ) trong ngày.'
          : 'Our family-run team in Da Nang replies quickly with honest starting prices and private itinerary advice.'}
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="space-y-6 rounded-2xl border border-sand bg-white p-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">{t('directChannels')}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <span className="font-semibold">WhatsApp: </span>
                <a
                  className="text-teal underline"
                  href={wa('Hi DAD Explore, I have a question about a tour.')}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {SITE.whatsappDisplay}
                </a>
              </li>
              <li>
                <span className="font-semibold">Email: </span>
                <a className="text-teal underline" href={`mailto:${SITE.email}`}>
                  {SITE.email}
                </a>
              </li>
              <li>
                <span className="font-semibold">Location: </span>
                {SITE.location}
              </li>
              <li>
                <span className="font-semibold">{t('hoursLabel')}: </span>
                {SITE.hours[lang]}
              </li>
            </ul>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('fleetLabel')}</h3>
            <p className="mt-1 text-sm text-ink/85">{SITE.fleet.join(' · ')}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('serviceAreaLabel')}</h3>
            <p className="mt-1 text-sm text-ink/85">{SITE.areaServed.join(' · ')}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">Social</h3>
            <div className="mt-2 flex flex-wrap gap-3 text-sm font-medium">
              {Object.entries(SITE.social).map(([platform, href]) => (
                <a
                  key={platform}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-sand px-3.5 py-1.5 hover:border-teal hover:text-teal"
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
              {t('yourName')}
              <input
                required
                className={inputCls}
                value={name}
                placeholder={t('namePlaceholder')}
                onChange={e => setName(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              {t('contactEmail')}
              <input
                type="email"
                className={inputCls}
                value={email}
                placeholder={t('emailPlaceholder')}
                onChange={e => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              {t('messageLabel')}
              <textarea
                required
                rows={4}
                className={inputCls}
                value={message}
                placeholder={t('messagePlaceholder')}
                onChange={e => setMessage(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={wa(composed)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark"
            >
              {t('send')}
            </a>
            <a
              href={`mailto:${SITE.email}?subject=${encodeURIComponent('DAD Explore Inquiry')}&body=${encodeURIComponent(composed)}`}
              className="rounded-full border border-teal bg-white px-5 py-2.5 text-sm font-semibold text-teal hover:bg-teal hover:text-white"
            >
              {t('email')}
            </a>
            {SITE.webhook && (
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-amber px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-95 disabled:opacity-60"
              >
                {submitting ? t('sending') : t('sendMessage')}
              </button>
            )}
          </div>
          {status && (
            <p role="status" className="mt-3 text-sm text-ink/85">
              {status}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}
