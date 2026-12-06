import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  devtools: false,

  plugins: [react()],

  server: {
    proxy: { "/api/monitor": { target: "http://127.0.0.1:4318", changeOrigin: false }, "/api/sync": { target: "http://127.0.0.1:4320", changeOrigin: false } },
    port: 5173,
    watch: {
      usePolling: true,
      interval: 1000,
    },
  },
});
