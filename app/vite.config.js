import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Let the app read files from the project's "data" folder (one level up).
  server: { fs: { allow: ['..'] } },
})
