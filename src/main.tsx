import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/instrument-sans'
import '@fontsource/instrument-serif'
import './index.css' // imports styles.css in the `legacy` cascade layer
import App from './App'
import { AppProvider } from './store'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </AppProvider>
  </StrictMode>,
)
