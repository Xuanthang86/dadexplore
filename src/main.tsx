import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { I18nProvider } from './lib/i18n'
import { cleanUrl } from './lib/share'
import './index.css'

// Remove fbclid, aem_*, and other tracking params on initial load so URLs and shares stay clean.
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
