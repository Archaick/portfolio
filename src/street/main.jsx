import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import OneStreet from './OneStreet.jsx'
import { countVisit } from '../visits'

countVisit()
createRoot(document.getElementById('root')).render(<StrictMode><OneStreet /></StrictMode>)
