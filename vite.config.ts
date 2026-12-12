import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          'three-core': ['three'],
          'r3f-ecosystem': ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing'],
          'motion-scroll': ['gsap', 'lenis', 'framer-motion'],
          'ui-vendor': ['react', 'react-dom', 'lucide-react', 'zustand', 'js-yaml'],
        },
      },
    },
  },
});
