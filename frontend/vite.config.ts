import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Mismo alias que en tsconfig.app.json
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    // Puerto propio de esta app; si está ocupado, falla en vez de tomar otro en silencio.
    port: 5180,
    strictPort: true,
    // En Docker sobre Windows los avisos de cambio de archivo no llegan al contenedor:
    // ahí se revisan los archivos periódicamente (lo activa docker-compose.dev.yml).
    watch: process.env.VITE_USAR_POLLING === 'true' ? { usePolling: true, interval: 300 } : undefined,
    // En desarrollo, /api se redirige al backend de FastAPI (mismo origen, sin CORS)
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET ?? 'http://127.0.0.1:8100',
        changeOrigin: true,
      },
    },
  },
})
