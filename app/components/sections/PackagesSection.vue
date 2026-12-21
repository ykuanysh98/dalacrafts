<script setup lang="ts">
import type { PackageId } from '~/data/siteConfig'

const { config: siteConfig } = useSiteConfig()

const {
  state,
  selectedPackage,
  selectedTariff,
  effectiveTariffPrice,
  isFeatureChecked,
  toggleFeature,
  selectAudience,
  selectTariff,
} = useBookingState()

const groupOrder = computed<PackageId[]>(() => siteConfig.value.audienceOptions.map((item) => item.id))

const sectionRef = ref<HTMLElement | null>(null)
const videoRef = ref<HTMLVideoElement | null>(null)
const hasEnteredView = ref(false)
const isInView = ref(false)
const slideDirection = ref<'next' | 'prev'>('next')
const infoOpenOverride = ref<boolean | null>(null)

const infoPanelVisibilityClass = computed(() => {
  if (infoOpenOverride.value === null) return 'hidden md:block'
  return infoOpenOverride.value ? 'block' : 'hidden'
})

const infoTriggerVisibilityClass = computed(() => {
  if (infoOpenOverride.value === null) return 'inline-flex md:hidden'
  return infoOpenOverride.value ? 'hidden' : 'inline-flex'
})

let observer: IntersectionObserver | null = null
let touchStartX = 0
let touchStartY = 0
let touchIgnored = false

const activeGroupIndex = computed(() => {
  const idx = groupOrder.value.indexOf(state.value.packageId)
  return idx >= 0 ? idx : 0
})

function switchGroup(step: -1 | 1) {
  slideDirection.value = step > 0 ? 'next' : 'prev'
  const order = groupOrder.value
  if (order.length === 0) return
  const nextIndex = (activeGroupIndex.value + step + order.length) % order.length
  const nextGroupId = order[nextIndex]
  if (nextGroupId) selectAudience(nextGroupId)
}

function onTouchStart(event: TouchEvent) {
  if (event.touches.length !== 1) {
    touchIgnored = true
    return
  }
  const targetEl =
    event.target instanceof Element
      ? event.target
      : event.target instanceof Node
        ? event.target.parentElement
        : null
  touchIgnored = Boolean(targetEl?.closest('[role="tablist"], [data-info-panel]'))
  if (touchIgnored) return
  const touch = event.touches[0]
  if (!touch) return
  touchStartX = touch.clientX
  touchStartY = touch.clientY
}

