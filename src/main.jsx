import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/bai-jamjuree/400.css'
import '@fontsource/bai-jamjuree/500.css'
import '@fontsource/bai-jamjuree/600.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
