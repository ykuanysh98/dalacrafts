import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-15',
  ssr: true,
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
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

