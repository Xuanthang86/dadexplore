import { useEffect, useState } from 'react'
import { SITE } from '../config'
import { loadGoogleTag, loadGtm, loadMetaPixel } from '../lib/analytics'
import { useI18n } from '../lib/i18n'

const CONSENT_KEY = 'dad_explore_analytics_consent'

interface ConsentBannerProps {
  ga4Id?: string
  metaPixelId?: string
  gtmId?: string
}

export default function ConsentBanner({ ga4Id, metaPixelId, gtmId }: ConsentBannerProps) {
  const { lang } = useI18n()
  const activeGa4 = (ga4Id ?? SITE.ga4Id).trim()
  const activePixel = (metaPixelId ?? SITE.metaPixelId).trim()
  const activeGtm = (gtmId ?? '').trim()
  const hasRealAnalytics = Boolean(activeGa4 || activePixel || activeGtm)

  const [choice, setChoice] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(CONSENT_KEY)
    } catch {
      return 'declined'
    }
  })

  useEffect(() => {
    if (choice !== 'accepted' || !hasRealAnalytics) return
    if (activeGa4) loadGoogleTag(activeGa4)
    if (activePixel) loadMetaPixel(activePixel)
    if (activeGtm) loadGtm(activeGtm)
  }, [choice, hasRealAnalytics, activeGa4, activePixel, activeGtm])

  if (!hasRealAnalytics || choice !== null) return null

  const save = (val: 'accepted' | 'declined') => {
    try {
      window.localStorage.setItem(CONSENT_KEY, val)
    } catch {
      // ignore storage quota errors
    }
    setChoice(val)
  }

  return (
    <aside
      aria-label="Analytics consent"
      className="no-print fixed bottom-20 left-4 right-4 z-40 max-w-md rounded-2xl border border-sand bg-white p-4 shadow-xl md:bottom-4 md:left-4 md:right-20"
    >
      <p className="text-justify text-xs leading-relaxed text-ink/85">
        {lang === 'vi'
          ? 'Chúng tôi chỉ bật công cụ đo lường quảng cáo (GA4, Meta Pixel) khi bạn đồng ý.'
          : 'We only enable optional advertising analytics (GA4, Meta Pixel) if you accept.'}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => save('accepted')}
          className="rounded-full bg-teal px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-dark"
        >
          {lang === 'vi' ? 'Đồng ý' : 'Accept'}
        </button>
        <button
          type="button"
          onClick={() => save('declined')}
          className="rounded-full border border-sand px-4 py-1.5 text-xs font-semibold text-ink hover:border-teal"
        >
          {lang === 'vi' ? 'Từ chối' : 'Decline'}
        </button>
      </div>
    </aside>
  )
}
