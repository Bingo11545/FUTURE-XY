import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  envPrefix: ['VITE_', 'VITEAPIURL'],
  plugins: [
    react(),
    {
      name: 'inject-bing-verification',
      transformIndexHtml(html) {
        // Remove any existing Bing verification meta tags (avoids duplicates)
        // then inject exactly one at the very end of <head>, immediately
        // before </head>, so it is the last element in <head> (Bing requires
        // the meta tag to be at the end of <head>, followed by <body>).
        const cleaned = html.replace(
          /<meta\s+name=["']msvalidate\.01["']\s+content=["'][^"']*["']\s*\/?>\s*/gi,
          ''
        );
        // Place the meta tag at the very end of <head>, immediately before
        // </head> and <body> (Bing requires it in <head> before <body>; placing
        // scripts after it caused Bing to report "Body tag not found").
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
});
