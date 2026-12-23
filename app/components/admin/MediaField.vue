<script setup lang="ts">
import {
  extractLocalMediaName,
  formatMediaSize,
  resolveMediaPreviewUrl,
  type MediaKind,
  type MediaLibraryItem,
} from '~/composables/useMediaLibrary'

const props = withDefaults(
  defineProps<{
    label: string
    accept: MediaKind
    optional?: boolean
  }>(),
  { optional: false },
)

const model = defineModel<string>({ required: true })

const {
  items,
  loading,
  uploading,
  draftUsedNames,
  readonlyMode,
  fetchLibrary,
  uploadFile,
  deleteFile,
} = useMediaLibrary()

const modalOpen = ref(false)
const filterKind = ref<'all' | MediaKind>(props.accept)
const searchQuery = ref('')
const modalError = ref('')
const inlineError = ref('')
const isDraggingOver = ref(false)
const showUrlInput = ref(false)
const externalUrlInput = ref('')
const quickFileInputRef = ref<HTMLInputElement | null>(null)
const modalFileInputRef = ref<HTMLInputElement | null>(null)

const ACCEPT_ATTRS: Record<MediaKind, string> = {
  image: '.webp,.jpg,.jpeg,.png,.avif,.gif,image/webp,image/jpeg,image/png,image/avif,image/gif',
  video: '.mp4,.webm,.mov,video/mp4,video/webm,video/quicktime',
  audio: '.mp3,.wav,.ogg,.m4a,audio/mpeg,audio/wav,audio/ogg,audio/mp4',
}

const KIND_LABELS: Record<'all' | MediaKind, string> = {
  all: 'Барлығы',
  image: 'Сурет',
  video: 'Видео',
  audio: 'Аудио',
}

const previewUrl = computed(() => resolveMediaPreviewUrl(model.value, readonlyMode.value))
const localName = computed(() => extractLocalMediaName(model.value))
const isExternalUrl = computed(() => Boolean(model.value.trim()) && !localName.value)
const displayName = computed(() => {
  if (localName.value) return localName.value
  const trimmed = model.value.trim()
  if (!trimmed) return ''
  try {
    return new URL(trimmed).hostname
  } catch {
    return trimmed
  }
})

const draftUsedSet = computed(() => new Set(draftUsedNames.value))

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return items.value.filter((item) => {
    if (filterKind.value !== 'all' && item.kind !== filterKind.value) return false
    if (q && !item.name.toLowerCase().includes(q)) return false
    return true
  })
})

function getErrorMessage(err: unknown, fallback: string): string {
  const e = err as { data?: { message?: string }; statusMessage?: string; message?: string } | null
  return e?.data?.message || e?.statusMessage || e?.message || fallback
}

function isItemLocked(item: MediaLibraryItem): boolean {
  return readonlyMode.value || item.used || draftUsedSet.value.has(item.name)
}

function openPicker() {
  filterKind.value = props.accept
  searchQuery.value = ''
  modalError.value = ''
  showUrlInput.value = isExternalUrl.value
  externalUrlInput.value = isExternalUrl.value ? model.value : ''
  modalOpen.value = true
  fetchLibrary().catch((err) => {
    modalError.value = getErrorMessage(err, 'Кітапхананы жүктеу мүмкін болмады.')
  })
}

function closePicker() {
  modalOpen.value = false
  isDraggingOver.value = false
}

function selectItem(item: MediaLibraryItem) {
  model.value = item.url
  inlineError.value = ''
  closePicker()
}

function clearValue() {
  model.value = ''
  inlineError.value = ''
}

function applyExternalUrl() {
  const trimmed = externalUrlInput.value.trim()
  if (!trimmed) {
    if (props.optional) {
      model.value = ''
      closePicker()
      return
    }
    modalError.value = 'Сілтемені енгізіңіз.'
    return
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    modalError.value = 'Тек http:// немесе https:// сілтемесіне рұқсат етіледі.'
    return
  }
  model.value = trimmed
  inlineError.value = ''
  closePicker()
}

