import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const envDir = path.resolve(__dirname, '../');
  const env = loadEnv(mode, envDir, '');
  const base = env.VITE_BASE_PATH || '/';

  return {
    base,
    envDir,
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: env.VITE_DEV_API_TARGET || 'http://localhost:8000',
          changeOrigin: true,
          secure: false,
          // Forward cookies so PHP sessions are maintained during development
          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes) => {
              // Allow Set-Cookie to pass through
              const cookies = proxyRes.headers['set-cookie'];
              if (cookies) {
                proxyRes.headers['set-cookie'] = cookies.map(c =>
                  c.replace(/;\s*SameSite=None/gi, '').replace(/;\s*Secure/gi, '')
                );
              }
            });
          },
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 1600,
      assetsInlineLimit: 4096,
    },
  };
});

