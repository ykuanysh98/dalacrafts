<script setup lang="ts">
import { SITE_CONFIG, type AudienceOption } from '~/data/siteConfig'

const { state, selectAudience } = useBookingState()

const sectionRef = ref<HTMLElement | null>(null)
const isVisible = ref(false)
let observer: IntersectionObserver | null = null

function handleSelect(option: AudienceOption) {
  selectAudience(option.id)

  const targetEl = document.querySelector(option.targetSection)
  if (targetEl) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    targetEl.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }
}

onMounted(() => {
  if (!('IntersectionObserver' in window) || !sectionRef.value) {
    isVisible.value = true
    return
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        isVisible.value = true
        observer?.disconnect()
        observer = null
      }
    },
    { threshold: 0.15 },
  )

  observer.observe(sectionRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <section
    id="audience"
    ref="sectionRef"
    aria-label="Кіммен келесіз?"
    class="relative overflow-hidden bg-espresso py-12 sm:py-16"
  >
    <div class="mx-auto max-w-6xl px-5 sm:px-8">
      <div class="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-5">
        <div
          v-for="(item, idx) in SITE_CONFIG.audienceOptions"
          :key="item.id"
          :style="{ transitionDelay: `${idx * 85}ms` }"
          class="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] last:col-span-2 last:mx-auto last:w-[calc(50%-0.4375rem)] sm:last:w-[calc(50%-0.625rem)] lg:last:col-span-1 lg:last:w-full"
          :class="isVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'"
        >
          <button
            type="button"
            :aria-pressed="state.audience === item.id"
            class="glass-panel group relative flex h-full w-full cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[var(--radius-card)] px-4 pt-5 pb-4 text-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2.5 hover:border-terracotta/80 hover:shadow-[0_18px_40px_-10px_rgba(196,116,72,0.48)] active:scale-[0.97]"
            :class="
              state.audience === item.id
                ? '-translate-y-1.5 border-terracotta shadow-[0_18px_40px_-10px_rgba(196,116,72,0.55)]'
                : ''
            "
            @click="handleSelect(item)"
          >
            <!-- Warm terracotta glow behind miniature on hover / active -->
            <span
              aria-hidden="true"
              class="pointer-events-none absolute top-4 h-24 w-24 rounded-full bg-terracotta/25 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
              :class="state.audience === item.id ? 'opacity-100' : 'opacity-0'"
            />

            <div class="relative flex h-28 w-full items-center justify-center sm:h-32">
              <img
                :src="item.image"
                :alt="item.label"
                loading="lazy"
                :style="{ animationDelay: `${idx * 350}ms` }"
                class="clay-float max-h-full max-w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.5)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-110"
              >
            </div>

            <span class="relative mt-3 text-sm font-medium tracking-wide text-ivory transition-colors duration-300 group-hover:text-white sm:text-base">
              {{ item.label }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.clay-float {
  animation: clayFloat 4.8s ease-in-out infinite;
}

@keyframes clayFloat {
  0%,
  100% {
    transform: translateY(0) rotate(-0.8deg);
  }
  50% {
    transform: translateY(-5px) rotate(0.8deg);
  }
}
</style>
