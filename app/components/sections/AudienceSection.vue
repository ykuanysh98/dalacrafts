<script setup lang="ts">
import type { AudienceOption } from '~/data/siteConfig'

const { config: siteConfig } = useSiteConfig()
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
    class="relative z-0 overflow-hidden border-t border-white/10 bg-espresso py-14 sm:py-20"
  >
    <!-- Soft ambient light behind cards so frosted glass visibly refracts -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0"
      style="background: radial-gradient(ellipse 70% 55% at 50% 50%, rgba(224, 169, 116, 0.13), transparent 72%)"
    />

    <div class="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-8 lg:px-12">
      <div class="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-5 lg:gap-6">
        <div
          v-for="(item, idx) in siteConfig.audienceOptions"
          :key="item.id"
          :style="{ transitionDelay: `${idx * 85}ms` }"
          class="transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] last:col-span-2 last:mx-auto last:w-[calc(50%-0.5rem)] sm:last:w-[calc(50%-0.625rem)] lg:last:col-span-1 lg:last:w-full"
          :class="isVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'"
        >
          <button
            type="button"
            :aria-pressed="state.audience === item.id"
            class="group relative flex h-full w-full cursor-pointer flex-col items-center justify-between overflow-hidden rounded-[var(--radius-card)] border px-3 pt-5 pb-5 text-center transition-[translate,scale,border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 hover:border-gold/45 hover:bg-white/[0.03] active:scale-[0.98] md:backdrop-blur-sm"
            :class="
              state.audience === item.id
                ? '-translate-y-1.5 scale-[1.01] border-gold/80 bg-gold/[0.07] shadow-[0_0_26px_rgba(224,169,116,0.28),inset_0_1px_0_rgba(255,226,188,0.22)]'
                : 'border-white/15 bg-white/[0.015] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
            "
            @click="handleSelect(item)"
          >
            <!-- Whisper-light glass edge sheen & active gold backlight -->
            <span
              aria-hidden="true"
              class="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent transition-opacity duration-300"
              :class="state.audience === item.id ? 'opacity-100' : 'opacity-40 group-hover:opacity-90'"
            />
            <span
              aria-hidden="true"
              class="pointer-events-none absolute top-0 h-48 w-48 rounded-full transition-opacity duration-300 group-hover:opacity-100"
              :style="{
                background:
                  state.audience === item.id
                    ? 'radial-gradient(circle, rgba(224, 169, 116, 0.22) 0%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(224, 169, 116, 0.14) 0%, transparent 70%)',
              }"
              :class="state.audience === item.id ? 'opacity-100' : 'opacity-0'"
            />

            <div class="relative flex h-36 w-full items-center justify-center sm:h-44 lg:h-48 xl:h-52">
              <img
                :src="item.image"
                :alt="item.label"
                loading="lazy"
                :style="{ animationDelay: `${idx * 350}ms` }"
                class="clay-float max-h-full max-w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.55)] transition-[translate,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-105"
              >
            </div>

            <div class="relative mt-4 flex flex-col items-center gap-2">
              <span
                class="text-sm tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.85)] transition-colors duration-300 group-hover:text-white sm:text-base"
                :class="state.audience === item.id ? 'font-semibold text-white' : 'font-medium text-white/85'"
              >
                {{ item.label }}
              </span>
              <span
                class="transition-[width,height,background-color,box-shadow] duration-300"
                :class="
                  state.audience === item.id
                    ? 'h-[2px] w-12 bg-gold shadow-[0_0_10px_rgba(224,169,116,0.55)]'
                    : 'h-px w-5 bg-white/30 group-hover:w-8 group-hover:bg-gold/75'
                "
              />
            </div>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .clay-float {
    animation: clayFloat 4.8s ease-in-out infinite;
  }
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
