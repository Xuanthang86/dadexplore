import { useState } from 'react'
import { categories, Category, categoryLabelsVi } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export type AppRoute = '/' | '/privacy' | '/terms' | '/contact'

interface HeaderProps {
  route: AppRoute
  onNavigate: (path: AppRoute, hash?: string) => void
  onPick: (c: 'All' | Category) => void
}

export default function Header({ route, onNavigate, onPick }: HeaderProps) {
  const { t, lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const link = 'px-3 py-2 text-sm font-medium transition-colors hover:text-teal'
  const goSection = (hash: string) => {
    setOpen(false)
    onNavigate('/', hash)
  }

  return (
    <header className="sticky top-0 z-30 border-b border-sand bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <a
          href="/"
          onClick={e => {
            e.preventDefault()
            onNavigate('/', '#top')
          }}
          className="font-serif text-xl font-bold text-teal-dark"
        >
          DAD Explore
        </a>

        <nav className="hidden items-center md:flex" aria-label="Main">
          <a
            className={link}
            href="/#about"
            onClick={e => {
              e.preventDefault()
              goSection('#about')
            }}
          >
            {t('about')}
          </a>

          <div className="group relative">
            <a
              className={link}
              href="/#tours"
              onClick={e => {
                e.preventDefault()
                goSection('#tours')
              }}
            >
              {t('tours')} ▾
            </a>
            <div className="invisible absolute left-0 top-full w-56 rounded-lg border border-sand bg-white p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              {categories.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    onPick(c)
                    setOpen(false)
                  }}
                  className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-sand"
                >
                  {lang === 'vi' ? categoryLabelsVi[c] : c}
                </button>
              ))}
            </div>
          </div>

          <a
            className={link}
            href="/#reviews"
            onClick={e => {
              e.preventDefault()
              goSection('#reviews')
            }}
          >
            {t('reviews')}
          </a>

          <a
            className={`${link} ${route === '/contact' ? 'text-teal font-semibold' : ''}`}
            href="/contact"
            onClick={e => {
              e.preventDefault()
              setOpen(false)
              onNavigate('/contact')
            }}
          >
            {t('contact')}
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLang(lang === 'en' ? 'vi' : 'en')}
            className="rounded border border-sand bg-white px-2.5 py-1 text-xs font-semibold hover:border-teal"
            aria-label="Switch language"
          >
            {lang === 'en' ? 'VI' : 'EN'}
          </button>
          <a
            href="/#builder"
            onClick={e => {
              e.preventDefault()
              goSection('#builder')
            }}
            className="hidden rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink hover:brightness-95 sm:block"
          >
            {t('customize')}
          </a>
          <button
            type="button"
            className="rounded border border-sand px-2.5 py-1 text-lg leading-none md:hidden"
            onClick={() => setOpen(v => !v)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? '×' : '☰'}
          </button>
        </div>
      </div>

      {open && (
        <div className="flex flex-col border-t border-sand bg-ivory px-4 py-3 md:hidden">
          <a
            className={link}
            href="/#about"
            onClick={e => {
              e.preventDefault()
              goSection('#about')
            }}
          >
            {t('about')}
          </a>
          <a
            className={link}
            href="/#tours"
            onClick={e => {
              e.preventDefault()
              goSection('#tours')
            }}
          >
            {t('tours')}
          </a>
          <a
            className={link}
            href="/#reviews"
            onClick={e => {
              e.preventDefault()
              goSection('#reviews')
            }}
          >
            {t('reviews')}
          </a>
          <a
            className={link}
            href="/contact"
            onClick={e => {
              e.preventDefault()
              setOpen(false)
              onNavigate('/contact')
            }}
          >
            {t('contact')}
          </a>
          <a
            className={link}
            href="/#builder"
            onClick={e => {
              e.preventDefault()
              goSection('#builder')
            }}
          >
            {t('customize')}
          </a>
          <a
            className={link}
            href={wa('Hi DAD Explore!')}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
        </div>
      )}
    </header>
  )
}
