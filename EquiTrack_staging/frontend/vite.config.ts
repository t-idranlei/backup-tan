import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  base: "/",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    host: true,
    port: 5227,
    strictPort: true,
    watch: { usePolling: true },
  },
  preview: {
    proxy: { "/api": "http://127.0.0.1:7550" },
  },
});