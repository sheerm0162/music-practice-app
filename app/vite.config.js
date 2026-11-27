import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import bugReportsPlugin from './bug-reports-plugin.js'
import fixLinkPlugin from './fix-link-plugin.js'
import tmmPlugin from './tmm-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  // fixLinkPlugin: the "Fix link" button on the song page (reads chords from a pasted link).
  // tmmPlugin: "Paste your playlist link" in the setup – runs tools/tmm_export.py on this computer (#126).
  plugins: [react(), fixLinkPlugin(), bugReportsPlugin(), tmmPlugin()],
  // Let the app read files from the project's "data" folder (one level up).
  // host: true = phones on the same Wi-Fi can open the app too.
  server: { host: true, fs: { allow: ['..'], deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/bug-reports/**'] } },
})
