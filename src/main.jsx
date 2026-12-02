import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './Motion.css'
import App from './App.jsx'
import { countVisit } from './visits'

// /#stats is Saeed's private visitor page; everything else is the portfolio.
const Stats = lazy(() => import('./Stats.jsx'))
const isStats = () => location.hash === '#stats'
window.addEventListener('hashchange', () => { if (isStats()) location.reload() })

if (!isStats()) countVisit()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isStats() ? <Suspense fallback={null}><Stats /></Suspense> : <App />}
  </StrictMode>,
)
