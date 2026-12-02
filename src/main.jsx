import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './Motion.css'
import './Intro.css'
import { startIntro } from './intro'
import App from './App.jsx'

startIntro()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
