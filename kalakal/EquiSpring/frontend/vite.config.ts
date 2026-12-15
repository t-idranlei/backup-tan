import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// Production builds are served by Apache under /EquiSpring/ on eqs-pccfinder2,
// so assets and the router basename must be prefixed. `npm run dev` stays at /.
export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/EquiSpring/' : '/',
  plugins: [react()],
}))
