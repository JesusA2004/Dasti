import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
  ],
  // OUT_DIR permite compilar en otra carpeta (p. ej. dist-nuevo) y cambiarla de golpe
  // por dist/ al terminar: el sitio publicado nunca queda a medias.
  build: { outDir: process.env.OUT_DIR || 'dist' },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    proxy: {
      // API Laravel (api/): php artisan serve --port=8000
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
