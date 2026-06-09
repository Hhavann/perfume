import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Temporary runtime flag to disable the heavy spinning bottles canvas while debugging
// Set to `false` to re-enable the effect.
if (typeof window !== 'undefined') window.__SPINNING_BOTTLES_DISABLED = true;
