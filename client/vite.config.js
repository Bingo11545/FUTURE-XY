import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  envPrefix: ['VITE_', 'VITEAPIURL'],
  plugins: [
    react(),
    {
      name: 'inject-bing-verification',
      transformIndexHtml(html) {
        return html.replace(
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
});
