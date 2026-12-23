<script setup lang="ts">
import {
  ADDON_IDS,
  cloneSiteConfig,
  SITE_CONFIG,
  TARGET_SECTIONS,
  type SiteConfig,
} from '~/data/siteConfig'

type AdminTabId =
  | 'brand'
  | 'rooms'
  | 'audience'
  | 'packages'
  | 'booking'
  | 'why'
  | 'gallery'
  | 'reviews'

interface ApiErrorShape {
  statusCode?: number
  statusMessage?: string
  data?: {
    statusCode?: number
    message?: string
    statusMessage?: string
  }
  message?: string
}

const TABS: readonly { id: AdminTabId; label: string }[] = [
  { id: 'brand', label: 'Бренд және байланыс' },
  { id: 'rooms', label: 'Басты залдар' },
  { id: 'audience', label: 'Аудитория' },
  { id: 'packages', label: 'Пакеттер мен бағалар' },
  { id: 'booking', label: 'Қосымшалар және бронь' },
  { id: 'why', label: 'Неге біз?' },
  { id: 'gallery', label: 'Галерея' },
  { id: 'reviews', label: 'Пікірлер' },
]

const { setConfig } = useSiteConfig()
const { readonlyMode, fetchLibrary, setDraftUsedNames, setReadonlyMode } = useMediaLibrary()

useSeoMeta({
  title: 'Админ панель — DALACRAFTS',
  robots: 'noindex, nofollow',
})

const loadingSession = ref(true)
const configured = ref(true)
const authenticated = ref(false)
const password = ref('')
const loggingIn = ref(false)
const loginError = ref('')

const activeTab = ref<AdminTabId>('brand')
const draft = ref<SiteConfig>(cloneSiteConfig(SITE_CONFIG))
const savedSnapshot = ref<string>(JSON.stringify(draft.value))
const saving = ref(false)
const resetting = ref(false)
const notice = ref<{ type: 'success' | 'error'; text: string } | null>(null)
const newSlotInput = ref('')

const inputClass =
  'w-full rounded-xl border border-white/15 bg-espresso/85 px-3.5 py-2 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold/70 focus:ring-1 focus:ring-gold/30'
const labelClass = 'mb-1.5 block text-xs font-medium text-ivory-muted'

const isDirty = computed(() => JSON.stringify(draft.value) !== savedSnapshot.value)

watchEffect(() => {
  setDraftUsedNames(collectDraftMediaNames(draft.value))
})

function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as ApiErrorShape | null
  return e?.data?.message || e?.data?.statusMessage || e?.statusMessage || e?.message || fallback
}

function getStatusCode(err: unknown): number | undefined {
  const e = err as ApiErrorShape | null
  return e?.data?.statusCode ?? e?.statusCode
}

function applyLoadedConfig(data: SiteConfig) {
  const cloned = cloneSiteConfig(data)
  draft.value = cloned
  savedSnapshot.value = JSON.stringify(cloned)
  setConfig(cloned)
}

async function fetchLatestContent() {
  const data = await $fetch<SiteConfig>('/api/content')
  applyLoadedConfig(data)
  await fetchLibrary()
}

async function checkSession() {
  loadingSession.value = true
  try {
    const res = await $fetch<{ configured: boolean; authenticated: boolean; readonly?: boolean }>('/api/admin/session')
    configured.value = res.configured
    authenticated.value = res.authenticated
    setReadonlyMode(Boolean(res.readonly))
    if (res.authenticated) {
      await fetchLatestContent()
    }
  } catch (err) {
    notice.value = { type: 'error', text: extractErrorMessage(err, 'Сессияны тексеру мүмкін болмады.') }
  } finally {
    loadingSession.value = false
  }
}

async function submitLogin() {
  if (loggingIn.value || !password.value) return
  loggingIn.value = true
  loginError.value = ''
  try {
    await $fetch('/api/admin/login', {
      method: 'POST',
      body: { password: password.value },
    })
    password.value = ''
    authenticated.value = true
    await fetchLatestContent()
    notice.value = null
  } catch (err) {
    loginError.value = extractErrorMessage(err, 'Кіру кезінде қате орын алды.')
  } finally {
    loggingIn.value = false
  }
}

