import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { startUpdates } from './lib/update'
import './index.css'
import { applyTheme } from './app/theme'
import { SessionProvider } from './app/session'
import App from './App'
import { CrashGuard } from './ui/Crash'
import { loadCachedOverrides } from './lib/content'

applyTheme()
loadCachedOverrides()
startUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashGuard>
      <BrowserRouter>
        <SessionProvider>
          <App />
        </SessionProvider>
      </BrowserRouter>
    </CrashGuard>
  </StrictMode>,
)
