<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { Swiper, SwiperSlide } from 'swiper/vue'
import { A11y, EffectCoverflow, Keyboard } from 'swiper/modules'
import type { Swiper as SwiperClass } from 'swiper/types'
import 'swiper/css'
import 'swiper/css/effect-coverflow'
import type {
  AudioReviewItem,
  VideoReviewItem,
} from '~/data/siteConfig'

const { config: siteConfig } = useSiteConfig()

const REVIEWS_MEDIA_ID = 'reviews-section'
const swiperModules = [EffectCoverflow, A11y, Keyboard]

const coverflowEffect = {
  rotate: -20,
  stretch: -34,
  depth: 285,
  scale: 0.93,
  modifier: 1,
  slideShadows: false,
}

const reviews = computed(() => siteConfig.value.reviews.items)
const initialSlideIndex = computed(() => Math.max(0, Math.floor(reviews.value.length / 2) - 1))
const swiperKey = computed(() => reviews.value.map((item) => item.id).join('|'))

const { register, activate, deactivate } = useMediaController()

const activeIndex = ref(initialSlideIndex.value)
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
let isSliderDragging = false
let isSliderTransitioning = false

const hasMultipleSlides = computed(() => reviews.value.length > 1)
const isFirstSlide = computed(() => activeIndex.value <= 0)
const isLastSlide = computed(() => activeIndex.value >= reviews.value.length - 1)

watch(swiperKey, () => {
  stopReviewPlayback()
  if (reviews.value.length === 0) swiperInstance = null
  activeIndex.value = reviews.value.length === 0 ? 0 : initialSlideIndex.value
})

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
  if (swiperInstance && !swiperInstance.allowClick) return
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
  if (swiperInstance && !swiperInstance.allowClick) return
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

function sharpenActiveSlide(swiper: SwiperClass) {
  if (swiper.destroyed || isSliderDragging || isSliderTransitioning || swiper.animating) return
  if (swiper.wrapperEl) {
    swiper.wrapperEl.style.transform = `translate3d(${Math.round(swiper.translate)}px, 0px, 0px)`
  }
  const activeSlide = swiper.slides[swiper.activeIndex]
  if (!activeSlide) return
  const center = -swiper.translate + swiper.width / 2
  const slideSize = swiper.slidesSizesGrid[swiper.activeIndex] || activeSlide.offsetWidth || 1
  const slideOffset = (activeSlide as HTMLElement & { swiperSlideOffset?: number }).swiperSlideOffset ?? 0
  if (Math.abs((center - slideOffset - slideSize / 2) / slideSize) >= 0.02) return
  activeSlide.style.transform = 'none'
  activeSlide.style.transformStyle = 'flat'
}

function syncSlideDepthStyles(swiper: SwiperClass) {
  if (swiper.wrapperEl) {
    swiper.wrapperEl.style.transform = `translate3d(${Math.round(swiper.translate)}px, 0px, 0px)`
  }
  const center = -swiper.translate + swiper.width / 2
  swiper.slides.forEach((slideEl, i) => {
    const slideSize = swiper.slidesSizesGrid[i] || slideEl.offsetWidth || 1
    const slideOffset = (slideEl as HTMLElement & { swiperSlideOffset?: number }).swiperSlideOffset ?? 0
    const absP = Math.abs((center - slideOffset - slideSize / 2) / slideSize)

    if (absP >= 0.005 && slideEl.style.transformStyle === 'flat') {
      slideEl.style.transformStyle = ''
    }

    let opacity = 0
    if (absP <= 1) opacity = 1 - absP * 0.1
    else if (absP <= 2) opacity = 0.9 - (absP - 1) * 0.3
    else if (absP <= 2.65) opacity = 0.6 * (1 - (absP - 2) / 0.65)

    const scrimAlpha =
      absP <= 1
        ? absP * 0.22
        : absP <= 2
          ? 0.22 + (absP - 1) * 0.23
          : 0.45

    const shell = slideEl.querySelector<HTMLElement>('[data-depth-shell]')
    if (shell) {
      shell.style.opacity = opacity.toFixed(3)
      shell.style.pointerEvents = absP > 2.45 ? 'none' : ''
    }

    const scrim = slideEl.querySelector<HTMLElement>('[data-depth-scrim]')
    if (scrim) {
      scrim.style.backgroundColor = `rgba(28, 18, 14, ${scrimAlpha.toFixed(3)})`
    }
  })

  if (!isSliderDragging && !isSliderTransitioning && !swiper.animating) {
    sharpenActiveSlide(swiper)
  }
}

