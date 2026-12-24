import { useEffect, useRef, useState } from 'react'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { LANGUAGE_CONFIG, SUPPORTED_LANGUAGES, useI18n } from '../lib/i18n'
import { wa } from '../lib/share'
import { DEFAULT_LOGO_URL } from '../config'
import { DropdownIcon } from './DropdownIcon'

export type AppRoute = string

interface HeaderProps {
  route: AppRoute
  onNavigate: (path: string, hash?: string) => void
  onPick: (c: 'All' | Category) => void
  whatsappNumber?: string
  logoUrl?: string
}

export default function Header({ route, onNavigate, onPick, whatsappNumber, logoUrl }: HeaderProps) {
  const { t, lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<'tours' | 'explore' | 'info' | null>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const onDocDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null)
    }
    document.addEventListener('mousedown', onDocDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const closeMenus = () => {
    setOpen(false)
    setOpenMenu(null)
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
  }

  const link =
    'px-3.5 py-2 rounded-lg text-base font-semibold text-teal-dark tracking-[-0.01em] transition-colors hover:bg-teal-dark/10 hover:text-teal whitespace-nowrap lg:text-[17px]'
  const dropdownItem =
    'block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-ink transition hover:bg-sand hover:text-teal-dark'
  const mobileLink =
    'flex items-center justify-between rounded-xl border border-sand/90 bg-white px-3 py-2.5 text-sm font-semibold text-teal-dark shadow-sm transition-colors hover:border-teal/40 hover:bg-teal/5 hover:text-teal active:bg-teal/10'
  const waMsg = lang === 'vi' ? 'Xin chào DAD Explore, tôi cần tư vấn tour và xe riêng.' : 'Hi DAD Explore!'
  const waHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(waMsg)}`
    : wa(waMsg)

  const goSection = (hash: string) => {
    closeMenus()
    onNavigate('/', hash)
  }

  const goPage = (target: string) => {
    closeMenus()
    onNavigate(target)
  }

  const isActive = (target: string, matchPrefix = false) =>
    matchPrefix ? route === target || route.startsWith(`${target}/`) : route === target

  const exploreActive =
    isActive('/blog', true) ||
    isActive('/gallery', true) ||
    isActive('/thu-vien-anh', true) ||
    isActive('/reviews', true) ||
    isActive('/danh-gia', true)
  const supportActive =
    isActive('/about') || isActive('/faq') || isActive('/track-booking') || isActive('/contact')

  return (
    <header className="sticky top-0 z-30 w-full border-b-2 border-teal-dark/25 bg-[#E2EFED] text-ink shadow-[0_2px_10px_rgba(11,90,84,0.08)]">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        <a
          href="/"
          onClick={e => {
            e.preventDefault()
            onNavigate('/')
          }}
          className="flex shrink-0 translate-x-[30%] items-center gap-2 transition-opacity hover:opacity-90 sm:ml-6 sm:translate-x-0 lg:ml-20 xl:ml-36 2xl:ml-40"
          aria-label="DAD Explore"
        >
          <img
            src={DEFAULT_LOGO_URL}
            alt="DAD Explore"
            width={480}
            height={406}
            className="h-12 w-auto object-contain sm:h-14"
          />
          <span className="sr-only">DAD Explore</span>
        </a>

        {/* Prominent desktop navigation */}
        <nav ref={navRef} className="hidden items-center gap-2 lg:flex" aria-label={lang === 'vi' ? 'Menu chính' : 'Main'}>
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('tours')}
            onMouseLeave={() => setOpenMenu(prev => (prev === 'tours' ? null : prev))}
          >
            <a
              className={`${link} inline-flex items-center gap-1.5 ${isActive('/tours', true) ? 'bg-teal-dark/12 text-teal' : ''}`}
              href="/tours"
              aria-expanded={openMenu === 'tours'}
              onClick={e => {
                e.preventDefault()
                goPage('/tours')
              }}
            >
              {t('tours')}
              <DropdownIcon className={`h-4 w-4 opacity-90 transition-transform duration-150 ${openMenu === 'tours' ? 'rotate-180' : ''}`} />
            </a>
            {openMenu === 'tours' && (
              <div className="absolute left-0 top-full w-56 rounded-xl border border-sand bg-white p-2 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    closeMenus()
                    onPick('All')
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
                      closeMenus()
                      onPick(c)
                    }}
                    className={dropdownItem}
                  >
                    {lang === 'vi' ? categoryLabelsVi[c] : c}
                  </button>
                ))}
              </div>
            )}
          </div>

          <a
            className={`${link} ${isActive('/cars') ? 'bg-teal-dark/12 text-teal' : ''}`}
            href="/cars"
            onClick={e => { e.preventDefault(); goPage('/cars') }}
          >
            {t('privateCars')}
          </a>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('explore')}
            onMouseLeave={() => setOpenMenu(prev => (prev === 'explore' ? null : prev))}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(prev => (prev === 'explore' ? null : 'explore'))}
              className={`${link} inline-flex items-center gap-1.5 ${exploreActive || openMenu === 'explore' ? 'bg-teal-dark/12 text-teal' : ''}`}
              aria-haspopup="menu"
              aria-expanded={openMenu === 'explore'}
            >
              {lang === 'vi' ? 'Khám phá' : 'Explore'}
              <DropdownIcon className={`h-4 w-4 opacity-90 transition-transform duration-150 ${openMenu === 'explore' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'explore' && (
              <div className="absolute left-0 top-full w-52 rounded-xl border border-sand bg-white p-2 shadow-lg">
                <button type="button" onClick={() => goSection('#regions')} className={dropdownItem}>
                  {t('destinations')}
                </button>
                <button type="button" onClick={() => goSection('#gallery')} className={dropdownItem}>
                  {t('galleryNav')}
                </button>
                <button type="button" onClick={() => goSection('#reviews')} className={dropdownItem}>
                  {t('reviews')}
                </button>
                <a
                  href="/blog"
                  onClick={e => { e.preventDefault(); goPage('/blog') }}
                  className={`${dropdownItem} ${isActive('/blog', true) ? 'bg-sand/60 font-semibold text-teal-dark' : ''}`}
                >
                  {t('guide')}
                </a>
              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('info')}
            onMouseLeave={() => setOpenMenu(prev => (prev === 'info' ? null : prev))}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(prev => (prev === 'info' ? null : 'info'))}
              className={`${link} inline-flex items-center gap-1.5 ${supportActive || openMenu === 'info' ? 'bg-teal-dark/12 text-teal' : ''}`}
              aria-haspopup="menu"
              aria-expanded={openMenu === 'info'}
            >
              {lang === 'vi' ? 'Thông tin' : 'Info'}
              <DropdownIcon className={`h-4 w-4 opacity-90 transition-transform duration-150 ${openMenu === 'info' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'info' && (
              <div className="absolute left-0 top-full w-52 rounded-xl border border-sand bg-white p-2 shadow-lg">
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
            )}
          </div>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {/* Language selector without duplicated currency code */}
          <label className="sr-only" htmlFor="lang-select">
            {lang === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
          </label>
          <div className="relative">
            <select
              id="lang-select"
              value={lang}
              onChange={e => setLang(e.target.value as keyof typeof LANGUAGE_CONFIG)}
              className="appearance-none rounded-lg border border-teal-dark/25 bg-white py-2 pl-3 pr-8 text-sm font-bold text-ink shadow-sm hover:border-teal focus:border-teal focus:outline-none"
              aria-label={lang === 'vi' ? 'Chọn ngôn ngữ' : 'Select language'}
            >
              {SUPPORTED_LANGUAGES.map(l => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-teal-dark" />
          </div>

          <a
            href={lang === 'vi' ? '/dang-nhap' : '/login'}
            onClick={e => {
              e.preventDefault()
              goPage(lang === 'vi' ? '/dang-nhap' : '/login')
            }}
            className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-teal-dark/30 bg-white/85 px-3.5 py-2 text-sm font-semibold text-teal-dark transition hover:border-teal-dark hover:bg-teal-dark hover:text-ivory md:inline-flex"
            title={lang === 'vi' ? 'Đăng nhập quản trị CMS' : 'Admin CMS Login'}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span>{lang === 'vi' ? 'Quản trị' : 'Admin'}</span>
          </a>

          <button
            type="button"
            onClick={() => goSection('#booking')}
            className="hidden whitespace-nowrap rounded-full bg-teal-dark px-5 py-2 text-sm font-bold text-ivory shadow-sm transition hover:bg-teal sm:inline-block"
          >
            {t('bookNow')}
          </button>

          <button
            type="button"
            className="rounded-lg border border-teal-dark/30 bg-white/75 px-2.5 py-1 text-lg leading-none text-teal-dark transition hover:bg-white lg:hidden"
            onClick={() => setOpen(v => !v)}
            aria-expanded={open}
            aria-label={lang === 'vi' ? 'Mở trình đơn' : 'Toggle menu'}
          >
            {open ? '×' : '☰'}
          </button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col border-t border-sand bg-ivory px-4 py-4 text-ink shadow-inner lg:hidden">
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-dark/80">
                {lang === 'vi' ? 'Dịch vụ' : 'Services'}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a className={`${mobileLink} ${isActive('/tours', true) ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/tours" onClick={e => { e.preventDefault(); goPage('/tours') }}>
                  <span>{t('tours')}</span>
                </a>
                <a className={`${mobileLink} ${isActive('/cars') ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/cars" onClick={e => { e.preventDefault(); goPage('/cars') }}>
                  <span>{t('privateCars')}</span>
                </a>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-dark/80">
                {lang === 'vi' ? 'Khám phá' : 'Explore'}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button type="button" className={`${mobileLink} text-left`} onClick={() => goSection('#regions')}>
                  <span>{t('destinations')}</span>
                </button>
                <button type="button" className={`${mobileLink} text-left`} onClick={() => goSection('#gallery')}>
                  <span>{t('galleryNav')}</span>
                </button>
                <button type="button" className={`${mobileLink} text-left`} onClick={() => goSection('#reviews')}>
                  <span>{t('reviews')}</span>
                </button>
                <a className={`${mobileLink} ${isActive('/blog', true) ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/blog" onClick={e => { e.preventDefault(); goPage('/blog') }}>
                  <span>{t('guide')}</span>
                </a>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-dark/80">
                {lang === 'vi' ? 'Thông tin & Hỗ trợ' : 'Info & Support'}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a className={`${mobileLink} ${isActive('/about') ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/about" onClick={e => { e.preventDefault(); goPage('/about') }}>
                  <span>{t('about')}</span>
                </a>
                <a className={`${mobileLink} ${isActive('/faq') ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/faq" onClick={e => { e.preventDefault(); goPage('/faq') }}>
                  <span>{t('faq')}</span>
                </a>
                <a className={`${mobileLink} ${isActive('/track-booking') ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/track-booking" onClick={e => { e.preventDefault(); goPage('/track-booking') }}>
                  <span>{t('trackBooking')}</span>
                </a>
                <a className={`${mobileLink} ${isActive('/contact') ? 'border-teal bg-teal/10 text-teal' : ''}`} href="/contact" onClick={e => { e.preventDefault(); goPage('/contact') }}>
                  <span>{t('contact')}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-t border-sand pt-3">
            <button
              type="button"
              className="flex-1 rounded-full bg-amber px-4 py-2 text-center text-xs font-bold text-ink"
              onClick={() => goSection('#booking')}
            >
              {t('bookNow')}
            </button>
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