async function handleUploadFile(file: File | undefined, inModal: boolean) {
  if (!file || readonlyMode.value) return
  if (inModal) modalError.value = ''
  else inlineError.value = ''
  try {
    const created = await uploadFile(file)
    model.value = created.url
    if (inModal) closePicker()
  } catch (err) {
    const msg = getErrorMessage(err, 'Файлды жүктеу сәтсіз аяқталды.')
    if (inModal) modalError.value = msg
    else inlineError.value = msg
  }
}

function onFileChange(event: Event, inModal: boolean) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  void handleUploadFile(file, inModal)
}

function onDragOver() {
  if (!readonlyMode.value) isDraggingOver.value = true
}

function onDrop(event: DragEvent) {
  isDraggingOver.value = false
  if (readonlyMode.value) return
  const file = event.dataTransfer?.files?.[0]
  void handleUploadFile(file, true)
}

async function handleDelete(item: MediaLibraryItem) {
  if (isItemLocked(item)) return
  if (!window.confirm(`«${item.name}» файлын кітапханадан біржола өшіргіңіз келе ме?`)) return
  modalError.value = ''
  try {
    await deleteFile(item.name)
    if (model.value === item.url) {
      model.value = ''
    }
  } catch (err) {
    modalError.value = getErrorMessage(err, 'Файлды өшіру мүмкін болмады.')
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && modalOpen.value) closePicker()
}

watch(modalOpen, (open) => {
  if (!import.meta.client) return
  if (open) {
    window.addEventListener('keydown', onKeydown)
  } else {
    window.removeEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('keydown', onKeydown)
  }
})
</script>

