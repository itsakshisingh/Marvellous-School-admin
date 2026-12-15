import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  base: '/',   // ✅ ADD THIS LINE

  plugins: [react()],
  
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    host: '0.0.0.0',
    port: 6786,
    strictPort: true,
    allowedHosts: [
      'marvellousadmin.gntechnology.de'
    ]
  }
})