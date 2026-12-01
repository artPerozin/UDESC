import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './styles.css'
import { AuthProvider } from './auth.jsx'
import App from './App.jsx'

// Aplica o alto contraste salvo (RF-18) antes do primeiro desenho.
let contraste = null
try {
  contraste = localStorage.getItem('libras.contraste')
} catch {
  // armazenamento bloqueado: usa a preferência do sistema
}
document.documentElement.dataset.contraste =
  contraste || (matchMedia('(prefers-contrast: more)').matches ? 'alto' : 'normal')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
