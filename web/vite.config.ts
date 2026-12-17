import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const previewMode = process.env.BASE44_PREVIEW_MODE === '1';
const apiTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:4000';

/**
 * The sandbox reaches this server through the preview proxy, whose Host header
 * is not in Vite's default allowlist. Only preview mode widens it, and only for
 * the sandbox / public preview hosts — a normal `npm run dev` stays on Vite's
 * defaults.
 */
const sandboxDomain = process.env.BASE44_SANDBOX_HOST_DOMAIN;
const publicSuffix = process.env.BASE44_PUBLIC_HOST_SUFFIX;
const previewHosts = [
  sandboxDomain ? `.${sandboxDomain}` : null,
  publicSuffix ? `3000-${publicSuffix}` : null,
].filter((host): host is string => Boolean(host));

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: previewMode ? (previewHosts.length ? previewHosts : true) : undefined,
    // Bind-mounted source in the sandbox: polling makes reload reliable.
    watch: previewMode ? { usePolling: true, interval: 400 } : undefined,
    // The preview is served over https, so HMR must ride the same origin.
    hmr: previewMode ? { protocol: 'wss', clientPort: 443 } : undefined,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
  },
});
