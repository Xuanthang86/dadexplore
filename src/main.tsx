import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { captureAdAttribution } from './lib/analytics'
import { I18nProvider } from './lib/i18n'
import { cleanUrl } from './lib/share'

// Capture ad attribution for booking CRM & conversion tracking, then keep visible URL clean.
captureAdAttribution()
const clean = cleanUrl()
if (clean !== window.location.href) {
  window.history.replaceState(null, '', clean)
}

function dismissBootSplash() {
  const splash = document.getElementById('dad-boot-splash')
  if (!splash) return
  splash.classList.add('is-hidden')
  window.setTimeout(() => {
    splash.remove()
  }, 320)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
)

window.requestAnimationFrame(() => {
  window.requestAnimationFrame(dismissBootSplash)
})
