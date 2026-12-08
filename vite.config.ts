import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

function emitVersionManifestPlugin(buildVersion: string, buildTime: string): Plugin {
  return {
    name: 'kheradyar-emit-version-manifest',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: buildVersion, builtAt: buildTime }, null, 2),
      });
    },
  };
}

export default defineConfig(() => {
    const buildTime = new Date().toISOString();
    const compactStamp = buildTime.replace(/[-:.TZ]/g, '').slice(0, 14);
    const buildVersion = `kheradyar-${compactStamp}`;

    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
        hmr: false,
      },
      define: {
        __APP_BUILD_VERSION__: JSON.stringify(buildVersion),
        __APP_BUILD_TIME__: JSON.stringify(buildTime),
      },
      plugins: [
        react(),
        tailwindcss(),
        emitVersionManifestPlugin(buildVersion, buildTime),
        VitePWA({
          registerType: 'autoUpdate',
          manifestFilename: 'manifest.json',
          includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'kheradyar-logo.jpg'],
          manifest: {
            id: '/',
            name: 'KheradYar - Legal AI Assistant | خِرَدیار هوشمند',
            short_name: 'KheradYar',
            description: 'سامانه فوق‌تخصصی هوش مصنوعی تحلیل حقوقی، استدلال قضایی و دادرسی ماهوی خِرَدیار',
            theme_color: '#1e293b',
            background_color: '#1e293b',
            display: 'standalone',
            orientation: 'any',
            lang: 'fa',
            dir: 'rtl',
            start_url: '/',
            scope: '/',
            icons: [
              {
                src: '/pwa-192x192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: '/pwa-512x512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'any',
              },
              {
                src: '/pwa-maskable-512x512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
              },
            ],
            shortcuts: [
              {
                name: 'خِرَدیار پژوهش‌های حقوقی',
                short_name: 'پژوهش حقوقی',
                description: 'دستیار هوشمند برای تحلیل عمیق و تحقیقات تطبیقی',
                url: '/#legal-research',
                icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
              },
              {
                name: 'خِرَدیار تحلیل قضایی',
                short_name: 'تحلیل قضایی',
                description: 'سامانه هوشمند تحلیل پرونده و ارزیابی تخصصی دعاوی',
                url: '/#judicial-research',
                icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }],
              },
            ],
            categories: ['education', 'business', 'productivity', 'utilities'],
          },
          workbox: {
            skipWaiting: true,
            clientsClaim: true,
            cleanupOutdatedCaches: true,
            maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
            navigateFallback: 'index.html',
            navigateFallbackAllowlist: [/^\//],
            navigateFallbackDenylist: [/^\/api/, /^\/version\.json$/i, /^\/gemini-proxy\.php/, /^\/google\.firestore\.v1\.Firestore/, /^\/v1\/projects\//, /\.zip$/i, /\.map$/i, /kheradyar-source-code/i, /KheradYar-Store-Client-Package/i],
            globPatterns: ['**/*.{js,mjs,css,html,ico,png,svg,jpg,jpeg,woff,woff2,wasm}'],
            globIgnores: ['**/version.json', '**/*.zip', '**/*.map', '**/*.md', '**/*.rules', '**/server*', '**/assets/aistudio/**', '**/KheradYar-Store-Client-Package/**'],
            runtimeCaching: [
              {
                urlPattern: ({ url }: { url: URL }) => /^\/(api|version\.json|gemini-proxy\.php|google\.firestore\.v1\.Firestore|v1\/projects)(\/|$)/i.test(url.pathname),
                handler: 'NetworkOnly',
              },
              {
                urlPattern: ({ url, request }: { url: URL; request: Request }) =>
                  request.method === 'GET' &&
                  url.origin === self.location.origin &&
                  url.pathname.startsWith('/assets/'),
                handler: 'CacheFirst',
                options: {
                  cacheName: 'kheradyar-static-assets-v2',
                  expiration: {
                    maxEntries: 300,
                    maxAgeSeconds: 60 * 60 * 24 * 90,
                  },
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
              {
                urlPattern: ({ url, request }: { url: URL; request: Request }) =>
                  request.method === 'GET' &&
                  url.origin === self.location.origin &&
                  !/^\/(@vite|@id|@fs|node_modules|api|version\.json|gemini-proxy\.php|google\.firestore\.v1\.Firestore|v1\/projects|dev-sw\.js|registerSW\.js)(\/|$)/i.test(url.pathname) &&
                  !/\.(ts|tsx|zip|map)$/i.test(url.pathname),
                handler: 'NetworkFirst',
                options: {
                  cacheName: 'kheradyar-app-runtime-v2',
                  networkTimeoutSeconds: 5,
                  expiration: {
                    maxEntries: 700,
                    maxAgeSeconds: 60 * 60 * 24 * 30,
                  },
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
              {
                urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'google-fonts-cache',
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365,
                  },
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
              {
                urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                handler: 'CacheFirst',
                options: {
                  cacheName: 'gstatic-fonts-cache',
                  expiration: {
                    maxEntries: 10,
                    maxAgeSeconds: 60 * 60 * 24 * 365,
                  },
                  cacheableResponse: {
                    statuses: [0, 200],
                  },
                },
              },
            ],
          },
          devOptions: {
            enabled: false,
          },
        })
      ],
      build: {
        sourcemap: false,
        minify: 'esbuild' as const,
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
