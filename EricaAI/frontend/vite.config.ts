import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5207,
    strictPort: true, // fixed port: fail instead of silently moving to another one
    proxy: {
      '/api': 'http://localhost:7900'
    }
  }
})
