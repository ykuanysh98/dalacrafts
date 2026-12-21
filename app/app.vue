<script setup lang="ts">
const { load } = useSiteConfig()
await load()
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
</template>

