<script setup lang="ts">
const { config: siteConfig } = useSiteConfig()

const WHY_MEDIA_ID = 'why-section-audio'
const WAVEFORM_BARS = [32, 60, 44, 88, 68, 96, 54, 78, 42, 84, 58, 36] as const

const { register, activate, deactivate } = useMediaController()

const sectionRef = ref<HTMLElement | null>(null)
const isVisible = ref(false)
const isPlaying = ref(false)
const audioProgress = ref(0)
const audioElapsedLabel = ref('0:00')
const audioDurationLabel = ref<string>(siteConfig.value.whyUs.audioDuration)

let observer: IntersectionObserver | null = null
let audioEl: HTMLAudioElement | null = null
let unregisterMedia: (() => void) | null = null
let playbackToken = 0

const activePillarIndex = computed(() => {
  if (!isPlaying.value) return -1
  return Math.min(
    siteConfig.value.whyUs.pillars.length - 1,
    Math.floor(audioProgress.value * siteConfig.value.whyUs.pillars.length),
  )
})

watch(
  () => siteConfig.value.whyUs.audioDuration,
  (nextDuration) => {
    if (!audioEl || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) {
      audioDurationLabel.value = nextDuration
    }
  },
)

watch(
  () => siteConfig.value.whyUs.audio,
  (nextSrc) => {
    if (!audioEl) return
    stopAndDeactivate()
    audioDurationLabel.value = siteConfig.value.whyUs.audioDuration
    audioEl.src = nextSrc
    audioEl.load()
  },
)

function formatSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function stopAudioOnly() {
  playbackToken += 1
  if (audioEl) {
    audioEl.pause()
    if (audioEl.readyState > 0) audioEl.currentTime = 0
  }
  isPlaying.value = false
  audioProgress.value = 0
  audioElapsedLabel.value = '0:00'
}

function stopAndDeactivate() {
  stopAudioOnly()
  deactivate(WHY_MEDIA_ID)
}

async function toggleAudio() {
  if (isPlaying.value) {
    stopAndDeactivate()
    return
  }

  if (!audioEl) {
    audioEl = new Audio()
    audioEl.preload = 'none'
    audioEl.src = siteConfig.value.whyUs.audio
    audioEl.onloadedmetadata = () => {
      if (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioDurationLabel.value = formatSeconds(audioEl.duration)
      }
    }
    audioEl.ontimeupdate = () => {
      if (!audioEl || !isPlaying.value || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) {
        return
      }
      audioProgress.value = Math.min(1, audioEl.currentTime / audioEl.duration)
      audioElapsedLabel.value = formatSeconds(audioEl.currentTime)
    }
    audioEl.onended = () => {
      if (isPlaying.value) stopAndDeactivate()
    }
    audioEl.onerror = () => {
      if (isPlaying.value) stopAndDeactivate()
    }
  }

  const audio = audioEl
  const token = ++playbackToken
  isPlaying.value = true
  activate(WHY_MEDIA_ID)

  try {
    await audio.play()
    if (token !== playbackToken) {
      audio.pause()
    }
  } catch {
    if (token === playbackToken) {
      stopAndDeactivate()
    }
  }
}

onMounted(() => {
  unregisterMedia = register(WHY_MEDIA_ID, stopAudioOnly)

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
    { threshold: 0.12 },
  )

  observer.observe(sectionRef.value)
})

