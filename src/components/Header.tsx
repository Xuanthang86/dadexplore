import { useState } from 'react'
import { categories, Category } from '../data/tours'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

export default function Header({ onPick }: { onPick: (c: 'All' | Category) => void }) {
  const { t, lang, setLang } = useI18n()
  const [open, setOpen] = useState(false)
  const link = 'px-3 py-2 text-sm font-medium hover:text-teal'
  return (
    <header className="sticky top-0 z-30 border-b border-sand bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <a href="#top" className="font-serif text-xl font-bold text-teal-dark">DAD Explore</a>
        <nav className="hidden items-center md:flex" aria-label="Main">
          <a className={link} href="#about">{t('about')}</a>
          <div className="group relative">
            <a className={link} href="#tours">{t('tours')} ▾</a>
            <div className="invisible absolute left-0 top-full w-52 rounded-lg border border-sand bg-white p-2 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              {categories.map(c => <button key={c} onClick={() => onPick(c)} className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-sand">{c}</button>)}
            </div>
          </div>
          <a className={link} href="#reviews">{t('reviews')}</a>
          <a className={link} href="#contact">{t('contact')}</a>
        </nav>
        <div className="flex items-center gap-2">
          <button onClick={() => setLang(lang === 'en' ? 'vi' : 'en')} className="rounded border border-sand px-2 py-1 text-xs font-semibold" aria-label="Switch language">{lang === 'en' ? 'VI' : 'EN'}</button>
          <a href="#builder" className="hidden rounded-full bg-amber px-4 py-2 text-sm font-semibold text-ink hover:brightness-95 sm:block">{t('customize')}</a>
          <button className="md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">☰</button>
        </div>
      </div>
      {open && <div className="flex flex-col border-t border-sand bg-ivory px-4 py-2 md:hidden" onClick={() => setOpen(false)}>
        <a className={link} href="#about">{t('about')}</a><a className={link} href="#tours">{t('tours')}</a>
        <a className={link} href="#reviews">{t('reviews')}</a><a className={link} href="#contact">{t('contact')}</a>
        <a className={link} href="#builder">{t('customize')}</a>
        <a className={link} href={wa('Hi DAD Explore!')} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      </div>}
    </header>
  )
}
