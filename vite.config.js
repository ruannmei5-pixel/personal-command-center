import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { buildServiceWorker } from "./src/pwa/swBuild.mjs";

function ccfsPwaPlugin() {
  return {
    name: "ccfs-static-shell-pwa",
    apply: "build",
    generateBundle(_options, bundle) {
      const template = readFileSync(new URL("./src/pwa/sw.template.js", import.meta.url), "utf8");
      this.emitFile({type:"asset", fileName:"sw.js", source: buildServiceWorker(template, Object.keys(bundle))});
    },
  };
}

export default defineConfig({
  devtools: false,

  plugins: [react(), ccfsPwaPlugin()],

  server: {
    proxy: { "/api/monitor": { target: "http://127.0.0.1:4318", changeOrigin: false }, "/api/sync": { target: "http://127.0.0.1:4320", changeOrigin: false } },
    port: 5173,
    watch: {
      usePolling: true,
      interval: 1000,
    },
  },
});
