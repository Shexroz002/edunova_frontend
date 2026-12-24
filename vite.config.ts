import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  /*
    Production buildda API manzili bo'sh qolsa, barcha so'rov saytning o'z
    originiga ketadi va nginx ularga `index.html` qaytaradi — sahifada
    "Unexpected token '<'" chiqadi. Dev'da bo'sh manzil ataylab (vite proxy
    ishlaydi), shuning uchun kod uni ushlay olmaydi. Shu sababli build shu
    yerda to'xtatiladi.
  */
  if (mode === 'production') {
    const base = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_BASE_URL
    if (!base || base.trim() === '') {
      throw new Error(
        "VITE_API_BASE_URL bo'sh. Production build uchun uni `.env.production` da to'liq "
        + "manzil bilan to'ldiring (masalan https://api.myedunova.uz).",
      )
    }
  }

  return {
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
  server: {
    host: true,
    port: 5174,
    // Botni lokal sinash: `quiz_app` dagi tunnel shu serverni Telegramga ochadi.
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api':      { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/media':    { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/chats':    { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/messages': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/ws':       { target: 'ws://127.0.0.1:8000', ws: true, changeOrigin: true },
    },
  },
  }
})
