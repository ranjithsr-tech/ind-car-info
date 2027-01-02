import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Public base path. "/" for a root domain (own web server, custom domain);
// "/<repo-name>/" for a GitHub Pages project site. Set via VITE_BASE at build time.
const base = process.env.VITE_BASE || '/'

// While the site is in "coming soon" mode, the static HTML must not describe the product either:
// swap the descriptive title and drop the meta description. Local dev and launch builds keep them.
// Fail-safe like src/constants/brand.ts: production builds are neutral unless VITE_COMING_SOON is exactly "false".
function neutralHtmlWhileComingSoon(): Plugin {
  let isBuild = false
  return {
    name: 'neutral-html-while-coming-soon',
    configResolved(config) {
      isBuild = config.command === 'build'
    },
    transformIndexHtml(html) {
      if (!isBuild || process.env.VITE_COMING_SOON === 'false') return html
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
