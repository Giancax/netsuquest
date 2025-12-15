import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Permite conexiones desde la red
    port: 3000,
  },
  // Definimos process.env como un objeto vacío para evitar errores en librerías que lo busquen
  define: {
    'process.env': {}
  }
});