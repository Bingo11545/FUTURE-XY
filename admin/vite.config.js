import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { assertProductionApiOrigin } from '../shared/src/config/apiOrigin.js';

const adminRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ command, mode }) => {
  // Stop the build before a local or invalid API URL can reach a bundle.
  if (command === 'build') {
    const origin = assertProductionApiOrigin(loadEnv(mode, adminRoot, ''));
    console.log(`[vite] Production API origin: ${origin}`);
  }

  return {
    envPrefix: ['VITE_', 'VITEAPIURL'],
    plugins: [react()],
    server: {
      host: '127.0.0.1',
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: false,
        },
      },
    },
    optimizeDeps: {
      exclude: ['@futurexy/shared'],
    },
  };
});
