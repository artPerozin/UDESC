import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// API_ALVO permite apontar para um backend em outra porta; o padrão é o do contrato.
const alvo = process.env.API_ALVO || 'http://localhost:3001'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': alvo,
      '/uploads': alvo,
    },
  },
})
