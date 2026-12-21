import { useState } from 'react'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { LANGUAGE_CONFIG, SUPPORTED_LANGUAGES, useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export type AppRoute = string

interface HeaderProps {
  route: AppRoute
  onNavigate: (path: string, hash?: string) => void
  onPick: (c: 'All' | Category) => void
  whatsappNumber?: string
}

export default function Header({ route, onNavigate, onPick, whatsappNumber }: HeaderProps) {
  const { t, lang, setLang, currency } = useI18n()
  const [open, setOpen] = useState(false)
  const link = 'px-2 py-2 text-xs xl:text-sm font-medium transition-colors hover:text-teal whitespace-nowrap'
  const mobileLink = 'rounded-lg px-2 py-2.5 text-sm font-medium transition-colors hover:bg-sand/60 hover:text-teal'
  const waMsg = lang === 'vi' ? 'Xin chào DAD Explore, tôi cần tư vấn tour và xe riêng.' : 'Hi DAD Explore!'
  const waHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waMsg)}`
    : wa(waMsg)

  const goSection = (hash: string) => {
    setOpen(false)
    onNavigate('/', hash)
  }

  const goPage = (target: string) => {
    setOpen(false)
    onNavigate(target)
  }

  const isActive = (target: string, matchPrefix = false) =>
    matchPrefix ? route === target || route.startsWith(`${target}/`) : route === target

  return (
    <header className="sticky top-0 z-30 border-b border-sand bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4">
        <a
          href="/"
          onClick={e => {
            e.preventDefault()
            onNavigate('/', '#top')
          }}
          className="flex shrink-0 items-center gap-2 font-serif text-lg font-bold text-teal-dark sm:text-xl"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal font-sans text-xs font-bold text-ivory">
            DAD
          </span>
          <span>DAD Explore</span>
        </a>

        <nav className="hidden items-center gap-0.5 lg:flex xl:gap-1" aria-label={lang === 'vi' ? 'Menu chính' : 'Main'}>
          <div className="group relative">
            <a
              className={`${link} ${isActive('/tours', true) ? 'font-semibold text-teal' : ''}`}
              href="/tours"
              onClick={e => {
                e.preventDefault()
                goPage('/tours')
              }}
            >
              {t('tours')} ▾
            </a>
            <div className="invisible absolute left-0 top-full w-56 rounded-xl border border-sand bg-white p-2 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <button
                type="button"
                onClick={() => {
                  onPick('All')
                  setOpen(false)
                }}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-teal-dark hover:bg-sand"
              >
                {lang === 'vi' ? 'Tất cả tour' : 'All Tours'}
              </button>
              {categories.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onPick(c)
                    setOpen(false)
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-sand"
                >
                  {lang === 'vi' ? categoryLabelsVi[c] : c}
                </button>
              ))}
            </div>
          </div>

          <a
            className={`${link} ${isActive('/cars') ? 'font-semibold text-teal' : ''}`}
            href="/cars"
            onClick={e => { e.preventDefault(); goPage('/cars') }}
          >
            {t('privateCars')}
          </a>
          <a className={link} href="/#regions" onClick={e => { e.preventDefault(); goSection('#regions') }}>
            {t('destinations')}
          </a>
          <a
            className={`${link} ${isActive('/about') ? 'font-semibold text-teal' : ''}`}
            href="/about"
            onClick={e => { e.preventDefault(); goPage('/about') }}
          >
            {t('about')}
          </a>
          <a className={link} href="/#gallery" onClick={e => { e.preventDefault(); goSection('#gallery') }}>
            {t('gallery')}
          </a>
          <a
            className={`${link} ${isActive('/faq') ? 'font-semibold text-teal' : ''}`}
            href="/faq"
            onClick={e => { e.preventDefault(); goPage('/faq') }}
          >
            {t('faq')}
          </a>
          <a
            className={`${link} ${isActive('/blog', true) ? 'font-semibold text-teal' : ''}`}
            href="/blog"
            onClick={e => { e.preventDefault(); goPage('/blog') }}
          >
            {t('guide')}
          </a>
          <a
            className={`${link} ${isActive('/track-booking') ? 'font-semibold text-teal' : ''}`}
            href="/track-booking"
            onClick={e => { e.preventDefault(); goPage('/track-booking') }}
          >
            {t('track')}
          </a>
          <a
            className={`${link} ${isActive('/contact') ? 'font-semibold text-teal' : ''}`}
            href="/contact"
            onClick={e => { e.preventDefault(); goPage('/contact') }}
          >
            {t('contact')}
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Linked Language + Currency selector (extensible for future languages) */}
          <label className="sr-only" htmlFor="lang-select">
            {lang === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
          </label>
          <select
            id="lang-select"
            value={lang}
            onChange={e => setLang(e.target.value as keyof typeof LANGUAGE_CONFIG)}
            className="rounded-lg border border-sand bg-white px-2 py-1 text-xs font-bold text-ink hover:border-teal focus:border-teal focus:outline-none"
            aria-label={lang === 'vi' ? 'Chọn ngôn ngữ và tiền tệ' : 'Select language and currency'}
          >
            {SUPPORTED_LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>
                {l.shortLabel} · {l.defaultCurrency}
              </option>
            ))}
          </select>

          <span
            className="hidden rounded border border-sand/80 bg-sand/50 px-1.5 py-1 text-[11px] font-semibold text-ink/75 sm:inline-block"
            title={lang === 'vi' ? 'Tiền tệ tự động theo ngôn ngữ' : 'Currency auto-synced with language'}
          >
            {currency}
          </span>

          <a
            href="/#booking"
            onClick={e => {
              e.preventDefault()
              goSection('#booking')
            }}
            className="hidden whitespace-nowrap rounded-full bg-amber px-3.5 py-2 text-xs font-bold text-ink transition hover:brightness-95 sm:inline-block xl:px-4"
          >
            {t('bookNow')}
          </a>

          <button
            type="button"
            className="rounded-lg border border-sand px-2.5 py-1 text-lg leading-none lg:hidden"
            onClick={() => setOpen(v => !v)}
            aria-expanded={open}
            aria-label={lang === 'vi' ? 'Mở trình đơn' : 'Toggle menu'}
          >
            {open ? '×' : '☰'}
          </button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col border-t border-sand bg-ivory px-4 py-3 shadow-inner lg:hidden">
          <div className="grid grid-cols-2 gap-x-2">
            <a className={`${mobileLink} ${isActive('/tours', true) ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/tours" onClick={e => { e.preventDefault(); goPage('/tours') }}>{t('tours')}</a>
            <a className={`${mobileLink} ${isActive('/cars') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/cars" onClick={e => { e.preventDefault(); goPage('/cars') }}>{t('privateCars')}</a>
            <a className={mobileLink} href="/#regions" onClick={e => { e.preventDefault(); goSection('#regions') }}>{t('destinations')}</a>
            <a className={`${mobileLink} ${isActive('/about') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/about" onClick={e => { e.preventDefault(); goPage('/about') }}>{t('about')}</a>
            <a className={mobileLink} href="/#reviews" onClick={e => { e.preventDefault(); goSection('#reviews') }}>{t('reviews')}</a>
            <a className={mobileLink} href="/#gallery" onClick={e => { e.preventDefault(); goSection('#gallery') }}>{t('gallery')}</a>
            <a className={`${mobileLink} ${isActive('/faq') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/faq" onClick={e => { e.preventDefault(); goPage('/faq') }}>{t('faq')}</a>
            <a className={`${mobileLink} ${isActive('/blog', true) ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/blog" onClick={e => { e.preventDefault(); goPage('/blog') }}>{t('guide')}</a>
            <a className={`${mobileLink} ${isActive('/track-booking') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/track-booking" onClick={e => { e.preventDefault(); goPage('/track-booking') }}>{t('trackBooking')}</a>
            <a className={`${mobileLink} ${isActive('/contact') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/contact" onClick={e => { e.preventDefault(); goPage('/contact') }}>{t('contact')}</a>
          </div>
          <div className="mt-3 flex gap-2 border-t border-sand pt-3">
            <a
              className="flex-1 rounded-full bg-amber px-4 py-2 text-center text-xs font-bold text-ink"
              href="/#booking"
              onClick={e => { e.preventDefault(); goSection('#booking') }}
            >
              {t('bookNow')}
            </a>
            <a
              className="flex-1 rounded-full border border-teal px-4 py-2 text-center text-xs font-bold text-teal"
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
