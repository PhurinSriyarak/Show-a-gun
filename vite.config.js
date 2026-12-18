import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  // relative paths, so the build also works from a sub-folder such as GitHub Pages
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: (id) => (/node_modules\/(three|three-stdlib|@react-three)\//.test(id) ? 'three' : undefined),
      },
    },
  },
})
