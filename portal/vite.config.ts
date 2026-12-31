import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { portalApiPlugin } from './server/vitePlugin';

const portalDir = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = path.resolve(portalDir, '..');

export default defineConfig({
  plugins: [react(), tailwindcss(), portalApiPlugin(repoRoot)],
  server: {
    port: 4100,
    strictPort: true,
  },
});
