import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = (env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
  const proxy = { '/api': { target, changeOrigin: true } }

  return {
    plugins: [react()],
    // Frontend memanggil /api relatif agar tidak kena CORS saat dibuka
    // dari origin/port selain localhost:5173 (mis. 127.0.0.1, 5174, LAN).
    server: { proxy },
    preview: { proxy },
  }
})
