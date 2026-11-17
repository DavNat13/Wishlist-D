// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { WishlistProvider } from './context/WishlistProvider'
import { ToastProvider } from './hooks/useToast'
import './styles/tokens.css'
import './styles/base.css'
import './styles/layout.css'
import './styles/ui.css'
import './styles/motion.css'
import './styles/app.css'

const saved = localStorage.getItem('wl-theme')
if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved

registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <WishlistProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </WishlistProvider>
  </StrictMode>,
)
