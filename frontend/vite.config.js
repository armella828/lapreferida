import { defineConfig } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const dir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      },
      '/socket.io': {
        target: 'http://localhost:3000',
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
        main: resolve(dir, 'index.html'),
        login: resolve(dir, 'login.html'),
        register: resolve(dir, 'register.html'),
        dashboardAdmin: resolve(dir, 'dashboard-admin.html'),
        dashboardEmpleado: resolve(dir, 'dashboard-empleado.html'),
        dashboardCliente: resolve(dir, 'dashboard-cliente.html')
      }
    }
  }
});
