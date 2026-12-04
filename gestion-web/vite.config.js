import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En desarrollo, las llamadas a /api se redirigen al backend .NET.
// Así no hay problemas de CORS. Cambia el puerto si tu API usa otro.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5225',
        changeOrigin: true,
        secure: false, // acepta el certificado de desarrollo de .NET
      },
    },
  },
})
