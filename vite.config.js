import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// The figure is kept out of git (its licence is not known yet), so a fresh clone may not have it.
// Without the file the site simply leaves the button out.
const figure = 'models/character/character.glb'

// https://vite.dev/config/
export default defineConfig({
  // relative paths, so the build also works from a sub-folder such as GitHub Pages
  base: './',
  plugins: [react()],
  define: {
    'import.meta.env.VITE_FIGURE': JSON.stringify(existsSync(`public/${figure}`) && figure),
  },
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: (id) => (/node_modules\/(three|three-stdlib|@react-three)\//.test(id) ? 'three' : undefined),
      },
    },
  },
})
