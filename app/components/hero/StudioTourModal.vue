<script setup lang="ts">
import type { Viewer } from '@photo-sphere-viewer/core'

const props = defineProps<{
  panoramaSrc: string
  roomLabel?: string
}>()

const emit = defineEmits<{
  close: []
}>()

const viewerContainer = ref<HTMLElement | null>(null)
const status = ref<'loading' | 'ready' | 'missing'>('loading')

let viewer: Viewer | null = null
let disposed = false
let previousOverflow = ''

function checkImageExists(src: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(true)
    img.onerror = () => resolve(false)
    img.src = src
  })
}

onMounted(async () => {
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'

  const exists = await checkImageExists(props.panoramaSrc)
  if (disposed) return

  if (!exists) {
    status.value = 'missing'
    return
  }

  const [{ Viewer: PhotoSphereViewer }] = await Promise.all([
    import('@photo-sphere-viewer/core'),
    import('@photo-sphere-viewer/core/index.css'),
  ])

  if (disposed || !viewerContainer.value) return

  viewer = new PhotoSphereViewer({
    container: viewerContainer.value,
    panorama: props.panoramaSrc,
    navbar: ['zoom', 'fullscreen'],
    defaultZoomLvl: 45,
    touchmoveTwoFingers: false,
    mousewheelCtrlKey: false,
  })
  status.value = 'ready'
})

onBeforeUnmount(() => {
  disposed = true
  document.body.style.overflow = previousOverflow
  viewer?.destroy()
  viewer = null
})
</script>

<template>
  <Teleport to="body">
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Шеберхана 360° туры"
      class="fixed inset-0 z-50 flex h-dvh w-screen flex-col bg-espresso"
    >
      <div class="relative flex h-full w-full flex-col overflow-hidden bg-espresso-soft">
        <header
          class="flex items-center justify-between border-b border-glass-border bg-espresso/90 px-5 py-3.5 backdrop-blur-md sm:px-7"
        >
          <div class="flex items-center gap-3">
            <span
              class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-terracotta/50 bg-terracotta/15 text-xs font-semibold text-terracotta"
            >
              360°
            </span>
            <div>
              <h2 class="text-sm font-medium tracking-wide text-ivory sm:text-base">
                {{ roomLabel ? `${roomLabel} — 360° тур` : 'Шеберхана ішіндегі 360° тур' }}
              </h2>
              <p class="text-xs text-ivory-muted">
                Айналдыру үшін экранды сүйреңіз
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="360° турын жабу"
            class="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-glass-border text-ivory/85 transition hover:border-terracotta hover:text-ivory"
            @click="emit('close')"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div class="relative flex-1 bg-espresso-soft">
          <div ref="viewerContainer" class="h-full w-full" />

          <div
            v-if="status === 'loading'"
            class="absolute inset-0 flex items-center justify-center text-sm text-ivory-muted"
          >
            360° панорама жүктелуде...
          </div>

          <div
            v-else-if="status === 'missing'"
            class="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
          >
            <span
              class="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full border border-terracotta/40 bg-terracotta/10 text-sm font-semibold text-terracotta"
            >
              360°
            </span>
            <p class="text-base font-medium text-ivory">
              360° панорама суреті әлі жүктелмеген
            </p>
            <p class="mt-2 max-w-md text-xs leading-relaxed text-ivory-muted sm:text-sm">
              Эквиректангулярлы суретті мына папкаға салыңыз — тур автоматты түрде іске қосылады:
            </p>
            <code
              class="mt-4 rounded-xl border border-glass-border bg-espresso/80 px-4 py-2 text-xs text-terracotta sm:text-sm"
            >
              public{{ panoramaSrc }}
            </code>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