onBeforeUnmount(() => {
  stopAudioOnly()
  unregisterMedia?.()
  unregisterMedia = null
  if (audioEl) {
    audioEl.onloadedmetadata = null
    audioEl.ontimeupdate = null
    audioEl.onended = null
    audioEl.onerror = null
    audioEl.src = ''
    audioEl = null
  }
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <section
    id="why-us"
    ref="sectionRef"
    aria-labelledby="why-us-heading"
    class="relative z-0 overflow-hidden border-t border-white/10 bg-espresso py-14 text-ivory sm:py-18"
  >
    <!-- Subtle sunlit pottery shelves texture -->
    <img
      :src="siteConfig.whyUs.background"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-26"
    >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-gradient-to-b from-espresso via-espresso/72 to-espresso"
    />

    <div class="relative z-10 mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
      <!-- Editorial Section Header + Minimal Audio Guide Capsule -->
      <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="max-w-2xl">
          <div class="flex items-center gap-3">
            <span aria-hidden="true" class="h-px w-8 bg-gold/80" />
            <p class="text-[11px] font-medium tracking-[0.26em] text-gold uppercase">
              {{ siteConfig.whyUs.eyebrow }}
            </p>
          </div>

          <h2
            id="why-us-heading"
            class="font-display mt-2.5 text-2xl leading-tight font-normal tracking-wide text-ivory sm:text-3xl lg:text-[34px]"
          >
            {{ siteConfig.whyUs.heading }}
          </h2>
        </div>

        <!-- Minimalist Dark Glass Audio Player Pill -->
        <button
          type="button"
          :aria-pressed="isPlaying"
          :aria-label="isPlaying ? 'Бөлім аудиосын тоқтату' : 'Осы бөлімді аудиомен тыңдау'"
          class="group inline-flex w-fit shrink-0 cursor-pointer items-center gap-3 rounded-full border px-3.5 py-2 text-left backdrop-blur-md transition-[border-color,background-color,box-shadow] duration-200"
          :class="
            isPlaying
              ? 'border-gold/70 bg-[#261913]/85 shadow-[0_0_24px_rgba(224,169,116,0.25)]'
              : 'border-white/16 bg-[#1E140F]/65 hover:border-gold/45 hover:bg-[#241812]/80'
          "
          @click="toggleAudio"
        >
          <span
            aria-hidden="true"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[border-color,background-color,color] duration-200"
            :class="
              isPlaying
                ? 'border-gold-bright bg-gold-bright/20 text-gold-bright'
                : 'border-gold/60 bg-gold/10 text-gold group-hover:bg-gold/20'
            "
          >
            <svg v-if="!isPlaying" class="ml-0.5 h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7L8 5Z" />
            </svg>
            <svg v-else class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 5h4v14H6V5Zm8 0h4v14h-4V5Z" />
            </svg>
          </span>

          <span class="min-w-0">
            <span class="block text-xs leading-tight font-medium text-white">
              {{ isPlaying ? 'Тыңдалуда' : 'Аудиомен тыңдау' }}
            </span>
            <span class="mt-0.5 block text-[10px] leading-tight text-ivory-muted tabular-nums">
              {{ isPlaying ? `${audioElapsedLabel} / ${audioDurationLabel}` : audioDurationLabel }}
            </span>
          </span>

          <span aria-hidden="true" class="ml-1 flex h-5 items-center gap-[2.5px] pr-1">
            <span
              v-for="(barHeight, barIdx) in WAVEFORM_BARS"
              :key="barIdx"
              class="w-[2px] origin-center rounded-full transition-colors duration-200"
              :class="
                isPlaying
                  ? barIdx / WAVEFORM_BARS.length <= audioProgress
                    ? 'soundbar-active bg-gold-bright'
                    : 'soundbar-active bg-ivory/45'
                  : 'bg-gold/55 group-hover:bg-gold/85'
              "
              :style="{
                height: `${barHeight}%`,
                animationDelay: `${(barIdx % 5) * 95}ms`,
              }"
            />
          </span>
        </button>
      </header>

      <!-- 3x2 Architectural Dark Glass Grid -->
      <div class="mt-7 grid grid-cols-1 gap-3.5 sm:mt-9 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        <div
          v-for="(pillar, idx) in siteConfig.whyUs.pillars"
          :key="pillar.id"
          :style="{ transitionDelay: `${idx * 70}ms` }"
          class="transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          :class="isVisible ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'"
        >
          <article
            class="group relative flex h-full flex-col overflow-hidden rounded-[20px] border p-5 transition-[border-color,background-color,box-shadow] duration-300 hover:border-gold/45 hover:bg-[#241812]/72 hover:shadow-[0_22px_54px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,226,188,0.2)] sm:p-5.5 md:backdrop-blur-md"
            :class="
              idx === activePillarIndex
                ? 'border-gold/65 bg-[#261913]/92 shadow-[0_0_26px_rgba(224,169,116,0.22),inset_0_1px_0_rgba(255,226,188,0.22)] md:bg-[#261913]/78'
                : 'border-white/14 bg-[#1E140F]/86 shadow-[0_18px_46px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,220,180,0.12)] md:bg-[#1E140F]/62'
            "
          >
            <!-- Top champagne-gold specular sheen -->
            <span
              aria-hidden="true"
              class="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100"
            />

            <!-- Editorial Numeral + Fine-Line Icon -->
            <div class="flex items-center justify-between gap-4">
              <span class="font-display text-xl leading-none font-normal tracking-[0.14em] text-gold/85 tabular-nums">
                {{ pillar.number }}
              </span>

              <span
                aria-hidden="true"
                class="flex h-8 w-8 items-center justify-center text-gold/75 transition-colors duration-300 group-hover:text-gold-bright"
              >
                <!-- 01: Clay vessel on wheel -->
                <svg
                  v-if="pillar.icon === 'clay'"
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M9 5h6l-.9 2.4c1.7 1.3 2.7 3.3 2.7 5.6 0 2.5-1.9 4-4.8 4s-4.8-1.5-4.8-4c0-2.3 1-4.3 2.7-5.6L9 5Z" />
                  <ellipse cx="12" cy="19" rx="7.5" ry="2" />
                </svg>

                <!-- 02: Master artisan craft -->
                <svg
                  v-else-if="pillar.icon === 'master'"
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="10" cy="7.5" r="3" />
                  <path d="M4.5 19.5c0-3.2 2.4-5.5 5.5-5.5s5.5 2.3 5.5 5.5" />
                  <path d="M18.5 5v4M16.5 7h4" />
                  <path d="M17.5 13l2.5 2.5" />
                </svg>

                <!-- 03: Durable ceramic mug -->
                <svg
                  v-else-if="pillar.icon === 'mug'"
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M5 9h10.5v5.8a4.7 4.7 0 0 1-4.7 4.7H9.7A4.7 4.7 0 0 1 5 14.8V9Z" />
                  <path d="M15.5 10.5h2a2.5 2.5 0 0 1 0 5h-2" />
                  <path d="M8.5 6c0-1 .7-1.6.7-2.5M12 6c0-1 .7-1.6.7-2.5" />
                </svg>

                <!-- 04: Studio apron -->
                <svg
                  v-else-if="pillar.icon === 'apron'"
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M9.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5" />
                  <path d="M8 7h8l1.2 4.5 1.3 8.5H5.5l1.3-8.5L8 7Z" />
                  <path d="M9.5 14h5v2.5a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V14Z" />
                </svg>

                <!-- 05: Live emotion / warmth -->
                <svg
                  v-else-if="pillar.icon === 'emotion'"
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M12 19.5s-6.5-4.1-6.5-8.7a3.8 3.8 0 0 1 6.5-2.6 3.8 3.8 0 0 1 6.5 2.6c0 4.6-6.5 8.7-6.5 8.7Z" />
                  <path d="M12 3.5v1.5M5.5 5.5l1 1M18.5 5.5l-1 1" />
                </svg>

                <!-- 06: Boutique gift box -->
                <svg
                  v-else
                  class="h-6 w-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <rect x="4" y="9" width="16" height="3.5" rx="1" />
                  <path d="M5.5 12.5h13V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19v-6.5Z" />
                  <path d="M12 9v11.5" />
                  <path d="M12 9H9.2a2 2 0 1 1 2-2V9Zm0 0h2.8a2 2 0 1 0-2-2V9Z" />
                </svg>
              </span>
            </div>

            <span
              aria-hidden="true"
              class="mt-3.5 h-px w-8 bg-white/15 transition-[width,background-color] duration-300 group-hover:w-12 group-hover:bg-gold/75"
            />

            <h3 class="mt-3 text-[15px] leading-snug font-semibold tracking-wide text-white sm:text-base">
              {{ pillar.title }}
            </h3>

            <p class="mt-1.5 text-xs leading-relaxed font-light text-ivory-muted sm:text-[13px]">
              {{ pillar.description }}
            </p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