function restoreSlide3d(swiper: SwiperClass) {
  swiper.slides.forEach((slideEl) => {
    if (slideEl.style.transformStyle === 'flat') {
      slideEl.style.transformStyle = ''
    }
  })
}

function handleSliderFirstMove(swiper: SwiperClass) {
  isSliderDragging = true
  isSliderTransitioning = false
  restoreSlide3d(swiper)
}

function handleTransitionStart(swiper: SwiperClass) {
  isSliderTransitioning = true
  restoreSlide3d(swiper)
}

function handleTransitionEnd(swiper: SwiperClass) {
  isSliderTransitioning = false
  sharpenActiveSlide(swiper)
}

function handleTouchEnd(swiper: SwiperClass) {
  queueMicrotask(() => {
    if (swiper !== swiperInstance) return
    isSliderDragging = false
    sharpenActiveSlide(swiper)
  })
}

function syncSlideDepthTransition(swiper: SwiperClass, duration: number) {
  const dur = `${duration}ms`
  swiper.slides.forEach((slideEl) => {
    const shell = slideEl.querySelector<HTMLElement>('[data-depth-shell]')
    if (shell) shell.style.transitionDuration = dur
    const scrim = slideEl.querySelector<HTMLElement>('[data-depth-scrim]')
    if (scrim) scrim.style.transitionDuration = dur
  })
}

function onSwiper(instance: SwiperClass) {
  swiperInstance = instance
  activeIndex.value = instance.activeIndex
  isSliderDragging = false
  isSliderTransitioning = false
  instance.on('setTranslate', syncSlideDepthStyles)
  instance.on('setTransition', syncSlideDepthTransition)
  instance.on('sliderFirstMove', handleSliderFirstMove)
  instance.on('transitionStart', handleTransitionStart)
  instance.on('transitionEnd', handleTransitionEnd)
  instance.on('touchEnd', handleTouchEnd)
  instance.on('resize', sharpenActiveSlide)
  syncSlideDepthStyles(instance)
}

function onSlideChange(instance: SwiperClass) {
  activeIndex.value = instance.activeIndex
  const currentId = reviews.value[instance.activeIndex]?.id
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

function getCardStateClass(idx: number): string {
  const dist = Math.abs(idx - activeIndex.value)
  if (dist === 0) {
    return 'border-gold/85 bg-espresso-soft/95 shadow-[0_0_28px_rgba(224,169,116,0.3),0_26px_64px_rgba(0,0,0,0.7)]'
  }
  if (dist === 1) {
    return 'border-white/18 bg-espresso-soft/90 shadow-[0_18px_40px_rgba(0,0,0,0.5)]'
  }
  return 'border-white/12 bg-espresso-soft/85 shadow-[0_12px_28px_rgba(0,0,0,0.45)]'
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
  if (swiperInstance) {
    swiperInstance.off('setTranslate', syncSlideDepthStyles)
    swiperInstance.off('setTransition', syncSlideDepthTransition)
    swiperInstance.off('sliderFirstMove', handleSliderFirstMove)
    swiperInstance.off('transitionStart', handleTransitionStart)
    swiperInstance.off('transitionEnd', handleTransitionEnd)
    swiperInstance.off('touchEnd', handleTouchEnd)
    swiperInstance.off('resize', sharpenActiveSlide)
    swiperInstance = null
  }
  isSliderDragging = false
  isSliderTransitioning = false
})
</script>

