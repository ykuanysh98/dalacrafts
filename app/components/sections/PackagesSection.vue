<script setup lang="ts">
import { SITE_CONFIG } from '~/data/siteConfig'

const { selectedPackage, selectedTariff, selectTariff } = useBookingState()

const sectionRef = ref<HTMLElement | null>(null)
const videoRef = ref<HTMLVideoElement | null>(null)
const hasEnteredView = ref(false)
const isInView = ref(false)

let observer: IntersectionObserver | null = null

function syncPlayback(target?: HTMLVideoElement | null) {
  const video = target ?? videoRef.value
  if (!video) return

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion || !isInView.value) {
    video.pause()
    return
  }

  if (video.paused) {
    video.play().catch(() => {})
  }
}

watch(
  [isInView, hasEnteredView, () => selectedTariff.value.video],
  () => {
    syncPlayback()
  },
  { flush: 'post' },
)

onMounted(() => {
  if (!('IntersectionObserver' in window) || !sectionRef.value) {
    hasEnteredView.value = true
    isInView.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.some((entry) => entry.isIntersecting)
      if (visible) hasEnteredView.value = true
      isInView.value = visible
    },
    { rootMargin: '120px 0px', threshold: 0.08 },
  )

  observer.observe(sectionRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  videoRef.value?.pause()
})
</script>

<template>
  <section
    id="packages"
    ref="sectionRef"
    aria-label="Пакеттер мен тарифтер"
    class="relative h-[82vh] min-h-[540px] max-h-[860px] w-full overflow-hidden border-t border-white/10 bg-espresso text-ivory select-none"
  >
    <!-- Full-bleed package video (lazy-loaded on viewport entry, crossfades per tariff) -->
    <Transition
      enter-active-class="transition-opacity duration-500 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-500 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <video
        :key="selectedTariff.video"
        ref="videoRef"
        :src="hasEnteredView ? selectedTariff.video : undefined"
        :poster="SITE_CONFIG.media.hero.poster"
        muted
        loop
        playsinline
        preload="metadata"
        class="absolute inset-0 h-full w-full object-cover"
        @loadeddata="syncPlayback($event.currentTarget as HTMLVideoElement)"
      />
    </Transition>

    <!-- Subtle bottom vignette strictly behind capsules for crisp contrast -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-espresso/80 via-espresso/25 to-transparent"
    />

    <!-- Architectural vertical grid lines continued from Sections 1 & 2 (Desktop >= 768px) -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-[var(--grid-left)] z-20 hidden w-px bg-[var(--grid-line)] md:block"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-[var(--grid-right)] z-20 hidden w-px bg-[var(--grid-line)] md:block"
    />

    <!-- Dynamic tariff capsules for the selected audience group -->
    <div class="absolute inset-x-0 bottom-3 z-30 sm:bottom-5">
      <div
        role="tablist"
        :aria-label="`${selectedPackage.label} пакеттері`"
        class="flex items-center gap-2.5 overflow-x-auto px-5 py-5 [scrollbar-width:none] sm:gap-3.5 sm:px-8 md:flex-wrap md:justify-center md:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        <button
          v-for="tariff in selectedPackage.tariffs"
          :key="tariff.id"
          type="button"
          role="tab"
          :aria-selected="selectedTariff.id === tariff.id"
          class="flex shrink-0 cursor-pointer items-center gap-2.5 rounded-full border px-5 py-3 text-sm tracking-wide backdrop-blur-md transition-all duration-300 active:scale-[0.97] sm:px-6 sm:py-3.5"
          :class="
            selectedTariff.id === tariff.id
              ? 'border-terracotta bg-espresso-soft/75 text-white shadow-[0_0_26px_-4px_rgba(196,116,72,0.7),inset_0_0_18px_rgba(196,116,72,0.18)]'
              : 'border-white/25 bg-espresso-soft/45 text-white/85 hover:border-white/55 hover:bg-espresso-soft/65 hover:text-white'
          "
          @click="selectTariff(tariff.id)"
        >
          <span
            aria-hidden="true"
            class="h-1.5 w-1.5 rounded-full transition-all duration-300"
            :class="
              selectedTariff.id === tariff.id
                ? 'scale-110 bg-terracotta shadow-[0_0_8px_#C47448]'
                : 'bg-white/40'
            "
          />
          <span class="font-medium">{{ tariff.label }}</span>
          <span aria-hidden="true" class="text-white/40">•</span>
          <span class="font-medium tabular-nums">{{ formatTenge(tariff.price) }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

