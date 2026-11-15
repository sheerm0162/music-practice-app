import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import fixLinkPlugin from './fix-link-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  // fixLinkPlugin: the "Fix link" button on the song page (reads chords from a pasted link).
  plugins: [react(), fixLinkPlugin()],
  // Let the app read files from the project's "data" folder (one level up).
  server: { fs: { allow: ['..'] } },
})
