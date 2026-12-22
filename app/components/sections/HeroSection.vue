<script setup lang="ts">
import type { HeroRoomId } from '~/data/siteConfig'

const { config: siteConfig } = useSiteConfig()

const StudioTourModal = defineAsyncComponent(
  () => import('~/components/hero/StudioTourModal.vue'),
)

const ASMR_MEDIA_ID = 'hero-asmr'
const heroMedia = computed(() => siteConfig.value.media.hero)

const { register, activate, deactivate, isActive } = useMediaController()

const sectionRef = ref<HTMLElement | null>(null)
const videoRef = ref<HTMLVideoElement | null>(null)
const asmrAudioRef = ref<HTMLAudioElement | null>(null)

const isTourOpen = ref(false)
const isMobileMenuOpen = ref(false)
const activeRoomId = ref<HeroRoomId>(siteConfig.value.heroRooms[0].id)

const activeRoom = computed(
  () => siteConfig.value.heroRooms.find((room) => room.id === activeRoomId.value) ?? siteConfig.value.heroRooms[0],
)

const isAsmrPlaying = computed(() => isActive(ASMR_MEDIA_ID))

const soundBars = [
  { heightClass: 'h-2', delay: '0ms' },
  { heightClass: 'h-3.5', delay: '140ms' },
  { heightClass: 'h-4', delay: '260ms' },
  { heightClass: 'h-3', delay: '90ms' },
  { heightClass: 'h-2', delay: '200ms' },
] as const

let unregisterMedia: (() => void) | null = null
let observer: IntersectionObserver | null = null
let isHeroInView = true

function stopAsmrElement() {
  asmrAudioRef.value?.pause()
}

async function toggleAsmr() {
  if (isAsmrPlaying.value) {
    stopAsmrElement()
    deactivate(ASMR_MEDIA_ID)
    return
  }

  const audio = asmrAudioRef.value
  if (!audio) return

  activate(ASMR_MEDIA_ID)
  try {
    await audio.play()
  } catch {
    deactivate(ASMR_MEDIA_ID)
  }
}

function syncHeroVideo(target?: HTMLVideoElement | null) {
  const video = target ?? videoRef.value
  if (!video) return
  if (!isHeroInView || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.pause()
  } else if (video.paused) {
    video.play().catch(() => {})
  }
}

function selectRoom(id: HeroRoomId) {
  isMobileMenuOpen.value = false
  activeRoomId.value = id
}

function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') isMobileMenuOpen.value = false
}

onMounted(() => {
  unregisterMedia = register(ASMR_MEDIA_ID, stopAsmrElement)
  window.addEventListener('keydown', onEscape)

  if ('IntersectionObserver' in window && sectionRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        isHeroInView = entries.some((entry) => entry.isIntersecting)
        syncHeroVideo()
      },
      { threshold: 0.05 },
    )
    observer.observe(sectionRef.value)
  }

  if (videoRef.value && videoRef.value.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    syncHeroVideo(videoRef.value)
  }
})

onBeforeUnmount(() => {
  unregisterMedia?.()
  stopAsmrElement()
  window.removeEventListener('keydown', onEscape)
  observer?.disconnect()
  observer = null
  videoRef.value?.pause()
})
</script>

