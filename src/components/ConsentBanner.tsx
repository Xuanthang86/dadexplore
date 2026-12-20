import { useEffect, useState } from 'react'
import { SITE } from '../config'
import { useI18n } from '../lib/i18n'

const CONSENT_KEY = 'dad_explore_analytics_consent'

export default function ConsentBanner() {
  const { lang } = useI18n()
  const hasRealAnalytics = Boolean(SITE.ga4Id || SITE.metaPixelId)
  const [choice, setChoice] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(CONSENT_KEY)
    } catch {
      return 'declined'
    }
  })

  useEffect(() => {
    if (choice !== 'accepted' || !hasRealAnalytics) return
    if (SITE.ga4Id && !document.getElementById('dad-ga4-script')) {
      const s = document.createElement('script')
      s.id = 'dad-ga4-script'
      s.async = true
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(SITE.ga4Id)}`
      document.head.appendChild(s)
      const inline = document.createElement('script')
      inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${SITE.ga4Id}',{anonymize_ip:true});`
      document.head.appendChild(inline)
    }
  }, [choice, hasRealAnalytics])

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
      className="fixed bottom-4 left-4 right-20 z-40 max-w-md rounded-2xl border border-sand bg-white p-4 shadow-xl"
    >
      <p className="text-xs leading-relaxed text-ink/85">
        {lang === 'vi'
          ? 'Chúng tôi chỉ bật công cụ thống kê (không lưu tham số theo dõi fbclid/aem_*) khi bạn đồng ý.'
          : 'We only enable optional analytics (never fbclid/aem_* tracking params) if you accept.'}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => save('accepted')}
          className="rounded-full bg-teal px-3.5 py-1.5 text-xs font-semibold text-white"
        >
          {lang === 'vi' ? 'Đồng ý' : 'Accept'}
        </button>
        <button
          type="button"
          onClick={() => save('declined')}
          className="rounded-full border border-sand px-3.5 py-1.5 text-xs font-semibold text-ink"
        >
          {lang === 'vi' ? 'Từ chối' : 'Decline'}
        </button>
      </div>
    </aside>
  )
}