<template>
  <section
    id="reviews"
    aria-label="Пікірлер"
    class="relative z-0 overflow-hidden border-t border-white/10 bg-espresso py-10 text-ivory sm:py-14"
  >
    <!-- Crisp moody pottery workshop shelves background -->
    <img
      :src="siteConfig.reviews.background"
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
      <!-- 5-Card 3D Perspective Carousel Stage -->
      <div
        v-if="reviews.length > 0"
        class="relative isolate mx-auto max-w-[1320px] xl:px-14"
      >
        <Swiper
          :key="swiperKey"
          :modules="swiperModules"
          effect="coverflow"
          :coverflow-effect="coverflowEffect"
          :initial-slide="initialSlideIndex"
          slides-per-view="auto"
          :centered-slides="true"
          :round-lengths="true"
          :speed="reducedMotion ? 0 : 480"
          :threshold="8"
          :long-swipes-ratio="0.25"
          :resistance-ratio="0.65"
          :prevent-clicks="true"
          :prevent-clicks-propagation="true"
          :keyboard="{ enabled: true }"
          :grab-cursor="hasMultipleSlides"
          :slide-to-clicked-slide="hasMultipleSlides"
          class="select-none py-12!"
          @swiper="onSwiper"
          @slide-change="onSlideChange"
        >
          <SwiperSlide
            v-for="(review, idx) in reviews"
            :key="review.id"
            class="w-[272px]! sm:w-[292px]! lg:w-[300px]! xl:w-[316px]!"
          >
            <div data-depth-shell class="transition-opacity ease-out">
              <article
                class="relative flex h-[520px] flex-col overflow-hidden rounded-[22px] border transition-[border-color,box-shadow] duration-300 sm:h-[565px]"
                :class="getCardStateClass(idx)"
              >
                <div
                  data-depth-scrim
                  aria-hidden="true"
                  class="pointer-events-none absolute inset-0 z-10 rounded-[22px] transition-colors ease-out"
                />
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
                      <div class="flex items-center gap-0.5 text-gold-bright" :aria-label="`${review.rating} жұлдыз`">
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
                          draggable="false"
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

                    <div class="mt-4 flex items-center gap-0.5 text-gold-bright" :aria-label="`${review.rating} жұлдыз`">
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
                        draggable="false"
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

                    <!-- WhatsApp Dark Mode glass bubble -->
                    <div class="mt-5 rounded-2xl rounded-tl-sm border border-emerald-400/20 bg-[#143528]/90 p-4 text-ivory/95 shadow-[0_12px_28px_rgba(0,0,0,0.38)]">
                      <p class="text-[13px] leading-relaxed font-normal">
                        {{ review.quote }}
                      </p>
                      <p class="mt-2.5 flex items-center justify-end gap-1 text-[10px] font-medium text-emerald-200/65">
                        <span class="tabular-nums">{{ review.time }}</span>
                        <span aria-hidden="true" class="text-sky-400">✓✓</span>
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
                  <div>
                    <div class="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#36B546] shadow-[0_0_14px_rgba(54,181,70,0.25)]"
                      >
                        <svg class="h-10 w-10 text-espresso" viewBox="0 0 24 24" fill="currentColor">
                          <circle cx="12" cy="10.2" r="4.4" />
                          <path d="M10.4 13.8h3.2L12 24Z" />
                        </svg>
                      </span>
                      <div class="min-w-0">
                        <h3 class="truncate text-[15px] font-semibold text-white">
                          2GIS <span class="text-white/45">•</span> {{ review.author }}
                        </h3>
                        <p class="mt-0.5 text-[11px] text-ivory-muted">
                          {{ review.sessionLabel }}
                        </p>
                      </div>
                    </div>

                    <div class="mt-4 flex items-center gap-2">
                      <div class="flex items-center gap-0.5 text-gold-bright" aria-label="5 жұлдыз">
                        <svg v-for="star in 5" :key="star" class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2Z" />
                        </svg>
                      </div>
                      <span class="text-xs font-semibold text-white tabular-nums">{{ review.rating }}</span>
                    </div>

                    <p class="mt-4 border-t border-white/10 pt-4 text-[13px] leading-relaxed text-ivory/90 sm:text-sm">
                      «{{ review.quote }}»
                    </p>
                  </div>

                  <p class="border-t border-white/10 pt-3 text-[11px] text-white/50">
                    {{ review.dateLabel }}
                  </p>
                </div>
              </template>
              </article>
            </div>
          </SwiperSlide>
        </Swiper>

        <!-- Prev / Next Circular Glass Arrows (sm+; mobile relies on native swipe) -->
        <button
          v-if="hasMultipleSlides"
          type="button"
          aria-label="Алдыңғы пікір"
          :disabled="isFirstSlide"
          class="absolute top-1/2 left-2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-espresso/60 text-white backdrop-blur-md transition-[border-color,background-color] duration-200 hover:border-gold hover:bg-espresso/85 disabled:pointer-events-none disabled:opacity-30 sm:flex xl:left-0"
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
          class="absolute top-1/2 right-2 z-20 hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-espresso/60 text-white backdrop-blur-md transition-[border-color,background-color] duration-200 hover:border-gold hover:bg-espresso/85 disabled:pointer-events-none disabled:opacity-30 sm:flex xl:right-0"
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
        class="mt-1 flex items-center justify-center gap-2"
      >
        <button
          v-for="(review, idx) in reviews"
          :key="review.id"
          type="button"
          :aria-label="`${idx + 1}-пікірге өту`"
          :aria-current="activeIndex === idx ? 'true' : undefined"
          class="h-2 cursor-pointer rounded-full transition-[width,background-color,box-shadow] duration-300"
          :class="
            activeIndex === idx
              ? 'w-2.5 bg-gold-bright shadow-[0_0_10px_rgba(242,174,102,0.7)]'
              : 'w-2 bg-white/30 hover:bg-white/60'
          "
          @click="goToSlide(idx)"
        />
      </div>
      <!-- Bottom 5-Card Social Proof & Trust Strip -->
      <div class="mx-auto mt-10 flex max-w-[1320px] flex-wrap items-stretch justify-center gap-3 sm:mt-12 xl:flex-nowrap">
        <component
          :is="card.href ? 'a' : 'div'"
          v-for="card in siteConfig.reviews.socialCards"
          :key="card.id"
          :href="card.href"
          :target="card.href ? '_blank' : undefined"
          :rel="card.href ? 'noopener noreferrer' : undefined"
          class="flex w-full items-center rounded-2xl border border-white/18 bg-[#2A1F1A]/86 py-3.5 shadow-[0_12px_30px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.1)] sm:w-auto md:bg-[#2A1F1A]/62 md:backdrop-blur-md"
          :class="[
            card.href
              ? 'transition-[border-color,background-color] duration-200 hover:border-white/35 hover:bg-[#342620]/75'
              : '',
            card.id === 'guests'
              ? 'flex-col justify-center px-6 text-center'
              : 'gap-3 px-4 2xl:px-5',
          ]"
        >
          <!-- Stat-Only Guests Badge -->
          <template v-if="card.id === 'guests'">
            <p class="text-xl leading-tight font-bold tracking-tight whitespace-nowrap text-white tabular-nums">
              {{ card.title }}
            </p>
            <p class="mt-0.5 text-xs whitespace-nowrap text-ivory-muted">
              {{ card.subtitle }}
            </p>
          </template>

          <!-- Social / Review Platform Card -->
          <template v-else>
            <!-- Instagram Emblem -->
            <span
              v-if="card.id === 'instagram'"
              aria-hidden="true"
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600 text-white shadow-[0_0_20px_rgba(236,72,153,0.38)]"
            >
              <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
              </svg>
            </span>

            <!-- TikTok Chromatic Emblem -->
            <span
              v-else-if="card.id === 'tiktok'"
              aria-hidden="true"
              class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-black shadow-[0_0_18px_rgba(37,244,238,0.2),0_0_18px_rgba(254,44,85,0.2)]"
            >
              <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none">
                <path
                  d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2.89-2.89c.29 0 .56.04.83.12V9.36a6.34 6.34 0 1 0 5.51 6.31V8.7a8.18 8.18 0 0 0 4.77 1.52V6.8a4.8 4.8 0 0 1-1-.11Z"
                  fill="#25F4EE"
                  transform="translate(-0.7 -0.6)"
                />
                <path
                  d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2.89-2.89c.29 0 .56.04.83.12V9.36a6.34 6.34 0 1 0 5.51 6.31V8.7a8.18 8.18 0 0 0 4.77 1.52V6.8a4.8 4.8 0 0 1-1-.11Z"
                  fill="#FE2C55"
                  transform="translate(0.7 0.6)"
                />
                <path
                  d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2.89-2.89c.29 0 .56.04.83.12V9.36a6.34 6.34 0 1 0 5.51 6.31V8.7a8.18 8.18 0 0 0 4.77 1.52V6.8a4.8 4.8 0 0 1-1-.11Z"
                  fill="#FFFFFF"
                />
              </svg>
            </span>

            <!-- 2GIS Green Circle Emblem -->
            <span
              v-else-if="card.id === '2gis'"
              aria-hidden="true"
              class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#36B546] shadow-[0_0_16px_rgba(54,181,70,0.28)]"
            >
              <svg class="h-11 w-11 text-espresso" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="10.2" r="4.4" />
                <path d="M10.4 13.8h3.2L12 24Z" />
              </svg>
            </span>

            <!-- Google Multicolor Emblem -->
            <span
              v-else
              aria-hidden="true"
              class="flex h-11 w-11 shrink-0 items-center justify-center"
            >
              <svg class="h-9 w-9" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84Z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" />
              </svg>
            </span>

            <!-- Metric Copy -->
            <div class="min-w-0">
              <p v-if="card.eyebrow" class="text-[11px] leading-tight text-ivory-muted">
                {{ card.eyebrow }}
              </p>
              <p class="flex items-center gap-1.5 text-sm leading-snug font-bold whitespace-nowrap text-white tabular-nums sm:text-[15px]">
                <span>{{ card.title }}</span>
                <svg
                  v-if="card.verified"
                  role="img"
                  aria-label="Расталған аккаунт"
                  class="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    fill="#3B9EFF"
                    d="M12 2l2.39 1.67 2.9-.3 1.24 2.65 2.65 1.24-.3 2.9L22.55 12l-1.67 2.39.3 2.9-2.65 1.24-1.24 2.65-2.9-.3L12 22.55l-2.39-1.67-2.9.3-1.24-2.65-2.65-1.24.3-2.9L1.45 12l1.67-2.39-.3-2.9 2.65-1.24 1.24-2.65 2.9.3L12 2Z"
                  />
                  <path
                    stroke="#FFFFFF"
                    stroke-width="2.2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M8.8 12.2l2.2 2.2 4.3-4.6"
                  />
                </svg>
                <svg
                  v-else-if="card.starRating"
                  aria-hidden="true"
                  class="h-4 w-4 shrink-0 text-gold-bright"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2Z" />
                </svg>
              </p>
              <p class="mt-0.5 text-[11px] leading-tight text-ivory-muted sm:whitespace-nowrap">
                {{ card.subtitle }}
              </p>
            </div>
          </template>
        </component>
      </div>
    </div>
  </section>
</template>
