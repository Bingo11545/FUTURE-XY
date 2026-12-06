import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  envPrefix: ['VITE_', 'VITEAPIURL'],
  plugins: [
    react(),
    {
      name: 'inject-bing-verification',
      transformIndexHtml(html) {
        // Remove any existing Bing verification meta tags (avoids duplicates).
        let cleaned = html.replace(
          /<meta\s+name=["']msvalidate\.01["']\s+content=["'][^"']*["']\s*\/?>\s*/gi,
          ''
        );

        // Move Vite's module script out of <head> into <body> so <head> contains
        // only meta/link tags. Bing's HTML parser has repeatedly failed to find
        // <body> when a <script> preceded the verification tag in <head>.
        const scriptMatch = cleaned.match(/<script type="module"[^>]*><\/script>/);
        if (scriptMatch) {
          cleaned = cleaned.replace(scriptMatch[0], '');
          cleaned = cleaned.replace('</body>', scriptMatch[0] + '\n  </body>');
        }

        // Collapse the blank line left behind by the script removal.
        cleaned = cleaned.replace(/<title>([^<]*)<\/title>\n\s*\n/g, '<title>$1</title>\n');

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
});