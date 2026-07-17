import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import 'katex/dist/katex.min.css'
import { handleOrbitHandoff } from './orbitHandoff'

// If Orbit opened us to pull study items, service that and skip the app.
if (!handleOrbitHandoff()) {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
