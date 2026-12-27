import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'contenido', test: /src\/(catalog\/.*|daily)\.json$/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      workbox: { globPatterns: ['**/*.{woff2,js,css,html,png,webmanifest}'] },
      registerType: 'prompt',
      injectRegister: 'script',
      manifest: {
        lang: 'es',
        name: 'Palabras Revueltas',
        short_name: 'Revueltas',
        theme_color: '#081855',
        background_color: '#081855',
        display: 'standalone',
        icons: [192, 512].map((n) => ({
          src: '/icon-' + n + '.png',
          sizes: n + 'x' + n,
          type: 'image/png',
        })),
      },
    }),
  ],
})
