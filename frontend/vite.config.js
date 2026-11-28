import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const dir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  // Cargar variables de entorno del frontend (.env)
  const env = loadEnv(mode, dir, '');

  return {
    publicDir: resolve(dir, 'public'),
    // Inyectar __API_URL__ como constante global en todos los archivos
    // procesados por Vite (incluyendo scripts inline en HTML).
    // Los archivos en public/ NO son procesados — se inyecta via HTML.
    define: {
      __API_URL__: JSON.stringify(env.VITE_API_URL || ''),
    },

    server: {
      proxy: {
        // Proxy de desarrollo: útil si API_BASE queda como ruta relativa.
        // Con __API_URL__ configurado, el proxy ya no es estrictamente
        // necesario, pero se mantiene como respaldo.
        '/api': {
          target: env.VITE_API_URL || 'http://localhost:3000',
          changeOrigin: true
        },
        '/socket.io': {
          target: env.VITE_API_URL || 'http://localhost:3000',
          changeOrigin: true,
          ws: true
        }
      }
    },

    build: {
      outDir: 'dist',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          main:             resolve(dir, 'index.html'),
          login:            resolve(dir, 'login.html'),
          register:         resolve(dir, 'register.html'),
          dashboardAdmin:   resolve(dir, 'dashboard-admin.html'),
          dashboardEmpleado: resolve(dir, 'dashboard-empleado.html'),
          dashboardCliente: resolve(dir, 'dashboard-cliente.html')
        }
      }
    }
  };
});
