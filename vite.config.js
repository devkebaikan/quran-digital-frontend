import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = (env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
  const proxy = { '/api': { target, changeOrigin: true } }

  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        // Manifest ditulis manual di public/manifest.webmanifest agar isinya
        // bisa disesuaikan tanpa duplikasi tautan dari plugin.
        manifest: false,
        workbox: {
          cacheId: 'quran-cache-v1',
          // Precache hasil build (JS, CSS, HTML, ikon, font) + manifest.
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,ttf,webmanifest}'],
          // Route SPA tetap terbuka saat offline / di-refresh.
          navigateFallback: '/index.html',
          // Request API tidak boleh dibalas index.html.
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Data Qur'an, jadwal shalat, doa: coba jaringan dulu, fallback cache.
              // Hanya GET dan bukan endpoint login/token.
              urlPattern: ({ url, request }) =>
                request.method === 'GET' &&
                url.pathname.startsWith('/api/') &&
                !/\/(login|auth|token|refresh)\b/i.test(url.pathname),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-data',
                networkTimeoutSeconds: 5,
                expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Stylesheet Google Fonts.
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // File font Google Fonts.
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Font lokal (public/fonts).
              urlPattern: /\.(?:woff2?|ttf|otf|eot)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'font-lokal',
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              // Gambar (ikon, ilustrasi, produk).
              urlPattern: /\.(?:png|jpe?g|webp|gif|svg|ico)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gambar',
                expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        // Aktif juga di dev agar instalasi PWA bisa dites di localhost.
        devOptions: { enabled: true, suppressWarnings: true },
      }),
    ],
    // Frontend memanggil /api relatif agar tidak kena CORS saat dibuka
    // dari origin/port selain localhost:5174 (mis. 127.0.0.1, LAN).
    server: { port: 5174, strictPort: true, proxy },
    preview: { port: 4174, strictPort: true, proxy },
  }
})