async function logout() {
  if (isDirty.value && !window.confirm('Сақталмаған өзгерістер жоғалады. Шыққыңыз келе ме?')) {
    return
  }
  try {
    await $fetch('/api/admin/logout', { method: 'POST' })
    authenticated.value = false
    notice.value = null
  } catch (err) {
    if (getStatusCode(err) === 401) {
      authenticated.value = false
      notice.value = null
      return
    }
    notice.value = { type: 'error', text: extractErrorMessage(err, 'Шығу кезінде қате шықты.') }
  }
}

async function saveChanges() {
  if (readonlyMode.value || saving.value || !isDirty.value) return
  saving.value = true
  notice.value = null
  try {
    const saved = await $fetch<SiteConfig>('/api/content', {
      method: 'PUT',
      body: cloneSiteConfig(draft.value),
    })
    applyLoadedConfig(saved)
    await fetchLibrary().catch(() => {})
    notice.value = { type: 'success', text: 'Өзгерістер сәтті сақталды және сайтта жаңартылды.' }
  } catch (err) {
    if (getStatusCode(err) === 401) {
      authenticated.value = false
      loginError.value = 'Сессия мерзімі аяқталды. Қайта кіріңіз.'
      return
    }
    notice.value = { type: 'error', text: extractErrorMessage(err, 'Сақтау кезінде қате шықты.') }
  } finally {
    saving.value = false
  }
}

async function resetDefaults() {
  if (readonlyMode.value || resetting.value) return
  const ok = window.confirm('Барлық өзгерістерді өшіріп, әдепкі мәндерге қайтарғыңыз келе ме?')
  if (!ok) return
  resetting.value = true
  notice.value = null
  try {
    const defaults = await $fetch<SiteConfig>('/api/content/reset', { method: 'POST' })
    applyLoadedConfig(defaults)
    await fetchLibrary().catch(() => {})
    notice.value = { type: 'success', text: 'Барлық деректер әдепкі күйге қайтарылды.' }
  } catch (err) {
    if (getStatusCode(err) === 401) {
      authenticated.value = false
      loginError.value = 'Сессия мерзімі аяқталды. Қайта кіріңіз.'
      return
    }
    notice.value = { type: 'error', text: extractErrorMessage(err, 'Қайтару кезінде қате шықты.') }
  } finally {
    resetting.value = false
  }
}

