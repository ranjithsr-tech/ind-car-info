import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Public base path. "/" for a root domain (own web server, custom domain);
// "/<repo-name>/" for a GitHub Pages project site. Set via VITE_BASE at build time.
const base = process.env.VITE_BASE || '/'

// While the site is in "coming soon" mode, the static HTML must not describe the product either:
// swap the descriptive title and drop the meta description. Local dev and launch builds keep them.
function neutralHtmlWhileComingSoon(): Plugin {
  return {
    name: 'neutral-html-while-coming-soon',
    transformIndexHtml(html) {
      if (process.env.VITE_COMING_SOON !== 'true') return html
      return html
        .replace(/<title>[^<]*<\/title>/, '<title>CarLoverz — Launching soon</title>')
        .replace(/\s*<meta\s+name="description"[^>]*>/, '')
    },
  }
}

export default defineConfig({
  base: base.endsWith('/') ? base : `${base}/`,
  plugins: [react(), neutralHtmlWhileComingSoon()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
})
