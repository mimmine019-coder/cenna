import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const extraHosts = (process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS || "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

const apiTarget = process.env.VITE_API_TARGET || "http://127.0.0.1:4000";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3000,
    strictPort: true,
    ...(extraHosts.length ? { allowedHosts: extraHosts } : {}),
    // Bind mounts in the preview sandbox do not always emit inotify events.
    ...(process.env.BASE44_PREVIEW_MODE === "1" ? { watch: { usePolling: true, interval: 300 } } : {}),
    proxy: {
      "/api": { target: apiTarget, changeOrigin: false },
      "/uploads": { target: apiTarget, changeOrigin: false },
    },
  },
  preview: {
    host: true,
    port: 4173,
  },
});
