import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { assertProductionApiOrigin } from '../shared/src/config/apiOrigin.js';

const clientRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ command, mode }) => {
  // Stop the build before a local or invalid API URL can reach a bundle.
  if (command === 'build') {
    const origin = assertProductionApiOrigin(loadEnv(mode, clientRoot, ''));
    console.log(`[vite] Production API origin: ${origin}`);
  }

  return {
    envPrefix: ['VITE_', 'VITEAPIURL'],
    plugins: [
      react(),
      {
        name: 'inject-bing-verification',
        transformIndexHtml(html) {
          // Remove any existing Bing verification meta tags (avoids duplicates).
          const cleaned = html.replace(
            /<meta\s+name=["']msvalidate\.01["']\s+content=["'][^"']*["']\s*\/?>\s*/gi,
            ''
          );
          // Inject exactly one Bing verification meta tag as the last element in
          // <head>, immediately before </head> and <body>.
          return cleaned.replace(
            '  </head>',
            '    <meta name="msvalidate.01" content="A907321A5DE425EA22C51F1B61A93A3C" />\n  </head>'
          );
        },
      },
    ],
    server: {
      host: '127.0.0.1',
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:5000',
          changeOrigin: false,
        },
      },
    },
    optimizeDeps: {
      // Shared JSX is workspace source, not a prebuilt dependency.
      exclude: ['@futurexy/shared'],
    },
  };
});
