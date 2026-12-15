import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/loaProtect/',
  // ? This is apparently only used for development environments ('npm run dev')
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000', // TODO: Implement call to the .env file later.
        changeOrigin: true,
        //rewrite: (path) => path.replace(/^\/api/, ''),
      }
    }
  }
})
