import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // two pages: the portfolio, and the campaign's story at /one-street
  build: { rollupOptions: { input: ['index.html', 'one-street.html'] } },
})