<template>
  <section
    id="workshop"
    ref="sectionRef"
    class="relative h-svh min-h-[640px] w-full overflow-hidden bg-espresso text-ivory select-none"
  >
    <!-- Full-bleed background video (crossfades smoothly when switching rooms) -->
    <Transition
      enter-active-class="transition-opacity duration-500 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-500 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <video
        :key="activeRoom.id"
        ref="videoRef"
        :src="activeRoom.video"
        :poster="activeRoom.id === siteConfig.heroRooms[0].id ? heroMedia.poster : undefined"
        autoplay
        muted
        loop
        playsinline
        preload="metadata"
        class="absolute inset-0 h-full w-full object-cover"
        @loadeddata="syncHeroVideo($event.currentTarget as HTMLVideoElement)"
      />
    </Transition>

    <!-- Architectural vertical grid lines (Desktop >= 768px only) -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-[var(--grid-left)] z-10 hidden w-px bg-[var(--grid-line)] md:block"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-y-0 left-[var(--grid-right)] z-10 hidden w-px bg-[var(--grid-line)] md:block"
    />

    <!-- Top-left Brand Logo -->
    <a
      href="#workshop"
      class="absolute top-6 left-5 z-40 inline-flex items-center gap-2.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] transition hover:opacity-90 md:top-8 md:left-6 lg:left-8"
      @click="selectRoom(siteConfig.heroRooms[0].id)"
    >
      <svg
        aria-hidden="true"
        class="h-7 w-7 shrink-0 text-terracotta"
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M11 6h10l-1.4 3.6c2.6 2 4.4 5.2 4.4 9.2 0 4.6-2.9 7.2-8 7.2s-8-2.6-8-7.2c0-4 1.8-7.2 4.4-9.2L11 6Z"
          stroke="currentColor"
          stroke-width="1.6"
          fill="currentColor"
          fill-opacity="0.16"
        />
        <path
          d="M9.5 17.5c2.2 1.2 4.4 1.2 6.5 0s4.3-1.2 6.5 0"
          stroke="currentColor"
          stroke-width="1.3"
          stroke-linecap="round"
        />
      </svg>
      <span class="font-display text-lg font-semibold tracking-[0.22em] text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.75)] sm:text-xl">
        {{ siteConfig.brand.name }}
      </span>
    </a>

    <!-- Mobile Hamburger Button (< 768px) -->
    <button
      type="button"
      :aria-expanded="isMobileMenuOpen"
      aria-label="Мәзірді ашу"
      class="absolute top-5 right-5 z-40 flex h-10 w-10 cursor-pointer items-center justify-center text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] transition hover:opacity-80 md:hidden"
      @click="isMobileMenuOpen = !isMobileMenuOpen"
    >
      <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
        <path
          v-if="!isMobileMenuOpen"
          stroke-linecap="round"
          d="M4 8h16M8 15h12"
        />
        <path
          v-else
          stroke-linecap="round"
          d="M6 6l12 12M18 6L6 18"
        />
      </svg>
    </button>

    <!-- Mobile Minimalist Room Switcher -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <nav
        v-if="isMobileMenuOpen"
        aria-label="Шеберхана бөлмелері"
        class="fixed inset-0 z-30 flex items-center bg-espresso/60 backdrop-blur-md md:hidden"
        @click.self="isMobileMenuOpen = false"
      >
        <ul class="w-full space-y-5">
          <li v-for="room in siteConfig.heroRooms" :key="room.id">
            <button
              type="button"
              :aria-pressed="activeRoom.id === room.id"
              class="flex w-full cursor-pointer items-center gap-3 pr-6 text-left text-base tracking-wide [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.75)] transition"
              :class="activeRoom.id === room.id ? 'font-medium text-white' : 'text-white/65 hover:text-white'"
              @click="selectRoom(room.id)"
            >
              <span class="flex w-12 shrink-0 justify-end">
                <span
                  class="h-px transition-all duration-300"
                  :class="activeRoom.id === room.id ? 'w-full bg-white' : 'w-5 bg-white/40'"
                />
              </span>
              <span>{{ room.label }}</span>
            </button>
          </li>
        </ul>
      </nav>
    </Transition>

    <!-- Desktop Left Vertical Room Switcher -->
    <nav
      aria-label="Шеберхана бөлмелері"
      class="absolute top-[48%] left-0 z-20 hidden w-[var(--grid-left)] md:block"
    >
      <ul class="space-y-3.5">
        <li v-for="room in siteConfig.heroRooms" :key="room.id">
          <button
            type="button"
            :aria-pressed="activeRoom.id === room.id"
            class="group flex w-full cursor-pointer items-center gap-3 pr-3 text-left text-sm leading-snug tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)] [text-shadow:0_1px_2px_rgba(0,0,0,0.95),0_0_4px_rgba(0,0,0,0.75)] transition"
            :class="activeRoom.id === room.id ? 'font-medium text-white' : 'text-white/75 hover:text-white'"
            @click="selectRoom(room.id)"
          >
            <span class="flex w-12 shrink-0 justify-end">
              <span
                class="h-px transition-all duration-300"
                :class="
                  activeRoom.id === room.id
                    ? 'w-full bg-white'
                    : 'w-5 bg-white/45 group-hover:w-8 group-hover:bg-white/85'
                "
              />
            </span>
            <span>{{ room.label }}</span>
          </button>
        </li>
      </ul>
    </nav>

    <!-- ASMR Audio Toggle (Desktop: minimal top-right column; Mobile: bottom-left glass pill) -->
    <div
      class="absolute bottom-6 left-5 z-20 md:top-8 md:right-0 md:bottom-auto md:left-auto md:flex md:w-[calc(100%-var(--grid-right))] md:justify-center"
    >
      <button
        type="button"
        :aria-pressed="isAsmrPlaying"
        :aria-label="isAsmrPlaying ? 'Фондық ASMR дыбысын өшіру' : 'Фондық ASMR дыбысын қосу'"
        class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full transition max-md:border max-md:border-glass-border max-md:bg-[var(--glass-bg)] max-md:backdrop-blur-[var(--glass-blur)] max-md:hover:border-white/70 md:h-10 md:w-10 md:drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)]"
        :class="isAsmrPlaying ? 'max-md:border-terracotta/80 max-md:shadow-[0_0_20px_rgba(196,116,72,0.3)]' : ''"
        @click="toggleAsmr"
      >
        <span class="flex h-4 items-center gap-[3px]">
          <span
            v-for="(bar, idx) in soundBars"
            :key="idx"
            class="w-[2px] origin-center rounded-full transition-colors duration-300"
            :class="[
              bar.heightClass,
              isAsmrPlaying ? 'soundbar-active bg-terracotta' : 'bg-ivory/75',
            ]"
            :style="{ animationDelay: bar.delay }"
          />
        </span>
      </button>
    </div>

    <audio
      ref="asmrAudioRef"
      :src="heroMedia.asmrAudio"
      loop
      preload="none"
      @error="deactivate(ASMR_MEDIA_ID)"
    />

    <!-- Bottom-right Circular 360° Tour Button -->
    <div
      class="absolute right-5 bottom-6 z-20 md:right-0 md:bottom-10 md:flex md:w-[calc(100%-var(--grid-right))] md:justify-center"
    >
      <button
        type="button"
        aria-label="Шеберхана 360° турын ашу"
        class="glass-panel group flex h-14 w-14 cursor-pointer flex-col items-center justify-center rounded-full text-ivory transition hover:scale-105 hover:border-terracotta/80 hover:shadow-[0_0_24px_rgba(196,116,72,0.3)]"
        @click="isTourOpen = true"
      >
        <span class="text-xs font-semibold tracking-tight text-ivory group-hover:text-terracotta">
          360°
        </span>
        <svg
          aria-hidden="true"
          class="mt-0.5 h-3 w-7 text-ivory/70 transition group-hover:text-terracotta"
          viewBox="0 0 36 12"
          fill="none"
          stroke="currentColor"
          stroke-width="1.4"
        >
          <path
            stroke-linecap="round"
            d="M27 3.5c4.5 1 7 2.5 7 4 0 2-7.2 3.5-16 3.5S2 9.5 2 7.5c0-1.5 2.5-3 7-4"
          />
          <path stroke-linecap="round" stroke-linejoin="round" d="M23 9l3.2 1.6L24.5 12" />
        </svg>
      </button>
    </div>

    <!-- Lazy-loaded 360° Panorama Modal -->
    <StudioTourModal
      v-if="isTourOpen"
      :panorama-src="activeRoom.panorama360"
      :room-label="activeRoom.label"
      @close="isTourOpen = false"
    />
  </section>
</template>
