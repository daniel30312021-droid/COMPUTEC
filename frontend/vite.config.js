import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// O proxy envia /api para o back-end: front e API ficam na mesma origem
// (cookie de sessão funciona sem dor de cabeça com CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3333' },
  },
});