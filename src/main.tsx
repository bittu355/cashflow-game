import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App, Recovery } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Recovery>
      <App />
    </Recovery>
  </StrictMode>,
)
