<script setup lang="ts">
import type {
  GalleryClusterLayout,
  GalleryTileSpan,
} from '~/data/siteConfig'

const { config: siteConfig } = useSiteConfig()

const CLUSTER_LAYOUT_CLASSES: Record<GalleryClusterLayout, string> = {
  'portrait-left': 'w-[420px] grid-cols-[1.15fr_1fr] grid-rows-2 sm:w-[540px] lg:w-[660px]',
  'wide-top': 'w-[380px] grid-cols-2 grid-rows-[1.2fr_1fr] sm:w-[490px] lg:w-[600px]',
  'portrait-right': 'w-[420px] grid-cols-[1fr_1.15fr] grid-rows-2 sm:w-[540px] lg:w-[660px]',
  'portrait-wide-right': 'w-[440px] grid-cols-[1.05fr_1.35fr] grid-rows-[1fr_1.15fr] sm:w-[560px] lg:w-[680px]',
}

const TILE_SPAN_CLASSES: Record<GalleryTileSpan, string> = {
  'row-2': 'row-span-2',
  'col-2': 'col-span-2',
}

const SEAM_PX = 2
const AUTO_SCROLL_SPEED_PX_PER_SEC = 28
const TOUCH_RESUME_DELAY_MS = 1200

const sectionRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const firstSetRef = ref<HTMLElement | null>(null)
const hasEnteredView = ref(false)
const isDragging = ref(false)

let observer: IntersectionObserver | null = null
let videoObserver: IntersectionObserver | null = null
let resizeObserver: ResizeObserver | null = null
let rafId: number | null = null
let touchResumeTimer: ReturnType<typeof setTimeout> | null = null
const visibleVideos = new Set<HTMLVideoElement>()

let isInView = false
let isHovered = false
let isTouching = false
let reducedMotion = false
let lastFrameTime = 0
let virtualScroll = 0
let cachedLoopWidth = 0

let activePointerId: number | null = null
let dragStartX = 0
let dragStartScroll = 0

function setFirstSetRef(el: Element | ComponentPublicInstance | null, copyIndex: number) {
  if (copyIndex === 1) {
    firstSetRef.value = el instanceof HTMLElement ? el : null
  }
}

function syncVideoElement(video: HTMLVideoElement) {
  const canPlay = isInView && !reducedMotion && (!videoObserver || visibleVideos.has(video))
  if (!canPlay) {
    if (!video.paused) video.pause()
    return
  }
  if (video.paused) {
    video.play().catch(() => {})
  }
}

function syncGalleryVideos() {
  const videos = sectionRef.value?.querySelectorAll('video')
  if (!videos) return
  videos.forEach(syncVideoElement)
}

function updateLoopWidth() {
  cachedLoopWidth = firstSetRef.value ? firstSetRef.value.offsetWidth + SEAM_PX : 0
}

function getLoopWidth(): number {
  return cachedLoopWidth
}

function wrapScroll(value: number, loopWidth: number): number {
  if (loopWidth <= 0) return Math.max(0, value)
  let wrapped = value % loopWidth
  if (wrapped < 0) wrapped += loopWidth
  return wrapped
}

function stopLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  lastFrameTime = 0
}

function shouldAutoGlide(): boolean {
  return (
    siteConfig.value.galleryClusters.length > 0 &&
    isInView &&
    !reducedMotion &&
    !isHovered &&
    !isDragging.value &&
    !isTouching
  )
}

function tick(now: number) {
  if (!shouldAutoGlide()) {
    stopLoop()
    return
  }

  const track = trackRef.value
  const loopWidth = getLoopWidth()
  if (track && loopWidth > 0) {
    if (lastFrameTime === 0) {
      lastFrameTime = now
      virtualScroll = track.scrollLeft
    }

    const dtSec = Math.min(now - lastFrameTime, 50) / 1000
    lastFrameTime = now

    virtualScroll = wrapScroll(virtualScroll + AUTO_SCROLL_SPEED_PX_PER_SEC * dtSec, loopWidth)
    track.scrollLeft = virtualScroll
  }

  rafId = requestAnimationFrame(tick)
}

function startLoopIfAllowed() {
  if (rafId === null && shouldAutoGlide()) {
    lastFrameTime = 0
    rafId = requestAnimationFrame(tick)
  }
}

function onPointerDown(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return
  const track = trackRef.value
  if (!track) return

  activePointerId = event.pointerId
  isDragging.value = true
  dragStartX = event.clientX
  dragStartScroll = track.scrollLeft
  virtualScroll = track.scrollLeft
  stopLoop()
  track.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (!isDragging.value || event.pointerId !== activePointerId) return
  const track = trackRef.value
  if (!track) return

  const loopWidth = getLoopWidth()
  const next = wrapScroll(dragStartScroll - (event.clientX - dragStartX), loopWidth)
  virtualScroll = next
  track.scrollLeft = next
}

function endDrag(event?: PointerEvent) {
  if (!isDragging.value) return
  if (event && event.pointerId !== activePointerId) return
  const track = trackRef.value
  if (track && activePointerId !== null && track.hasPointerCapture(activePointerId)) {
    track.releasePointerCapture(activePointerId)
  }
  activePointerId = null
  isDragging.value = false
  startLoopIfAllowed()
}

function onPointerEnter(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  isHovered = true
  stopLoop()
}

function onPointerLeave(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  isHovered = false
  if (!isDragging.value) startLoopIfAllowed()
}

