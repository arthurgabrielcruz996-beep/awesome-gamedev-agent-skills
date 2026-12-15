import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Preview-only tweaks: the Base44 preview proxy serves the app over https on
// port 443 and forwards a sandbox hostname, so the dev server must accept that
// host and point its HMR websocket at the proxied origin. Outside the preview
// (BASE44_PREVIEW_MODE unset) the stock Vite defaults apply.
const preview = process.env.BASE44_PREVIEW_MODE === '1'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    ...(preview
      ? {
          allowedHosts: true,
          hmr: { protocol: 'wss', clientPort: 443 },
        }
      : {}),
  },
})
