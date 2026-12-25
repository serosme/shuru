import { fileURLToPath } from 'node:url'
import desktop from '../desktop/package.json'

const appName = desktop.productName
const appTitle = appName.charAt(0).toUpperCase() + appName.slice(1)

export default defineNuxtConfig({
  compatibilityDate: '2026-10-05',

  ssr: false,

  app: {
    cdnURL: './',
    head: {
      title: appTitle,
      htmlAttrs: {
        lang: 'zh-CN',
      },
    },
  },

  router: {
    options: {
      hashMode: true,
    },
  },

  experimental: {
    appManifest: false,
  },

  alias: {
    '#settings': fileURLToPath(new URL('../desktop/schema.ts', import.meta.url)),
  },

  appConfig: {
    appTitle,
  },

  modules: ['@nuxt/ui'],

  ui: {
    fonts: false,
  },

  icon: {
    provider: 'none',
    clientBundle: {
      scan: true,
    },
  },

  css: ['~/assets/css/main.css'],

  devtools: {
    enabled: false,
  },
})
