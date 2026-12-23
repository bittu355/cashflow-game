import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App, Recovery } from './App'
import { watchCrashes } from './crash'

watchCrashes()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Recovery>
      <App />
    </Recovery>
  </StrictMode>,
)