function onTouchEnd(event: TouchEvent) {
  if (touchIgnored) return
  const touch = event.changedTouches[0]
  if (!touch) return
  const dx = touch.clientX - touchStartX
  const dy = touch.clientY - touchStartY
  if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
    switchGroup(dx < 0 ? 1 : -1)
  }
}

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
    class="relative z-0 h-[82svh] min-h-[540px] max-h-[860px] w-full overflow-hidden border-t border-white/10 bg-espresso text-ivory select-none"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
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
        :poster="siteConfig.media.hero.poster"
        muted
        loop
        playsinline
        preload="metadata"
        class="absolute inset-0 h-full w-full object-cover"
        @loadeddata="syncPlayback($event.currentTarget as HTMLVideoElement)"
      />
    </Transition>

    <!-- Subtle top & bottom vignettes strictly for text/control legibility -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 z-10 h-32 bg-gradient-to-b from-espresso/70 via-espresso/20 to-transparent"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-44 bg-gradient-to-t from-espresso/80 via-espresso/25 to-transparent"
    />

    <!-- Top Group Switcher (Slider with Prev / Next arrows + swipe) -->
    <header class="absolute inset-x-0 top-6 z-10 flex flex-col items-center px-4 sm:top-8 sm:px-6">
      <div class="flex w-full max-w-sm items-center gap-3 sm:max-w-md sm:gap-5">
        <button
          type="button"
          aria-label="Алдыңғы топ"
          class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-espresso/50 text-white backdrop-blur-md transition-[border-color,background-color] duration-200 hover:border-gold hover:bg-espresso/75 sm:h-10 sm:w-10"
          @click="switchGroup(-1)"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
          </svg>
        </button>

        <div class="relative flex min-w-0 flex-1 justify-center overflow-hidden">
          <Transition
            mode="out-in"
            enter-active-class="transition duration-200 ease-out"
            :enter-from-class="slideDirection === 'next' ? 'translate-x-5 opacity-0' : '-translate-x-5 opacity-0'"
            enter-to-class="translate-x-0 opacity-100"
            leave-active-class="transition duration-200 ease-in"
            leave-from-class="translate-x-0 opacity-100"
            :leave-to-class="slideDirection === 'next' ? '-translate-x-5 opacity-0' : 'translate-x-5 opacity-0'"
          >
            <h2
              :key="selectedPackage.id"
              class="font-display truncate text-center text-2xl font-medium tracking-wide text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] sm:text-3xl"
            >
              {{ selectedPackage.label }}
            </h2>
          </Transition>
        </div>

        <button
          type="button"
          aria-label="Келесі топ"
          class="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-espresso/50 text-white backdrop-blur-md transition-[border-color,background-color] duration-200 hover:border-gold hover:bg-espresso/75 sm:h-10 sm:w-10"
          @click="switchGroup(1)"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      <!-- Subtle group progress bars -->
      <div aria-hidden="true" class="mt-2.5 flex items-center gap-1.5">
        <span
          v-for="(groupId, idx) in groupOrder"
          :key="groupId"
          class="h-[2px] rounded-full transition-[width,background-color] duration-300"
          :class="idx === activeGroupIndex ? 'w-6 bg-gold' : 'w-2 bg-white/35'"
        />
      </div>
    </header>

    <!-- Collapsible Editorial Package Info (desktop >=768px open by default, auto width/height up to center) -->
    <aside
      data-info-panel
      aria-label="Таңдалған пакет ақпараты"
      class="absolute inset-x-4 bottom-24 z-20 max-h-[calc(100%-13.5rem)] overflow-y-auto border-l border-white/35 bg-gradient-to-r from-espresso/90 via-espresso/75 to-espresso/30 py-4 pr-4 pl-5 [scrollbar-width:none] sm:bottom-32 sm:max-h-[calc(100%-15.5rem)] md:inset-x-auto md:top-1/2 md:bottom-auto md:left-10 md:h-auto md:max-h-[calc(100%-11rem)] md:w-auto md:min-w-[320px] md:max-w-[calc(50%-2.5rem)] md:-translate-y-1/2 md:from-espresso/70 md:via-espresso/40 md:to-transparent md:py-5 md:pr-6 md:pl-6 md:backdrop-blur-sm lg:left-14 lg:max-w-[calc(50%-3.5rem)] [&::-webkit-scrollbar]:hidden"
      :class="infoPanelVisibilityClass"
    >
      <div class="flex items-start justify-between gap-4">
        <Transition
          mode="out-in"
          enter-active-class="transition duration-200 ease-out"
          enter-from-class="opacity-0 translate-y-1"
          enter-to-class="opacity-100 translate-y-0"
          leave-active-class="transition duration-150 ease-in"
          leave-from-class="opacity-100 translate-y-0"
          leave-to-class="opacity-0 -translate-y-1"
        >
          <div :key="selectedTariff.id" class="min-w-0">
            <p class="flex items-center gap-2 text-[10px] font-medium tracking-[0.22em] text-white/70 uppercase [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]">
              <span>{{ selectedTariff.duration }}</span>
              <span aria-hidden="true" class="text-white/35">/</span>
              <span>{{ selectedTariff.guests }}</span>
            </p>
            <h3 class="font-display mt-1.5 text-2xl leading-tight font-normal tracking-wide text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.9)] sm:text-[28px]">
              {{ selectedTariff.label }}
            </h3>
            <p class="mt-1 flex items-baseline gap-2 text-sm font-semibold tracking-[0.08em] text-gold-bright tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]">
              <span>{{ formatTenge(effectiveTariffPrice) }}</span>
              <span
                v-if="effectiveTariffPrice !== selectedTariff.price"
                class="text-[11px] font-normal text-white/45 line-through"
              >
                {{ formatTenge(selectedTariff.price) }}
              </span>
            </p>
          </div>
        </Transition>

        <button
          type="button"
          aria-label="Пакет ақпаратын жабу"
          class="mt-0.5 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center text-white/65 transition hover:text-white"
          @click="infoOpenOverride = false"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <Transition
        mode="out-in"
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-1"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-1"
      >
        <ul
          :key="selectedTariff.id"
          class="mt-4 space-y-2.5 text-xs leading-relaxed font-light tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.9)] sm:text-[13px]"
        >
          <li
            v-for="feature in selectedTariff.features"
            :key="feature.id"
          >
            <button
              type="button"
              role="checkbox"
              :aria-checked="isFeatureChecked(feature)"
              :disabled="feature.required"
              :title="feature.required ? 'Міндетті базалық қызмет' : undefined"
              class="group flex w-full items-start gap-2.5 text-left transition-opacity duration-200"
              :class="
                feature.required
                  ? 'cursor-default text-white/85'
                  : isFeatureChecked(feature)
                    ? 'cursor-pointer text-white/95'
                    : 'cursor-pointer text-white/55 hover:text-white/80'
              "
              @click="toggleFeature(feature)"
            >
              <span
                aria-hidden="true"
                class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-[border-color,background-color,color] duration-200"
                :class="
                  feature.required
                    ? 'border-white/30 bg-white/12 text-white/65'
                    : isFeatureChecked(feature)
                      ? 'border-gold bg-terracotta/30 text-gold-bright'
                      : 'border-white/35 bg-white/5 text-transparent group-hover:border-white/60'
                "
              >
                <svg
                  v-if="isFeatureChecked(feature)"
                  class="h-3 w-3"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                </svg>
              </span>

              <span class="min-w-0 flex-1">
                <span>{{ feature.label }}</span>
                <span
                  v-if="!feature.required && feature.priceDelta > 0"
                  class="ml-1.5 text-[11px] font-medium whitespace-nowrap text-gold/90 tabular-nums"
                >
                  (+{{ formatTenge(feature.priceDelta) }})
                </span>
              </span>

              <svg
                v-if="feature.required"
                aria-hidden="true"
                class="mt-0.5 h-3 w-3 shrink-0 text-white/35"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
              >
                <rect x="5" y="11" width="14" height="10" rx="2" />
                <path stroke-linecap="round" d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </button>
          </li>
        </ul>
      </Transition>
    </aside>

    <!-- Minimal Left-Edge Re-open Trigger (echoes Section 1 architectural dash style) -->
    <button
      type="button"
      data-info-panel
      aria-label="Пакет бағасы мен ақпаратын ашу"
      class="group absolute bottom-24 left-0 z-20 cursor-pointer items-center gap-3 py-2 pr-4 text-xs font-medium tracking-[0.14em] text-white/90 uppercase [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.75)] transition hover:text-white sm:bottom-28 md:top-1/2 md:bottom-auto md:-translate-y-1/2"
      :class="infoTriggerVisibilityClass"
      @click="infoOpenOverride = true"
    >
      <span
        aria-hidden="true"
        class="h-px w-8 bg-white/75 transition-[width,background-color] duration-300 group-hover:w-12 group-hover:bg-gold"
      />
      <span>Бағасы</span>
    </button>

    <!-- Dynamic tariff capsules for the selected audience group -->
    <div class="absolute inset-x-0 bottom-3 z-10 sm:bottom-5">
      <div
        role="tablist"
        :aria-label="`${selectedPackage.label} пакеттері`"
        class="flex items-center gap-2 overflow-x-auto px-4 py-5 [scrollbar-width:none] sm:gap-2.5 sm:px-8 md:flex-wrap md:justify-center md:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        <button
          v-for="tariff in selectedPackage.tariffs"
          :key="tariff.id"
          type="button"
          role="tab"
          :aria-selected="selectedTariff.id === tariff.id"
          class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] tracking-wide backdrop-blur-md transition-[border-color,background-color,box-shadow,color,scale] duration-300 active:scale-[0.97] sm:gap-2 sm:px-4 sm:py-2 sm:text-xs"
          :class="
            selectedTariff.id === tariff.id
              ? 'border-gold/85 bg-espresso-soft/80 text-white shadow-[0_0_22px_rgba(224,169,116,0.28),inset_0_1px_0_rgba(255,226,188,0.2)]'
              : 'border-white/25 bg-espresso-soft/45 text-white/85 hover:border-gold/45 hover:bg-espresso-soft/65 hover:text-white'
          "
          @click="selectTariff(tariff.id)"
        >
          <span
            aria-hidden="true"
            class="h-1.5 w-1.5 rounded-full transition-[scale,background-color,box-shadow] duration-300"
            :class="
              selectedTariff.id === tariff.id
                ? 'scale-110 bg-gold-bright shadow-[0_0_8px_rgba(242,174,102,0.7)]'
                : 'bg-white/40'
            "
          />
          <span class="font-medium">{{ tariff.label }}</span>
        </button>
      </div>
    </div>
  </section>
</template>
