import { defineConfig } from 'vitest/config'
import process from 'node:process'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      jsxRuntime: 'automatic', // Maneja JSX automáticamente sin inyectar imports duplicados
    }),
  ],
  // Vitest 3 trae su propio Vite 7, que compila con esbuild e ignora el jsxRuntime del plugin (pensado para Vite 8).
  // Sin esto, en los tests los componentes que no importan React fallan con "React is not defined".
  // Solo se aplica al correr Vitest; el build de Vite 8 usa la configuración del plugin.
  ...(process.env.VITEST ? { esbuild: { jsx: 'automatic' } } : {}),
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/utils/setupTests.js',
  },
})