function scheduleTouchResume() {
  if (touchResumeTimer) clearTimeout(touchResumeTimer)
  touchResumeTimer = setTimeout(() => {
    isTouching = false
    touchResumeTimer = null
    if (trackRef.value) virtualScroll = trackRef.value.scrollLeft
    startLoopIfAllowed()
  }, TOUCH_RESUME_DELAY_MS)
}

function onTouchStart() {
  isTouching = true
  if (touchResumeTimer) {
    clearTimeout(touchResumeTimer)
    touchResumeTimer = null
  }
  stopLoop()
}

function onTouchEnd(event: TouchEvent) {
  if (event.touches.length > 0) return
  scheduleTouchResume()
}

function onScroll() {
  if (isDragging.value) return
  if (isTouching && touchResumeTimer !== null) {
    scheduleTouchResume()
  }
  const track = trackRef.value
  if (!track) return

  const loopWidth = getLoopWidth()
  if (loopWidth > 0 && track.scrollLeft >= loopWidth) {
    const wrapped = wrapScroll(track.scrollLeft, loopWidth)
    virtualScroll = wrapped
    track.scrollLeft = wrapped
    return
  }

  if (rafId === null || Math.abs(track.scrollLeft - virtualScroll) > 1.5) {
    virtualScroll = track.scrollLeft
  }
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  updateLoopWidth()

  if ('ResizeObserver' in window && firstSetRef.value) {
    resizeObserver = new ResizeObserver(updateLoopWidth)
    resizeObserver.observe(firstSetRef.value)
  }

  if (!('IntersectionObserver' in window) || !sectionRef.value) {
    hasEnteredView.value = true
    isInView = true
    startLoopIfAllowed()
    nextTick(syncGalleryVideos)
    return
  }

  if (trackRef.value) {
    videoObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const video = entry.target as HTMLVideoElement
          if (entry.isIntersecting) {
            visibleVideos.add(video)
          } else {
            visibleVideos.delete(video)
          }
          syncVideoElement(video)
        }
      },
      { root: trackRef.value, rootMargin: '0px 240px', threshold: 0.01 },
    )

    sectionRef.value.querySelectorAll('video').forEach((video) => {
      videoObserver?.observe(video)
    })
  }

  observer = new IntersectionObserver(
    (entries) => {
      isInView = entries.some((entry) => entry.isIntersecting)
      if (isInView) {
        hasEnteredView.value = true
        startLoopIfAllowed()
        nextTick(syncGalleryVideos)
      } else {
        stopLoop()
        syncGalleryVideos()
      }
    },
    { rootMargin: '120px 0px', threshold: 0.05 },
  )

  observer.observe(sectionRef.value)
})

onBeforeUnmount(() => {
  stopLoop()
  isInView = false
  syncGalleryVideos()
  observer?.disconnect()
  observer = null
  videoObserver?.disconnect()
  videoObserver = null
  visibleVideos.clear()
  resizeObserver?.disconnect()
  resizeObserver = null
  if (touchResumeTimer) {
    clearTimeout(touchResumeTimer)
    touchResumeTimer = null
  }
})
</script>

<template>
  <section
    v-if="siteConfig.galleryClusters.length > 0"
    id="gallery"
    ref="sectionRef"
    aria-label="Галерея"
    class="relative z-0 overflow-hidden border-t border-white/10 bg-espresso py-10 select-none sm:py-14"
  >
    <!-- Soft warm ambient light to ease the visual transition into the mosaic -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 h-44"
      style="background: radial-gradient(ellipse 60% 100% at 50% 0%, rgba(224, 169, 116, 0.11), transparent 75%)"
    />

    <div
      ref="trackRef"
      class="overflow-x-auto border-y border-white/10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="endDrag"
      @pointercancel="endDrag"
      @lostpointercapture="endDrag"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
      @touchcancel.passive="onTouchEnd"
      @scroll.passive="onScroll"
    >
      <div class="flex w-max gap-[2px] bg-espresso">
        <!-- Primary 12-tile mosaic set + seamless visual loop duplicate -->
        <div
          v-for="copyIndex in 2"
          :key="copyIndex"
          :ref="(el) => setFirstSetRef(el, copyIndex)"
          :aria-hidden="copyIndex === 2 ? 'true' : undefined"
          class="flex shrink-0 gap-[2px]"
        >
          <div
            v-for="cluster in siteConfig.galleryClusters"
            :key="`${cluster.id}-${copyIndex}`"
            class="grid h-[420px] shrink-0 gap-[2px] sm:h-[520px] lg:h-[600px]"
            :class="CLUSTER_LAYOUT_CLASSES[cluster.layout]"
          >
            <figure
              v-for="tile in cluster.tiles"
              :key="`${tile.id}-${copyIndex}`"
              class="relative m-0 overflow-hidden bg-espresso-soft"
              :class="tile.span ? TILE_SPAN_CLASSES[tile.span] : ''"
            >
              <video
                v-if="tile.video"
                :src="hasEnteredView ? tile.video : undefined"
                :poster="tile.image"
                :aria-label="copyIndex === 1 ? tile.alt : undefined"
                muted
                loop
                playsinline
                preload="none"
                class="h-full w-full object-cover"
                @loadeddata="syncVideoElement($event.currentTarget as HTMLVideoElement)"
              />
              <img
                v-else
                :src="tile.image"
                :alt="copyIndex === 1 ? tile.alt : ''"
                loading="lazy"
                decoding="async"
                draggable="false"
                class="h-full w-full object-cover"
              >
            </figure>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
