import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { I18nProvider } from './lib/i18n'
import { cleanUrl } from './lib/share'
import './index.css'
// Loại bỏ fbclid khỏi thanh địa chỉ để link chia sẻ luôn sạch.
const clean = cleanUrl()
if (clean !== location.href) history.replaceState(null, '', clean)
createRoot(document.getElementById('root')!).render(<StrictMode><I18nProvider><App /></I18nProvider></StrictMode>)
