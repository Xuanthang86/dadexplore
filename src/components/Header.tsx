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
  logoUrl?: string
}

export default function Header({ route, onNavigate, onPick, whatsappNumber, logoUrl }: HeaderProps) {
  const { t, lang, setLang, currency } = useI18n()
  const [open, setOpen] = useState(false)
  const link =
    'px-3.5 py-2 rounded-lg text-[15px] font-semibold text-teal-dark tracking-[-0.01em] transition-all hover:bg-teal/10 hover:text-teal whitespace-nowrap'
  const dropdownItem =
    'block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-ink transition hover:bg-sand hover:text-teal-dark'
  const mobileLink = 'rounded-lg px-2.5 py-2.5 text-sm font-semibold text-teal-dark transition-colors hover:bg-sand/60 hover:text-teal'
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

  const exploreActive = isActive('/blog', true)
  const supportActive =
    isActive('/about') || isActive('/faq') || isActive('/track-booking') || isActive('/contact')

  return (
    <header className="sticky top-0 z-30 border-b border-sand bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={e => {
            e.preventDefault()
            onNavigate('/', '#top')
          }}
          className="ml-1 flex shrink-0 items-center gap-2 transition-opacity hover:opacity-90 sm:ml-3 lg:ml-5"
          aria-label="DAD Explore"
        >
          <img
            src={logoUrl || '/images/dad-logo.png'}
            alt="DAD Explore"
            width={480}
            height={406}
            referrerPolicy="no-referrer"
            className="h-12 w-auto object-contain sm:h-14"
          />
          <span className="sr-only">DAD Explore</span>
        </a>

        {/* Prominent desktop navigation */}
        <nav className="hidden items-center gap-1.5 lg:flex" aria-label={lang === 'vi' ? 'Menu chính' : 'Main'}>
          <div className="group relative">
            <a
              className={`${link} inline-flex items-center gap-1.5 ${isActive('/tours', true) ? 'bg-teal/12 text-teal' : ''}`}
              href="/tours"
              onClick={e => {
                e.preventDefault()
                goPage('/tours')
              }}
            >
              {t('tours')}
              <svg className="h-4 w-4 shrink-0 opacity-90 transition-transform duration-150 group-focus-within:rotate-180 group-hover:rotate-180" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 9l6 6 6-6H6z" />
              </svg>
            </a>
            <div className="invisible absolute left-0 top-full w-56 rounded-xl border border-sand bg-white p-2 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <button
                type="button"
                onClick={() => {
                  onPick('All')
                  setOpen(false)
                }}
                className={`${dropdownItem} font-semibold text-teal-dark`}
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
                  className={dropdownItem}
                >
                  {lang === 'vi' ? categoryLabelsVi[c] : c}
                </button>
              ))}
            </div>
          </div>

          <a
            className={`${link} ${isActive('/cars') ? 'bg-teal/12 text-teal' : ''}`}
            href="/cars"
            onClick={e => { e.preventDefault(); goPage('/cars') }}
          >
            {t('privateCars')}
          </a>

          <div className="group relative">
            <button
              type="button"
              className={`${link} inline-flex items-center gap-1.5 ${exploreActive ? 'bg-teal/12 text-teal' : ''}`}
              aria-haspopup="menu"
            >
              {lang === 'vi' ? 'Khám phá' : 'Explore'}
              <svg className="h-4 w-4 shrink-0 opacity-90 transition-transform duration-150 group-focus-within:rotate-180 group-hover:rotate-180" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 9l6 6 6-6H6z" />
              </svg>
            </button>
            <div className="invisible absolute left-0 top-full w-52 rounded-xl border border-sand bg-white p-2 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <a href="/#regions" onClick={e => { e.preventDefault(); goSection('#regions') }} className={dropdownItem}>
                {t('destinations')}
              </a>
              <a href="/#gallery" onClick={e => { e.preventDefault(); goSection('#gallery') }} className={dropdownItem}>
                {t('gallery')}
              </a>
              <a href="/#reviews" onClick={e => { e.preventDefault(); goSection('#reviews') }} className={dropdownItem}>
                {t('reviews')}
              </a>
              <a
                href="/blog"
                onClick={e => { e.preventDefault(); goPage('/blog') }}
                className={`${dropdownItem} ${isActive('/blog', true) ? 'bg-sand/60 font-semibold text-teal-dark' : ''}`}
              >
                {t('guide')}
              </a>
            </div>
          </div>

          <div className="group relative">
            <button
              type="button"
              className={`${link} inline-flex items-center gap-1.5 ${supportActive ? 'bg-teal/12 text-teal' : ''}`}
              aria-haspopup="menu"
            >
              {lang === 'vi' ? 'Thông tin' : 'Info'}
              <svg className="h-4 w-4 shrink-0 opacity-90 transition-transform duration-150 group-focus-within:rotate-180 group-hover:rotate-180" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 9l6 6 6-6H6z" />
              </svg>
            </button>
            <div className="invisible absolute left-0 top-full w-52 rounded-xl border border-sand bg-white p-2 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <a
                href="/about"
                onClick={e => { e.preventDefault(); goPage('/about') }}
                className={`${dropdownItem} ${isActive('/about') ? 'bg-sand/60 font-semibold text-teal-dark' : ''}`}
              >
                {t('about')}
              </a>
              <a
                href="/faq"
                onClick={e => { e.preventDefault(); goPage('/faq') }}
                className={`${dropdownItem} ${isActive('/faq') ? 'bg-sand/60 font-semibold text-teal-dark' : ''}`}
              >
                {t('faq')}
              </a>
              <a
                href="/track-booking"
                onClick={e => { e.preventDefault(); goPage('/track-booking') }}
                className={`${dropdownItem} ${isActive('/track-booking') ? 'bg-sand/60 font-semibold text-teal-dark' : ''}`}
              >
                {t('trackBooking')}
              </a>
              <a
                href="/contact"
                onClick={e => { e.preventDefault(); goPage('/contact') }}
                className={`${dropdownItem} ${isActive('/contact') ? 'bg-sand/60 font-semibold text-teal-dark' : ''}`}
              >
                {t('contact')}
              </a>
            </div>
          </div>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {/* Language selector without duplicated currency code */}
          <label className="sr-only" htmlFor="lang-select">
            {lang === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
          </label>
          <select
            id="lang-select"
            value={lang}
            onChange={e => setLang(e.target.value as keyof typeof LANGUAGE_CONFIG)}
            className="rounded-lg border border-sand bg-white px-2.5 py-1.5 text-xs font-bold text-ink hover:border-teal focus:border-teal focus:outline-none"
            aria-label={lang === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
          >
            {SUPPORTED_LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          <span
            className="inline-flex items-center rounded-lg border border-teal/20 bg-sand/70 px-2 py-1.5 text-xs font-bold text-teal-dark"
            title={lang === 'vi' ? 'Loại tiền tệ tự động thay đổi theo ngôn ngữ' : 'Currency auto-synced with language'}
          >
            {currency}
          </span>

          <a
            href={lang === 'vi' ? '/dang-nhap' : '/login'}
            onClick={e => {
              e.preventDefault()
              goPage(lang === 'vi' ? '/dang-nhap' : '/login')
            }}
            className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-teal/30 bg-white px-3 py-1.5 text-xs font-semibold text-teal-dark transition hover:border-teal hover:bg-teal hover:text-white md:inline-flex"
            title={lang === 'vi' ? 'Đăng nhập quản trị CMS' : 'Admin CMS Login'}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span>{lang === 'vi' ? 'Quản trị' : 'Admin'}</span>
          </a>

          <a
            href="/#booking"
            onClick={e => {
              e.preventDefault()
              goSection('#booking')
            }}
            className="hidden whitespace-nowrap rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink transition hover:brightness-95 sm:inline-block"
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
          <div className="space-y-3">
            <div>
              <p className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-teal-dark">
                {lang === 'vi' ? 'Dịch vụ' : 'Services'}
              </p>
              <div className="mt-1 grid grid-cols-2 gap-x-2">
                <a className={`${mobileLink} ${isActive('/tours', true) ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/tours" onClick={e => { e.preventDefault(); goPage('/tours') }}>{t('tours')}</a>
                <a className={`${mobileLink} ${isActive('/cars') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/cars" onClick={e => { e.preventDefault(); goPage('/cars') }}>{t('privateCars')}</a>
              </div>
            </div>

            <div className="border-t border-sand/80 pt-2">
              <p className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-teal-dark">
                {lang === 'vi' ? 'Khám phá' : 'Explore'}
              </p>
              <div className="mt-1 grid grid-cols-2 gap-x-2">
                <a className={mobileLink} href="/#regions" onClick={e => { e.preventDefault(); goSection('#regions') }}>{t('destinations')}</a>
                <a className={mobileLink} href="/#gallery" onClick={e => { e.preventDefault(); goSection('#gallery') }}>{t('gallery')}</a>
                <a className={mobileLink} href="/#reviews" onClick={e => { e.preventDefault(); goSection('#reviews') }}>{t('reviews')}</a>
                <a className={`${mobileLink} ${isActive('/blog', true) ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/blog" onClick={e => { e.preventDefault(); goPage('/blog') }}>{t('guide')}</a>
              </div>
            </div>

            <div className="border-t border-sand/80 pt-2">
              <p className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-teal-dark">
                {lang === 'vi' ? 'Thông tin & Hỗ trợ' : 'Info & Support'}
              </p>
              <div className="mt-1 grid grid-cols-2 gap-x-2">
                <a className={`${mobileLink} ${isActive('/about') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/about" onClick={e => { e.preventDefault(); goPage('/about') }}>{t('about')}</a>
                <a className={`${mobileLink} ${isActive('/faq') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/faq" onClick={e => { e.preventDefault(); goPage('/faq') }}>{t('faq')}</a>
                <a className={`${mobileLink} ${isActive('/track-booking') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/track-booking" onClick={e => { e.preventDefault(); goPage('/track-booking') }}>{t('trackBooking')}</a>
                <a className={`${mobileLink} ${isActive('/contact') ? 'bg-sand/60 font-semibold text-teal' : ''}`} href="/contact" onClick={e => { e.preventDefault(); goPage('/contact') }}>{t('contact')}</a>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-sand pt-3">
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
            <a
              className="w-full rounded-full border border-sand bg-white px-4 py-2 text-center text-xs font-semibold text-teal-dark hover:border-teal"
              href={lang === 'vi' ? '/dang-nhap' : '/login'}
              onClick={e => { e.preventDefault(); goPage(lang === 'vi' ? '/dang-nhap' : '/login') }}
            >
              {lang === 'vi' ? 'Đăng nhập Quản trị' : 'Admin Login'}
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
