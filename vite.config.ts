import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'
import { viteStaticCopy } from 'vite-plugin-static-copy'

const config = defineConfig({
  plugins: [
    tanstackStart(),
    devtools(),
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    tailwindcss(),
    nitro(),
    viteStaticCopy({
      targets: [
        {
          src: 'src/components/instruction-sheet/assets/instruction-block-template.xlsx',
          dest: 'assets',
          rename: { stripBase: true },
        },
      ],
    }),
    viteReact(),
  ],
  server: {
    host: 'wb-app.local',
    port: 3001,
    warmup: {
      clientFiles: [
        './src/routes/__root.tsx',
        './src/routes/_auth/route.tsx',
        './src/routes/_auth/dashboard.tsx',
        './src/router.tsx',
        './src/styles/tangerine.css',
      ],
    },
  },
  optimizeDeps: {
    // Prisma & adapter are server-only — exclude from client pre-bundling.
    // This prevents Vite from pulling in the ~4.8MB Wasm runtime into the
    // browser deps cache, which was a major cause of slow startup.
    exclude: ['@prisma/client', '@prisma/adapter-pg', 'xlsx-populate'],
  },
})

export default config
