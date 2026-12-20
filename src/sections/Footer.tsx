import { FormEvent, useState } from 'react'
import { SITE } from '../config'
import { sendLead, wa } from '../lib/share'
import { useI18n } from '../lib/i18n'
export default function Footer() {
  const { t } = useI18n()
  const [email, setEmail] = useState(''); const [done, setDone] = useState(false)
  const sub = async (e: FormEvent) => {
    e.preventDefault()
    if (!(await sendLead({ type: 'newsletter', email }))) location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('Newsletter signup')}&body=${encodeURIComponent(email)}`
    setDone(true)
  }
  const a = 'hover:text-amber'
  return (
    <footer id="contact" className="bg-ink pb-24 pt-12 text-ivory/90">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-3">
        <div><p className="font-serif text-xl font-bold text-ivory">DAD Explore</p>
          <p className="mt-2 text-sm">Private tours and cars in Da Nang, Hoi An, Hue and Central Vietnam. Travel as a Local.</p></div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-2 text-sm">
          <a className={a} href="#about">{t('about')}</a><a className={a} href="#tours">{t('tours')}</a>
          <a className={a} href="/privacy" onClick={e => e.preventDefault()}>Privacy Policy</a><a className={a} href="/terms" onClick={e => e.preventDefault()}>Terms &amp; Conditions</a>
          <a className={a} href="#contact">{t('contact')}</a>
          {Object.entries(SITE.social).map(([n, u]) => <a key={n} className={a} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}
          <a className={a} href={wa('Hi DAD Explore!')} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </nav>
        <form onSubmit={sub}>
          <label htmlFor="nl" className="text-sm">Travel notes from Central Vietnam</label>
          <div className="mt-2 flex gap-2">
            <input id="nl" type="email" required placeholder={t('yourEmail')} value={email} onChange={e => setEmail(e.target.value)} className="min-w-0 flex-1 rounded-lg px-3 py-2 text-ink" />
            <button className="rounded-lg bg-amber px-4 py-2 font-semibold text-ink">{t('subscribe')}</button>
          </div>
          {done && <p role="status" className="mt-2 text-sm">Thanks, you are on the list.</p>}
        </form>
      </div>
      <p className="mx-auto mt-10 max-w-6xl px-4 text-xs text-ivory/60">© {new Date().getFullYear()} {SITE.name}</p>
    </footer>
  )
}
