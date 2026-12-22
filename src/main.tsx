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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
)
