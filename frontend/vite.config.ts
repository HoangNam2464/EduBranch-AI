import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // Translation edits should not invalidate the framework bundle.
        codeSplitting: {
          groups: [{ name: "translations", test: /[\\/]locales[\\/](vi|en)\.json$/ }],
        },
      },
    },
  },
  resolve: {
    alias: {
      // fileURLToPath keeps the alias valid on Windows (URL.pathname yields "/D:/...").
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
});
