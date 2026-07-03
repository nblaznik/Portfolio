import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves from /Portfolio/; Cloudflare Pages serves from the root.
export default defineConfig({
  base: process.env.CF_PAGES ? '/' : '/Portfolio/',
  plugins: [react()],
})
