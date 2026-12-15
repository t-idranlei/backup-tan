import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import wasm from "vite-plugin-wasm";

// https://vite.dev/config/
export default defineConfig({
   plugins: [react(), tailwindcss(), wasm(),],
  optimizeDeps: {
    exclude: ["@huggingface/transformers"],
  },
  build: {
    target: "esnext",
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // 👇 Split transformers into its own chunk
          if (id.includes("@huggingface/transformers")) {
            return "transformers";
          }
          // 👇 Split other large vendor libraries
          if (id.includes("node_modules")) {
            return "vendor";
          }
        },
      },
    },
  },
  base: "/EquiVerseAI/",
});
