/// <reference path="./server/types/node-builtins.d.ts" />
import { rmSync } from 'node:fs'
import path from 'node:path'
import type { NitroConfig } from 'nitropack/types'
import tailwindcss from '@tailwindcss/vite'

const nitroServerAssets: NonNullable<NitroConfig['serverAssets']> = [
  { baseName: 'site-content', dir: path.resolve(process.cwd(), 'data') },
]
const nitroConfig = {
  serverAssets: nitroServerAssets,
} as NonNullable<Parameters<typeof defineNuxtConfig>[0]['nitro']>

export default defineNuxtConfig({
  compatibilityDate: '2026-12-15',
  ssr: true,
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  nitro: nitroConfig,

  hooks: {
    'nitro:build:public-assets'(nitro) {
      // Keep static public/media on Vercel so CDN serves media directly without serverless
      // filesystem/size limits; on Node servers, strip build copy so /media/:name reads live public/media/.
      const preset = String(nitro.options.preset ?? '')
      const isVercel =
        process.env.VERCEL === '1' ||
        process.env.VERCEL === 'true' ||
        preset === 'vercel' ||
        preset.startsWith('vercel-')
      if (isVercel) return
      rmSync(path.resolve(nitro.options.output.publicDir, 'media'), { recursive: true, force: true })
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'kk' },
      title: 'DALACRAFTS — Алматыдағы қыш шеберханасы',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content: 'Алматыдағы DALACRAFTS қыш шеберханасы — жұптық кештер, жеке сеанстар, достармен шеберлік сыныптары және сыйлық сертификаттары.',
        },
        { name: 'theme-color', content: '#1C120E' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'kk_KZ' },
        { property: 'og:title', content: 'DALACRAFTS — Алматыдағы қыш шеберханасы' },
        {
          property: 'og:description',
          content: 'Қолмен жасалған жылулық. Тірі саз, жанды кеңістік. Алматыдағы премиум қыш шеберханасына онлайн жазылу.',
        },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Manrope:wght@300;400;500;600;700&display=swap&subset=cyrillic,cyrillic-ext',
        },
      ],
    },
  },
})

