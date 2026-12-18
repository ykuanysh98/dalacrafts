<script setup lang="ts">
import { SITE_CONFIG } from '~/data/siteConfig'

useSeoMeta({
  title: `${SITE_CONFIG.brand.name} — Алматыдағы қыш шеберханасы`,
  description:
    'Қолмен жасалған жылулық. Тірі саз, жанды кеңістік. Алматыдағы қыш шеберханасына онлайн жазылу.',
})
</script>

<template>
  <main class="min-h-screen bg-espresso text-ivory">
    <SectionsHeroSection />
    <SectionsAudienceSection />
    <SectionsPackagesSection />
    <SectionsWhySection />
    <SectionsGallerySection />
    <SectionsReviewsSection />
    <SectionsBookingSection />
  </main>
</template>
