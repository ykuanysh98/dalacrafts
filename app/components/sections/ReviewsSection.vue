<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { A11y, EffectCoverflow, Keyboard } from 'swiper/modules'
import type { Swiper as SwiperClass } from 'swiper/types'
import 'swiper/css'
import 'swiper/css/effect-coverflow'
import {
  SITE_CONFIG,
  type AudioReviewItem,
  type VideoReviewItem,
} from '~/data/siteConfig'

const REVIEWS_MEDIA_ID = 'reviews-section'
const swiperModules = [A11y, EffectCoverflow, Keyboard]

const coverflowOptions = {
  rotate: 8,
  stretch: -10,
  depth: 140,
  modifier: 1,
  slideShadows: false,
}

const reviews = SITE_CONFIG.reviews.items
const initialSlideIndex = Math.max(0, Math.floor(reviews.length / 2) - 1)

const { register, activate, deactivate } = useMediaController()

const activeIndex = ref(initialSlideIndex)
const reducedMotion = ref(false)
const playingReviewId = ref<string | null>(null)
const audioProgress = ref(0)
const audioElapsedLabel = ref<string | null>(null)

const videoEls = new Map<string, HTMLVideoElement>()
let swiperInstance: SwiperClass | null = null
let activeAudio: HTMLAudioElement | null = null
let activeAudioReviewId: string | null = null
let unregisterMedia: (() => void) | null = null
let playbackToken = 0

const hasMultipleSlides = reviews.length > 1
const isFirstSlide = computed(() => activeIndex.value <= 0)
const isLastSlide = computed(() => activeIndex.value >= reviews.length - 1)

function setVideoRef(id: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLVideoElement) {
    videoEls.set(id, el)
  } else {
    videoEls.delete(id)
  }
}

function formatSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function stopActiveReviewMedia() {
  playbackToken += 1
  if (playingReviewId.value) {
    const activeVideo = videoEls.get(playingReviewId.value)
    if (activeVideo && !activeVideo.paused) activeVideo.pause()
  }
  if (activeAudio) {
    activeAudio.pause()
    if (activeAudio.readyState > 0) activeAudio.currentTime = 0
  }
  activeAudioReviewId = null
  playingReviewId.value = null
  audioProgress.value = 0
  audioElapsedLabel.value = null
}

function stopReviewPlayback() {
  stopActiveReviewMedia()
  deactivate(REVIEWS_MEDIA_ID)
}

function handleVideoEvent(reviewId: string) {
  if (playingReviewId.value === reviewId) {
    stopReviewPlayback()
  }
}

async function toggleVideo(review: VideoReviewItem, slideIdx: number) {
  if (playingReviewId.value === review.id) {
    stopReviewPlayback()
    return
  }

  stopActiveReviewMedia()
  if (slideIdx !== activeIndex.value) goToSlide(slideIdx)

  const video = videoEls.get(review.id)
  if (!video) return

  const token = ++playbackToken
  playingReviewId.value = review.id
  activate(REVIEWS_MEDIA_ID)

  try {
    await video.play()
    if (token !== playbackToken) {
      video.pause()
    }
  } catch {
    if (token === playbackToken) {
      stopReviewPlayback()
    }
  }
}

async function toggleAudio(review: AudioReviewItem, slideIdx: number) {
  if (playingReviewId.value === review.id) {
    stopReviewPlayback()
    return
  }

  stopActiveReviewMedia()
  if (slideIdx !== activeIndex.value) goToSlide(slideIdx)

  if (!activeAudio) {
    activeAudio = new Audio()
    activeAudio.preload = 'none'
    activeAudio.ontimeupdate = () => {
      if (
        !activeAudio
        || !activeAudioReviewId
        || playingReviewId.value !== activeAudioReviewId
        || !activeAudio.duration
        || !Number.isFinite(activeAudio.duration)
      ) {
        return
      }
      audioProgress.value = Math.min(1, activeAudio.currentTime / activeAudio.duration)
      audioElapsedLabel.value = formatSeconds(activeAudio.currentTime)
    }
    activeAudio.onended = () => {
      if (activeAudioReviewId && playingReviewId.value === activeAudioReviewId) {
        stopReviewPlayback()
      }
    }
    activeAudio.onerror = () => {
      if (activeAudioReviewId && playingReviewId.value === activeAudioReviewId) {
        stopReviewPlayback()
      }
    }
  }

  const audio = activeAudio
  const token = ++playbackToken
  activeAudioReviewId = review.id
  audio.src = review.audio
  audioProgress.value = 0
  audioElapsedLabel.value = '0:00'
  playingReviewId.value = review.id
  activate(REVIEWS_MEDIA_ID)

  try {
    await audio.play()
    if (token !== playbackToken) {
      audio.pause()
    }
  } catch {
    if (token === playbackToken) {
      stopReviewPlayback()
    }
  }
}

