import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Public base path. "/" for a root domain (own web server, custom domain);
// "/<repo-name>/" for a GitHub Pages project site. Set via VITE_BASE at build time.
const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base: base.endsWith('/') ? base : `${base}/`,
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
})
