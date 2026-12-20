import { useI18n } from '../lib/i18n'
export default function About() {
  const { t } = useI18n()
  return (
    <section id="about" className="bg-sand py-16">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold md:text-4xl">{t('about')}</h2>
          <p className="mt-4 leading-relaxed">DAD Explore is a family-run team in Da Nang, founded by Hoang Ngo. Every trip uses a private car and a local who knows the quiet corners as well as the famous stops, so you see the real Central Vietnam, not a script.</p>
          <ul className="mt-6 space-y-2 text-sm">
            <li>Private cars only: 4, 7, 9 and 16 seats.</li>
            <li>English-speaking guides who live here.</li>
            <li>Starting prices shown up front, no surprises.</li>
          </ul>
        </div>
        <figure className="self-center border-l-4 border-amber pl-6">
          <blockquote className="font-serif text-2xl leading-snug">“When you book with DAD Explore, you’re booking with someone who has two very good reasons to make sure your trip is perfect — my city, and my children.”</blockquote>
          <figcaption className="mt-4 font-medium">Hoang Ngo, Founder</figcaption>
        </figure>
      </div>
    </section>
  )
}