function onSwiper(instance: SwiperClass) {
  swiperInstance = instance
  activeIndex.value = instance.activeIndex
}

function onSlideChange(instance: SwiperClass) {
  activeIndex.value = instance.activeIndex
  const currentId = reviews[instance.activeIndex]?.id
  if (playingReviewId.value && currentId !== playingReviewId.value) {
    stopReviewPlayback()
  }
}

function goPrev() {
  swiperInstance?.slidePrev()
}

function goNext() {
  swiperInstance?.slideNext()
}

function goToSlide(index: number) {
  swiperInstance?.slideTo(index)
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  unregisterMedia = register(REVIEWS_MEDIA_ID, stopActiveReviewMedia)
})

onBeforeUnmount(() => {
  stopActiveReviewMedia()
  unregisterMedia?.()
  unregisterMedia = null
  if (activeAudio) {
    activeAudio.ontimeupdate = null
    activeAudio.onended = null
    activeAudio.onerror = null
    activeAudio.src = ''
    activeAudio = null
  }
  videoEls.clear()
  swiperInstance = null
})
</script>

<template>
  <section
    id="reviews"
    aria-labelledby="reviews-heading"
    class="relative z-0 overflow-hidden border-t border-white/10 bg-espresso py-16 text-ivory sm:py-24"
  >
    <!-- Crisp moody pottery workshop shelves background -->
    <img
      :src="SITE_CONFIG.reviews.background"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45"
    >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-gradient-to-b from-espresso via-espresso/55 to-espresso"
    />

    <div class="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
      <!-- Minimalist Section Heading -->
      <header class="mb-10 flex flex-col items-center text-center sm:mb-12">
        <span aria-hidden="true" class="mb-3 h-px w-10 bg-terracotta/85" />
        <h2
          id="reviews-heading"
          class="font-display text-3xl font-normal tracking-wide text-ivory sm:text-4xl"
        >
          Пікірлер
        </h2>
      </header>

      <!-- 3D Coverflow Carousel Stage -->
      <div class="relative">
        <Swiper
          :modules="swiperModules"
          effect="coverflow"
          :coverflow-effect="coverflowOptions"
          :initial-slide="initialSlideIndex"
          slides-per-view="auto"
          :centered-slides="true"
          :space-between="20"
          :speed="reducedMotion ? 0 : 450"
          :keyboard="{ enabled: true }"
          :grab-cursor="hasMultipleSlides"
          :slide-to-clicked-slide="hasMultipleSlides"
          class="overflow-visible! py-4"
          @swiper="onSwiper"
          @slide-change="onSlideChange"
        >
          <SwiperSlide
            v-for="(review, idx) in reviews"
            :key="review.id"
            class="w-[290px]! sm:w-[330px]!"
          >
            <article
              class="flex h-[540px] flex-col overflow-hidden rounded-[22px] border transition-[opacity,filter,border-color,box-shadow] duration-300 sm:h-[580px]"
              :class="
                idx === activeIndex
                  ? 'border-white/40 bg-espresso-soft/95 opacity-100 shadow-[0_24px_56px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)]'
                  : 'border-white/15 bg-espresso-soft/80 opacity-65 blur-[2px] shadow-[0_14px_30px_rgba(0,0,0,0.4)]'
              "
            >
              <!-- 1. VIDEO REVIEW CARD -->
              <template v-if="review.kind === 'video'">
                <div class="relative h-[340px] w-full shrink-0 overflow-hidden bg-espresso sm:h-[375px]">
                  <video
                    :ref="(el) => setVideoRef(review.id, el)"
                    :src="review.video"
                    :poster="review.poster"
                    :aria-label="`${review.author} видео-пікірі`"
                    playsinline
                    preload="none"
                    class="h-full w-full object-cover object-top"
                    @ended="handleVideoEvent(review.id)"
                    @error="handleVideoEvent(review.id)"
                  />
                  <div
                    v-if="playingReviewId !== review.id"
                    aria-hidden="true"
                    class="pointer-events-none absolute inset-0 bg-gradient-to-t from-espresso/60 via-transparent to-black/25"
                  />
                  <span
                    class="pointer-events-none absolute top-3 right-3 rounded-full bg-espresso/70 px-2.5 py-0.5 text-[11px] font-medium text-white tabular-nums backdrop-blur-sm"
                  >
                    {{ review.duration }}
                  </span>
                  <button
                    type="button"
                    :aria-pressed="playingReviewId === review.id"
                    :aria-label="
                      playingReviewId === review.id
                        ? `${review.author} видео-пікірін кідірту`
                        : `${review.author} видео-пікірін ойнату`
                    "
                    class="absolute inset-0 flex cursor-pointer items-center justify-center"
                    @click.stop="toggleVideo(review, idx)"
                  >
                    <span
                      v-if="playingReviewId !== review.id"
                      class="flex h-14 w-14 items-center justify-center rounded-full border border-white/60 bg-espresso/45 text-white backdrop-blur-sm transition hover:scale-105 hover:border-terracotta hover:bg-espresso/70"
                    >
                      <svg class="ml-0.5 h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7L8 5Z" />
                      </svg>
                    </span>
                    <span
                      v-else
                      class="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full border border-terracotta/80 bg-espresso/75 text-white backdrop-blur-sm transition hover:bg-espresso"
                    >
                      <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 5h4v14H6V5Zm8 0h4v14h-4V5Z" />
                      </svg>
                    </span>
                  </button>
                </div>

                <div class="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 class="text-[15px] font-semibold text-white">
                      {{ review.author }} <span class="text-white/50">•</span> {{ review.age }}
                    </h3>
                    <div class="mt-1 flex items-center gap-2">
                      <div class="flex items-center gap-0.5 text-amber-400" :aria-label="`${review.rating} жұлдыз`">
                        <svg v-for="star in review.rating" :key="star" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2Z" />
                        </svg>
                      </div>
                      <span class="rounded-md bg-white/12 px-2 py-0.5 text-[10px] font-medium text-ivory/90">
                        {{ review.sessionLabel }}
                      </span>
                    </div>
                    <p class="mt-2 line-clamp-2 text-xs leading-relaxed text-ivory/85 sm:text-[13px]">
                      «{{ review.quote }}»
                    </p>
                  </div>

                  <p class="mt-2.5 flex items-center gap-2 truncate border-t border-white/10 pt-2.5 text-[11px] text-white/50">
                    <span>{{ review.instagram }}</span>
                    <span aria-hidden="true">•</span>
                    <span class="tabular-nums">{{ review.phone }}</span>
                  </p>
                </div>
              </template>

              <!-- 2. AUDIO REVIEW CARD -->
              <template v-else-if="review.kind === 'audio'">
                <div class="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div class="flex items-start justify-between gap-3">
                      <div class="flex items-center gap-3">
                        <img
                          :src="review.avatar"
                          :alt="review.author"
                          loading="lazy"
                          decoding="async"
                          class="h-12 w-12 shrink-0 rounded-full border border-white/25 object-cover"
                        >
                        <div class="min-w-0">
                          <h3 class="truncate text-[15px] font-semibold text-white">
                            {{ review.author }} <span class="text-white/50">•</span> {{ review.age }}
                          </h3>
                          <span class="mt-1 inline-block rounded-md bg-white/12 px-2 py-0.5 text-[10px] font-medium text-ivory/90">
                            {{ review.sessionLabel }}
                          </span>
                        </div>
                      </div>
                      <span class="shrink-0 text-xs font-medium text-white/70 tabular-nums">
                        {{
                          playingReviewId === review.id && audioElapsedLabel
                            ? `${audioElapsedLabel} / ${review.duration}`
                            : review.duration
                        }}
                      </span>
                    </div>

                    <div class="mt-4 flex items-center gap-0.5 text-amber-400" :aria-label="`${review.rating} жұлдыз`">
                      <svg v-for="star in review.rating" :key="star" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2Z" />
                      </svg>
                    </div>
                  </div>

                  <!-- Interactive Waveform Player -->
                  <div class="my-4 flex items-center gap-3">
                    <button
                      type="button"
                      :aria-pressed="playingReviewId === review.id"
                      :aria-label="
                        playingReviewId === review.id
                          ? `${review.author} аудио-пікірін кідірту`
                          : `${review.author} аудио-пікірін тыңдау`
                      "
                      class="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border text-white transition hover:scale-105"
                      :class="
                        playingReviewId === review.id
                          ? 'border-terracotta bg-terracotta text-white shadow-[0_0_22px_rgba(196,116,72,0.55)]'
                          : 'border-terracotta/80 bg-terracotta/15 shadow-[0_0_18px_rgba(196,116,72,0.35)] hover:bg-terracotta/30'
                      "
                      @click.stop="toggleAudio(review, idx)"
                    >
                      <svg v-if="playingReviewId !== review.id" class="ml-0.5 h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7L8 5Z" />
                      </svg>
                      <svg v-else class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 5h4v14H6V5Zm8 0h4v14h-4V5Z" />
                      </svg>
                    </button>
                    <div aria-hidden="true" class="flex h-12 flex-1 items-center gap-[3px]">
                      <span
                        v-for="(barHeight, barIdx) in review.waveform"
                        :key="barIdx"
                        class="w-[2.5px] flex-1 origin-center rounded-full transition-colors duration-200"
                        :class="
                          playingReviewId === review.id
                            ? barIdx / review.waveform.length <= audioProgress
                              ? 'soundbar-active bg-terracotta'
                              : 'soundbar-active bg-ivory/45'
                            : barIdx < 11
                              ? 'bg-ivory/85'
                              : 'bg-white/25'
                        "
                        :style="{
                          height: `${barHeight}%`,
                          animationDelay: `${(barIdx % 6) * 90}ms`,
                        }"
                      />
                    </div>
                  </div>

                  <div>
                    <p class="border-t border-white/10 pt-3.5 text-xs leading-relaxed text-ivory/85 sm:text-[13px]">
                      «{{ review.quote }}»
                    </p>
                    <p class="mt-3 flex items-center gap-2 truncate text-[11px] text-white/50">
                      <span>{{ review.instagram }}</span>
                      <span aria-hidden="true">•</span>
                      <span class="tabular-nums">{{ review.phone }}</span>
                    </p>
                  </div>
                </div>
              </template>

              <!-- 3. WHATSAPP REVIEW CARD -->
              <template v-else-if="review.kind === 'whatsapp'">
                <div class="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div class="flex items-center gap-2.5">
                      <img
                        :src="review.avatar"
                        :alt="review.author"
                        loading="lazy"
                        decoding="async"
                        class="h-8 w-8 shrink-0 rounded-full border border-white/25 object-cover"
                      >
                      <p class="truncate text-sm font-medium text-white">
                        WhatsApp <span class="text-white/45">•</span> {{ review.author }}
                      </p>
                      <span
                        aria-hidden="true"
                        class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
                      >
                        <svg class="h-2.5 w-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </span>
                    </div>

                    <!-- Authentic WhatsApp chat bubble -->
                    <div class="mt-5 rounded-2xl rounded-tl-sm bg-[#DCF8C6] p-4 text-[#1A241A] shadow-md">
                      <p class="text-[13px] leading-relaxed font-normal">
                        {{ review.quote }}
                      </p>
                      <p class="mt-2 flex items-center justify-end gap-1 text-[10px] font-medium text-emerald-900/65">
                        <span class="tabular-nums">{{ review.time }}</span>
                        <span aria-hidden="true" class="text-sky-600">✓✓</span>
                      </p>
                    </div>
                  </div>

                  <p class="mt-4 flex items-center gap-2 truncate border-t border-white/10 pt-3 text-[11px] text-white/50">
                    <span>{{ review.instagram }}</span>
                    <span aria-hidden="true">•</span>
                    <span class="tabular-nums">{{ review.phone }}</span>
                  </p>
                </div>
              </template>

              <!-- 4. 2GIS REVIEW CARD -->
              <template v-else>
                <div class="flex flex-1 flex-col justify-between p-5">
                  <div class="my-auto rounded-2xl border border-white/12 bg-espresso/45 p-5">
                    <div class="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-lime-500 text-espresso"
                      >
                        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
                        </svg>
                      </span>
                      <div class="min-w-0">
                        <h3 class="truncate text-sm font-semibold text-white">
                          2GIS <span class="text-white/45">•</span> {{ review.author }}
                        </h3>
                        <p class="text-[11px] text-ivory-muted">
                          {{ review.sessionLabel }}
                        </p>
                      </div>
                    </div>

                    <div class="mt-3 flex items-center gap-2">
                      <div class="flex items-center gap-0.5 text-amber-400" aria-label="5 жұлдыз">
                        <svg v-for="star in 5" :key="star" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2Z" />
                        </svg>
                      </div>
                      <span class="text-xs font-semibold text-white tabular-nums">{{ review.rating }}</span>
                    </div>

                    <p class="mt-3.5 text-xs leading-relaxed text-ivory/90 sm:text-[13px]">
                      «{{ review.quote }}»
                    </p>
                  </div>

                  <p class="border-t border-white/10 pt-3 text-[11px] text-white/50">
                    {{ review.dateLabel }}
                  </p>
                </div>
              </template>
            </article>
          </SwiperSlide>
        </Swiper>

        <!-- Prev / Next Circular Glass Arrows (sm+; mobile relies on native swipe) -->
        <button
          v-if="hasMultipleSlides"
          type="button"
          aria-label="Алдыңғы пікір"
          :disabled="isFirstSlide"
          class="absolute top-1/2 left-2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-espresso/60 text-white backdrop-blur-md transition hover:border-terracotta hover:bg-espresso/85 disabled:pointer-events-none disabled:opacity-30 sm:flex lg:left-4"
          @click="goPrev"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
          </svg>
        </button>

        <button
          v-if="hasMultipleSlides"
          type="button"
          aria-label="Келесі пікір"
          :disabled="isLastSlide"
          class="absolute top-1/2 right-2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-espresso/60 text-white backdrop-blur-md transition hover:border-terracotta hover:bg-espresso/85 disabled:pointer-events-none disabled:opacity-30 sm:flex lg:right-4"
          @click="goNext"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
          </svg>
        </button>
      </div>

      <!-- Pagination Dots -->
      <div
        v-if="hasMultipleSlides"
        class="mt-6 flex items-center justify-center gap-2"
      >
        <button
          v-for="(review, idx) in reviews"
          :key="review.id"
          type="button"
          :aria-label="`${idx + 1}-пікірге өту`"
          :aria-current="activeIndex === idx ? 'true' : undefined"
          class="h-2 cursor-pointer rounded-full transition-all duration-300"
          :class="
            activeIndex === idx
              ? 'w-2.5 bg-terracotta shadow-[0_0_10px_#C47448]'
              : 'w-2 bg-white/30 hover:bg-white/60'
          "
          @click="goToSlide(idx)"
        />
      </div>
      <!-- Bottom 3-Card Trust Strip (2GIS / Instagram / TikTok) -->
      <div class="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-3.5 sm:mt-12 md:grid-cols-3 md:gap-4">
        <div
          v-for="card in SITE_CONFIG.reviews.socialCards"
          :key="card.id"
          class="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-espresso-soft/65 px-4 py-3.5 backdrop-blur-md transition hover:border-white/30"
        >
          <div class="flex min-w-0 items-center gap-3">
            <!-- 2GIS Emblem -->
            <span
              v-if="card.id === '2gis'"
              aria-hidden="true"
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-lime-400 to-emerald-600 text-white"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
              </svg>
            </span>

            <!-- Instagram Emblem -->
            <span
              v-else-if="card.id === 'instagram'"
              aria-hidden="true"
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600 text-white"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </span>

            <!-- TikTok Emblem -->
            <span
              v-else
              aria-hidden="true"
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black text-white"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2.89-2.89c.29 0 .56.04.83.12V9.36a6.34 6.34 0 1 0 5.51 6.31V8.7a8.18 8.18 0 0 0 4.77 1.52V6.8a4.8 4.8 0 0 1-1-.11Z" />
              </svg>
            </span>

            <div class="min-w-0">
              <p class="truncate text-xs font-semibold text-white sm:text-[13px]">
                {{ card.title }}
              </p>
              <p class="mt-0.5 truncate text-[11px] text-ivory-muted">
                {{ card.subtitle }}
              </p>
            </div>
          </div>

          <a
            :href="card.href"
            target="_blank"
            rel="noopener noreferrer"
            class="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition"
            :class="
              card.highlight
                ? 'bg-terracotta text-white hover:bg-terracotta-deep'
                : 'border border-white/20 bg-white/10 text-ivory hover:border-white/40 hover:bg-white/16'
            "
          >
            {{ card.ctaLabel }}
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