<template>
  <div>
    <label class="mb-1.5 block text-xs font-medium text-ivory-muted">{{ label }}</label>

    <div
      class="flex flex-col gap-3 rounded-xl border border-white/15 bg-espresso/80 p-2.5 sm:flex-row sm:items-center"
    >
      <!-- Visual Preview -->
      <div class="shrink-0">
        <template v-if="previewUrl">
          <img
            v-if="accept === 'image'"
            :src="previewUrl"
            :alt="label"
            loading="lazy"
            class="h-18 w-26 rounded-lg border border-white/10 bg-black/40 object-cover"
          >
          <div
            v-else-if="accept === 'video'"
            class="relative h-18 w-26 overflow-hidden rounded-lg border border-white/10 bg-black/50"
          >
            <video
              :src="previewUrl"
              muted
              playsinline
              preload="metadata"
              class="h-full w-full object-cover"
            />
            <span
              class="pointer-events-none absolute right-1 bottom-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-medium text-gold"
            >
              VIDEO
            </span>
          </div>
          <audio
            v-else
            :src="previewUrl"
            controls
            preload="none"
            class="h-9 w-full max-w-[240px]"
          />
        </template>
        <div
          v-else
          class="flex h-18 w-26 items-center justify-center rounded-lg border border-dashed border-white/20 bg-white/[0.02] px-2 text-center text-[10px] text-ivory/40"
        >
          Таңдалмаған
        </div>
      </div>

      <!-- Meta + Actions -->
      <div class="min-w-0 flex-1 space-y-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <span
            v-if="displayName"
            class="max-w-full truncate rounded-md bg-white/[0.06] px-2 py-0.5 text-[11px] text-ivory/85"
            :title="displayName"
          >
            {{ displayName }}
          </span>
          <span
            v-if="isExternalUrl"
            class="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-medium text-sky-200"
          >
            Сыртқы
          </span>
          <span
            v-else-if="!previewUrl && optional"
            class="text-[11px] text-ivory/45"
          >
            Міндетті емес
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-gold/45 bg-gold/10 px-3 py-1 text-[11px] font-medium text-gold transition hover:bg-gold/20"
            @click="openPicker"
          >
            Таңдау
          </button>
          <button
            type="button"
            :disabled="uploading || readonlyMode"
            class="cursor-pointer rounded-lg border border-white/20 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-ivory transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-45"
            @click="quickFileInputRef?.click()"
          >
            {{ uploading ? 'Жүктелуде…' : 'Жүктеу' }}
          </button>
          <button
            v-if="optional && model"
            type="button"
            class="cursor-pointer rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-ivory-muted transition hover:border-red-400/35 hover:text-red-200"
            @click="clearValue"
          >
            Тазалау
          </button>
          <input
            ref="quickFileInputRef"
            type="file"
            class="hidden"
            :accept="ACCEPT_ATTRS[accept]"
            @change="onFileChange($event, false)"
          >
        </div>

        <p v-if="inlineError" class="text-[11px] text-red-300">
          {{ inlineError }}
        </p>
      </div>
    </div>

    <!-- Picker Modal -->
    <Teleport to="body">
      <div
        v-if="modalOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
        @click.self="closePicker"
      >
        <div
          role="dialog"
          aria-modal="true"
          :aria-label="`${label} — медиа таңдау`"
          class="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-espresso-soft shadow-[0_30px_90px_rgba(0,0,0,0.7)]"
        >
          <!-- Header -->
          <div class="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
            <div>
              <h3 class="text-sm font-semibold text-white">
                Медиа кітапханасы — {{ label }}
              </h3>
              <p class="mt-0.5 text-[11px] text-ivory-muted">
                Таңдалған файлдар ғана сақтау кезінде <code class="font-mono text-ivory/80">public/media/</code> папкасына көшіріледі.
              </p>
            </div>
            <button
              type="button"
              aria-label="Жабу"
              class="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-sm text-ivory-muted transition hover:border-white/35 hover:text-white"
              @click="closePicker"
            >
              ✕
            </button>
          </div>

          <!-- Controls -->
          <div class="space-y-3 border-b border-white/10 px-5 py-3.5">
            <div class="flex flex-wrap items-center justify-between gap-2.5">
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="k in (['all', 'image', 'video', 'audio'] as const)"
                  :key="k"
                  type="button"
                  class="cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition"
                  :class="
                    filterKind === k
                      ? 'border-gold bg-terracotta/25 text-white'
                      : 'border-white/15 bg-white/[0.03] text-ivory-muted hover:text-white'
                  "
                  @click="filterKind = k"
                >
                  {{ KIND_LABELS[k] }}
                </button>
              </div>

              <input
                v-model="searchQuery"
                type="search"
                placeholder="Атауы бойынша іздеу…"
                class="w-full rounded-xl border border-white/15 bg-espresso/85 px-3 py-1.5 text-xs text-ivory placeholder-ivory/35 outline-none focus:border-gold/70 sm:w-56"
              >
            </div>

            <!-- Upload dropzone -->
            <div
              class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed px-4 py-2.5 text-xs transition"
              :class="
                isDraggingOver
                  ? 'border-gold bg-gold/10 text-white'
                  : 'border-white/20 bg-espresso/45 text-ivory-muted'
              "
              @dragover.prevent="onDragOver"
              @dragleave.prevent="isDraggingOver = false"
              @drop.prevent="onDrop"
            >
              <span>
                {{
                  readonlyMode
                    ? 'Прод (Vercel) тек оқу режимінде — жаңа файлды локалды /admin панелінен жүктеңіз.'
                    : uploading
                      ? 'Файл жүктелуде…'
                      : 'Жаңа файлды осы жерге сүйреңіз немесе таңдаңыз (макс. 50 МБ, SVG жоқ).'
                }}
              </span>
              <button
                type="button"
                :disabled="uploading || readonlyMode"
                class="cursor-pointer rounded-xl bg-terracotta px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-terracotta-deep disabled:cursor-not-allowed disabled:opacity-45"
                @click="modalFileInputRef?.click()"
              >
                + Файл жүктеу
              </button>
              <input
                ref="modalFileInputRef"
                type="file"
                class="hidden"
                :accept="ACCEPT_ATTRS[accept]"
                @change="onFileChange($event, true)"
              >
            </div>

            <p
              v-if="modalError"
              class="rounded-xl border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs text-red-200"
            >
              {{ modalError }}
            </p>
          </div>

          <!-- Grid -->
          <div class="flex-1 overflow-y-auto px-5 py-4">
            <p v-if="loading && items.length === 0" class="py-10 text-center text-xs text-ivory-muted">
              Кітапхана жүктелуде…
            </p>
            <p
              v-else-if="filteredItems.length === 0"
              class="py-10 text-center text-xs text-ivory-muted"
            >
              Сәйкес файл табылмады.
            </p>
            <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              <div
                v-for="item in filteredItems"
                :key="item.name"
                role="button"
                tabindex="0"
                class="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border bg-espresso/75 text-left transition hover:border-gold/55"
                :class="
                  model === item.url
                    ? 'border-gold ring-2 ring-gold/40'
                    : 'border-white/12'
                "
                @click="selectItem(item)"
                @keyup.enter="selectItem(item)"
              >
                <!-- Thumb -->
                <div class="relative h-28 w-full overflow-hidden bg-black/45">
                  <img
                    v-if="item.kind === 'image'"
                    :src="item.previewUrl"
                    :alt="item.name"
                    loading="lazy"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  >
                  <template v-else-if="item.kind === 'video'">
                    <video
                      :src="item.previewUrl"
                      muted
                      playsinline
                      preload="metadata"
                      class="h-full w-full object-cover"
                    />
                    <span class="absolute top-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-gold">
                      VIDEO
                    </span>
                  </template>
                  <div
                    v-else
                    class="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#2d1f18] to-[#1a110d] px-2"
                  >
                    <span class="text-xs font-semibold tracking-wider text-gold">AUDIO</span>
                    <audio
                      :src="item.previewUrl"
                      controls
                      preload="none"
                      class="h-7 w-full"
                      @click.stop
                    />
                  </div>
                </div>

                <!-- Card footer -->
                <div class="flex flex-1 flex-col justify-between gap-2 p-2.5">
                  <div>
                    <p class="truncate text-[11px] font-medium text-ivory" :title="item.name">
                      {{ item.name }}
                    </p>
                    <p class="mt-0.5 text-[10px] text-ivory/45">
                      {{ formatMediaSize(item.size) }}
                    </p>
                  </div>

                  <div class="flex items-center justify-between gap-1.5">
                    <span
                      class="rounded-md px-1.5 py-0.5 text-[9px] font-medium"
                      :class="
                        item.used
                          ? 'bg-emerald-500/15 text-emerald-200'
                          : draftUsedSet.has(item.name)
                            ? 'bg-amber-500/15 text-amber-200'
                            : 'bg-white/[0.06] text-ivory/55'
                      "
                    >
                      {{
                        item.used
                          ? 'Сайтта'
                          : draftUsedSet.has(item.name)
                            ? 'Жобада'
                            : 'Кітапханада'
                      }}
                    </span>

                    <button
                      type="button"
                      :disabled="isItemLocked(item)"
                      :title="
                        readonlyMode
                          ? 'Продта өшіру өшірулі (локалды /admin панелін қолданыңыз)'
                          : isItemLocked(item)
                            ? 'Қолданылудағы файлды өшіруге болмайды'
                            : 'Кітапханадан өшіру'
                      "
                      class="cursor-pointer rounded-md border border-red-400/25 px-1.5 py-0.5 text-[10px] text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-30"
                      @click.stop="handleDelete(item)"
                    >
                      Өшіру
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Optional external URL drawer -->
          <div class="border-t border-white/10 px-5 py-3">
            <button
              type="button"
              class="cursor-pointer text-[11px] text-ivory-muted transition hover:text-gold"
              @click="showUrlInput = !showUrlInput"
            >
              {{ showUrlInput ? '▾ Сыртқы сілтемені жасыру' : '▸ Сыртқы http(s):// сілтеме енгізу' }}
            </button>
            <div v-if="showUrlInput" class="mt-2 flex flex-wrap gap-2">
              <input
                v-model="externalUrlInput"
                type="url"
                placeholder="https://..."
                class="min-w-[200px] flex-1 rounded-xl border border-white/15 bg-espresso/85 px-3 py-1.5 text-xs text-ivory placeholder-ivory/35 outline-none focus:border-gold/70"
                @keyup.enter="applyExternalUrl"
              >
              <button
                type="button"
                class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-3.5 py-1.5 text-xs font-medium text-gold hover:bg-gold/20"
                @click="applyExternalUrl"
              >
                Қолдану
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