function addHeroRoom() {
  draft.value.heroRooms.push({
    id: `room-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    label: 'Жаңа зал',
    video: '/media/hero-pottery-wheel.mp4',
    panorama360: '/media/hero-studio-360.webp',
  })
}

function removeHeroRoom(index: number) {
  if (draft.value.heroRooms.length <= 1) return
  draft.value.heroRooms.splice(index, 1)
}

function moveHeroRoom(index: number, delta: -1 | 1) {
  const target = index + delta
  const list = draft.value.heroRooms
  if (target < 0 || target >= list.length) return
  const current = list[index]
  const neighbor = list[target]
  if (!current || !neighbor) return
  list[index] = neighbor
  list[target] = current
}

function addTimeSlot() {
  const value = newSlotInput.value.trim()
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    notice.value = { type: 'error', text: 'Уақыт HH:MM форматында болуы керек (мысалы: 21:00).' }
    return
  }
  if (draft.value.timeSlots.includes(value)) {
    notice.value = { type: 'error', text: `"${value}" уақыты тізімде бар.` }
    return
  }
  draft.value.timeSlots.push(value)
  newSlotInput.value = ''
  notice.value = null
}

function removeTimeSlot(index: number) {
  if (draft.value.timeSlots.length <= 1) return
  draft.value.timeSlots.splice(index, 1)
}

function toNonNegativeNumber(value: string): number {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : 0
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (!authenticated.value || !isDirty.value || readonlyMode.value) return
  event.preventDefault()
  event.returnValue = ''
}

onMounted(() => {
  checkSession()
  window.addEventListener('beforeunload', onBeforeUnload)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
})
</script>

<template>
  <div class="min-h-screen bg-espresso text-ivory">
    <!-- Loading -->
    <div v-if="loadingSession" class="flex min-h-screen items-center justify-center p-6">
      <p class="text-sm text-ivory-muted">Жүктелуде…</p>
    </div>

    <!-- Login Gate -->
    <div
      v-else-if="!authenticated"
      class="flex min-h-screen items-center justify-center px-4 py-12"
    >
      <div class="w-full max-w-md rounded-3xl border border-white/15 bg-espresso-soft/90 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-8">
        <div class="mb-6 text-center">
          <p class="font-display text-2xl font-semibold tracking-[0.2em] text-white">
            {{ draft.brand.name }}
          </p>
          <p class="mt-1.5 text-xs tracking-[0.22em] text-gold uppercase">
            Контент басқару панелі
          </p>
        </div>

        <div
          v-if="!configured"
          class="mb-5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100"
        >
          Серверде <code class="rounded bg-black/30 px-1.5 py-0.5 font-mono">ADMIN_PASSWORD</code>
          орнатылмаған. Жобаның <code class="rounded bg-black/30 px-1.5 py-0.5 font-mono">.env</code>
          файлына құпиясөз қосып, серверді қайта іске қосыңыз (үлгі:
          <code class="rounded bg-black/30 px-1.5 py-0.5 font-mono">.env.example</code>).
        </div>

        <form class="space-y-4" @submit.prevent="submitLogin">
          <div>
            <label for="admin-password" :class="labelClass">Құпиясөз</label>
            <input
              id="admin-password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              :disabled="!configured || loggingIn"
              placeholder="••••••••"
              :class="inputClass"
            >
          </div>

          <p
            v-if="loginError"
            class="rounded-xl border border-red-400/35 bg-red-500/10 px-3.5 py-2 text-xs text-red-200"
          >
            {{ loginError }}
          </p>

          <button
            type="submit"
            :disabled="!configured || loggingIn || !password"
            class="w-full cursor-pointer rounded-xl bg-terracotta px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-terracotta-deep disabled:cursor-not-allowed disabled:opacity-45"
          >
            {{ loggingIn ? 'Тексерілуде…' : 'Кіру' }}
          </button>
        </form>

        <div class="mt-6 text-center">
          <NuxtLink to="/" class="text-xs text-ivory-muted transition hover:text-gold">
            ← Сайтқа оралу
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Authenticated Shell -->
    <div v-else class="flex min-h-screen flex-col">
      <!-- Sticky Header -->
      <header class="sticky top-0 z-30 border-b border-white/12 bg-espresso/92 backdrop-blur-md">
        <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div class="flex items-center gap-3">
            <span class="font-display text-lg font-semibold tracking-[0.18em] text-white">
              {{ draft.brand.name }}
            </span>
            <span class="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-gold uppercase">
              Админ
            </span>
            <span
              v-if="isDirty"
              class="inline-flex items-center gap-1.5 text-xs text-amber-300"
            >
              <span class="h-1.5 w-1.5 rounded-full bg-amber-300" />
              Сақталмаған
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <NuxtLink
              to="/"
              class="rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-ivory-muted transition hover:border-white/35 hover:text-white"
            >
              Сайтты ашу ↗
            </NuxtLink>
            <button
              type="button"
              :disabled="readonlyMode || resetting || saving"
              class="cursor-pointer rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-ivory-muted transition hover:border-amber-400/40 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-40"
              @click="resetDefaults"
            >
              {{ resetting ? 'Қайтарылуда…' : 'Әдепкіге қайтару' }}
            </button>
            <button
              type="button"
              :disabled="readonlyMode || !isDirty || saving"
              class="cursor-pointer rounded-xl bg-terracotta px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-terracotta-deep disabled:cursor-not-allowed disabled:opacity-40"
              @click="saveChanges"
            >
              {{ saving ? 'Сақталуда…' : 'Сақтау' }}
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-xl border border-white/15 px-3 py-1.5 text-xs font-medium text-ivory-muted transition hover:border-red-400/35 hover:text-red-200"
              @click="logout"
            >
              Шығу
            </button>
          </div>
        </div>
      </header>

      <!-- Main layout -->
      <div class="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[240px_1fr] lg:px-8">
        <!-- Section nav -->
        <aside class="lg:sticky lg:top-[73px] lg:self-start">
          <nav
            aria-label="Бөлімдер"
            class="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            <button
              v-for="tab in TABS"
              :key="tab.id"
              type="button"
              class="shrink-0 cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition lg:text-[13px]"
              :class="
                activeTab === tab.id
                  ? 'border-gold/55 bg-gold/12 text-white shadow-[0_0_16px_rgba(224,169,116,0.12)]'
                  : 'border-white/10 bg-white/[0.02] text-ivory-muted hover:border-white/25 hover:text-ivory'
              "
              @click="activeTab = tab.id"
            >
              {{ tab.label }}
            </button>
          </nav>
        </aside>

        <!-- Active Editor -->
        <main class="min-w-0 space-y-5 pb-12">
          <div
            v-if="readonlyMode"
            class="rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100 sm:text-sm"
          >
            Прод ортасы (Vercel) тек оқу режимінде. Өзгерістерді локалды <code class="rounded bg-black/30 px-1.5 py-0.5 font-mono">/admin</code> панелінде сақтап, Git арқылы деплой жасаңыз.
          </div>

          <div
            v-if="notice"
            class="flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm"
            :class="
              notice.type === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                : 'border-red-400/35 bg-red-500/10 text-red-100'
            "
          >
            <span>{{ notice.text }}</span>
            <button
              type="button"
              class="cursor-pointer text-current opacity-70 hover:opacity-100"
              aria-label="Жабу"
              @click="notice = null"
            >
              ✕
            </button>
          </div>

          <!-- 1. Brand, Contacts & Hero Media -->
          <section v-if="activeTab === 'brand'" class="space-y-5">
            <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
              <h2 class="mb-4 text-sm font-semibold text-white">Бренд</h2>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label :class="labelClass">Атауы</label>
                  <input v-model="draft.brand.name" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">Авторлық құқық жылы</label>
                  <input
                    :value="draft.brand.copyrightYear"
                    type="number"
                    min="2000"
                    max="2100"
                    :class="inputClass"
                    @input="draft.brand.copyrightYear = toNonNegativeNumber(($event.target as HTMLInputElement).value)"
                  >
                </div>
                <div>
                  <label :class="labelClass">Мекенжай</label>
                  <input v-model="draft.brand.address" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">Паркинг ескертуі</label>
                  <input v-model="draft.brand.parkingNote" type="text" :class="inputClass">
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
              <h2 class="mb-4 text-sm font-semibold text-white">Байланыс деректері</h2>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label :class="labelClass">WhatsApp нөмірі (тек цифр, мысалы: 77001234567)</label>
                  <input v-model="draft.contacts.whatsappPhone" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">Жұмыс уақыты</label>
                  <input v-model="draft.contacts.workingHours" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">Instagram сілтемесі</label>
                  <input v-model="draft.contacts.instagramUrl" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">TikTok сілтемесі</label>
                  <input v-model="draft.contacts.tiktokUrl" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">Kaspi QR сілтемесі (міндетті емес)</label>
                  <input v-model="draft.contacts.kaspiQrUrl" type="text" :class="inputClass">
                </div>
                <div class="sm:col-span-2">
                  <AdminMediaField
                    v-model="draft.contacts.kaspiQrImage"
                    label="Kaspi QR суреті"
                    accept="image"
                    optional
                  />
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
              <h2 class="mb-4 text-sm font-semibold text-white">Басты экран медиа файлдары</h2>
              <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <AdminMediaField
                  v-model="draft.media.hero.poster"
                  label="Hero poster суреті"
                  accept="image"
                />
                <AdminMediaField
                  v-model="draft.media.hero.asmrAudio"
                  label="ASMR аудио файлы"
                  accept="audio"
                />
              </div>
            </div>
          </section>

          <!-- 2. Hero Rooms -->
          <section v-else-if="activeTab === 'rooms'" class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <h2 class="text-sm font-semibold text-white">
                Басты экран залдары ({{ draft.heroRooms.length }})
              </h2>
              <button
                type="button"
                class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition hover:bg-gold/20"
                @click="addHeroRoom"
              >
                + Зал қосу
              </button>
            </div>

            <article
              v-for="(room, idx) in draft.heroRooms"
              :key="room.id"
              class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5"
            >
              <div class="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-semibold text-gold">#{{ idx + 1 }}</span>
                  <span class="text-sm font-medium text-white">{{ room.label }}</span>
                </div>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    :disabled="idx === 0"
                    class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
                    @click="moveHeroRoom(idx, -1)"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    :disabled="idx === draft.heroRooms.length - 1"
                    class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
                    @click="moveHeroRoom(idx, 1)"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    :disabled="draft.heroRooms.length <= 1"
                    class="cursor-pointer rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-200 hover:bg-red-500/20 disabled:opacity-30"
                    @click="removeHeroRoom(idx)"
                  >
                    Өшіру
                  </button>
                </div>
              </div>
              <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div class="lg:col-span-2">
                  <label :class="labelClass">Атауы</label>
                  <input v-model="room.label" type="text" :class="inputClass">
                </div>
                <AdminMediaField v-model="room.video" label="Зал видеосы" accept="video" />
                <AdminMediaField v-model="room.panorama360" label="360° панорама суреті" accept="image" />
              </div>
            </article>
          </section>

          <!-- 3. Audience Options -->
          <section v-else-if="activeTab === 'audience'" class="space-y-4">
            <p class="text-xs text-ivory-muted">
              5 негізгі аудитория карточкасының атауын, суретін және өтетін бөлімін өзгертуге болады.
            </p>
            <article
              v-for="item in draft.audienceOptions"
              :key="item.id"
              class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5"
            >
              <div class="mb-3 flex items-center gap-2">
                <span class="rounded-lg bg-white/10 px-2 py-0.5 font-mono text-[11px] text-gold">
                  {{ item.id }}
                </span>
                <span class="text-sm font-medium text-white">{{ item.label }}</span>
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label :class="labelClass">Атауы</label>
                  <input v-model="item.label" type="text" :class="inputClass">
                </div>
                <div>
                  <label :class="labelClass">Басқанда өтетін бөлім</label>
                  <select v-model="item.targetSection" :class="inputClass">
                    <option v-for="sec in TARGET_SECTIONS" :key="sec" :value="sec">
                      {{ sec === '#packages' ? 'Пакеттер (#packages)' : 'Бронь (#booking)' }}
                    </option>
                  </select>
                </div>
                <div class="sm:col-span-2">
                  <AdminMediaField v-model="item.image" label="Суреті" accept="image" />
                </div>
              </div>
            </article>
          </section>

          <!-- 4. Packages -->
          <AdminPackagesEditor v-else-if="activeTab === 'packages'" v-model="draft.packages" />

          <!-- 5. Addons, Booking BG & Time Slots -->
          <section v-else-if="activeTab === 'booking'" class="space-y-5">
            <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
              <h2 class="mb-4 text-sm font-semibold text-white">Қосымша қызметтер</h2>
              <div class="space-y-3">
                <div
                  v-for="addonId in ADDON_IDS"
                  :key="addonId"
                  class="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-espresso/55 p-3 sm:grid-cols-[1fr_180px]"
                >
                  <div>
                    <label :class="labelClass">Атауы ({{ addonId }})</label>
                    <input v-model="draft.addons[addonId].label" type="text" :class="inputClass">
                  </div>
                  <div>
                    <label :class="labelClass">Бағасы (₸)</label>
                    <input
                      :value="draft.addons[addonId].price"
                      type="number"
                      min="0"
                      step="500"
                      :class="inputClass"
                      @input="draft.addons[addonId].price = toNonNegativeNumber(($event.target as HTMLInputElement).value)"
                    >
                  </div>
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
              <h2 class="mb-4 text-sm font-semibold text-white">Бронь уақыт слоттары</h2>
              <div class="mb-4 flex flex-wrap gap-2">
                <div
                  v-for="(slot, idx) in draft.timeSlots"
                  :key="`${slot}-${idx}`"
                  class="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3.5 py-1.5 text-xs font-medium text-white tabular-nums"
                >
                  <span>{{ slot }}</span>
                  <button
                    type="button"
                    :disabled="draft.timeSlots.length <= 1"
                    class="cursor-pointer text-ivory/60 transition hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30"
                    :aria-label="`${slot} өшіру`"
                    @click="removeTimeSlot(idx)"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <input
                  v-model="newSlotInput"
                  type="text"
                  placeholder="21:00"
                  class="w-32 rounded-xl border border-white/15 bg-espresso/85 px-3 py-2 text-sm text-ivory placeholder-ivory/35 outline-none focus:border-gold/70"
                  @keyup.enter="addTimeSlot"
                >
                <button
                  type="button"
                  class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition hover:bg-gold/20"
                  @click="addTimeSlot"
                >
                  + Уақыт қосу
                </button>
              </div>
            </div>

            <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
              <AdminMediaField
                v-model="draft.booking.background"
                label="Бронь бөлімінің фон суреті"
                accept="image"
              />
            </div>
          </section>

          <!-- 6. Why Us -->
          <AdminWhyEditor v-else-if="activeTab === 'why'" v-model="draft.whyUs" />

          <!-- 7. Gallery -->
          <AdminGalleryEditor v-else-if="activeTab === 'gallery'" v-model="draft.galleryClusters" />

          <!-- 8. Reviews -->
          <AdminReviewsEditor v-else-if="activeTab === 'reviews'" v-model="draft.reviews" />
        </main>
      </div>
    </div>
  </div>
</template>
