<script setup lang="ts">
import type { PackageId } from '~/data/siteConfig'

const { config: siteConfig } = useSiteConfig()

interface CalendarDay {
  iso: string
  dayNumber: number
  weekdayShort: string
  monthIndex: number
  monthShort: string
  isToday: boolean
  isPast: boolean
}

interface PickerCell {
  key: string
  iso: string | null
  dayNumber: number | null
  isToday: boolean
  isPast: boolean
}

const KAZAKH_MONTHS = [
  'Қаңтар',
  'Ақпан',
  'Наурыз',
  'Сәуір',
  'Мамыр',
  'Маусым',
  'Шілде',
  'Тамыз',
  'Қыркүйек',
  'Қазан',
  'Қараша',
  'Желтоқсан',
] as const

const KAZAKH_MONTHS_SHORT = [
  'Қаң',
  'Ақп',
  'Нау',
  'Сәу',
  'Мам',
  'Мау',
  'Шіл',
  'Там',
  'Қыр',
  'Қаз',
  'Қар',
  'Жел',
] as const

const KAZAKH_WEEKDAYS = ['Жк', 'Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн'] as const
const PICKER_WEEKDAYS = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сн', 'Жк'] as const
const DEFAULT_SLIDER_FUTURE_DAYS = 60
const MAX_PICKER_MONTHS_AHEAD = 6

const {
  state,
  selectedPackage,
  selectedTariff,
  effectiveSelectedTime,
  activeFeatureCount,
  totalPrice,
  isFeatureChecked,
  toggleFeature,
  toggleAddon,
  selectPackageTariff,
  setBookingDate,
} = useBookingState()

const packageGroups = computed(() => Object.values(siteConfig.value.packages))
const addonEntries = computed(() => Object.values(siteConfig.value.addons))

const todayIso = useState('booking-today-iso', () => getAlmatyTodayIso())

const dropdownOpen = ref(false)
const featuresExpanded = ref(false)
const calendarPickerOpen = ref(false)
const isCheckoutOpen = ref(false)

const dropdownRef = ref<HTMLElement | null>(null)
const calendarPickerRef = ref<HTMLElement | null>(null)
const sliderTrackRef = ref<HTMLElement | null>(null)

const canScrollLeft = ref(false)
const canScrollRight = ref(true)
const isDraggingSlider = ref(false)

let isMousePointerDown = false
let pointerStartX = 0
let startScrollLeft = 0
let suppressDateClick = false
let clearSuppressTimer: ReturnType<typeof setTimeout> | null = null

function parseIsoParts(isoDate: string): [number, number, number] {
  const [year = 2026, month = 1, day = 1] = isoDate.split('-').map(Number)
  return [year, month, day]
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const [year, month, day] = parseIsoParts(isoDate)
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays))
  const yyyy = utc.getUTCFullYear()
  const mm = String(utc.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(utc.getUTCDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = parseIsoParts(fromIso)
  const [ty, tm, td] = parseIsoParts(toIso)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

const [initialPickerYear, initialPickerMonth] = parseIsoParts(state.value.selectedDate)
const pickerYear = ref(initialPickerYear)
const pickerMonth = ref(initialPickerMonth - 1)

const sliderDays = computed<CalendarDay[]>(() => {
  const anchor = todayIso.value
  const selectedGap = diffDaysIso(anchor, state.value.selectedDate)
  const futureDays = Math.max(DEFAULT_SLIDER_FUTURE_DAYS, selectedGap + 14)
  const days: CalendarDay[] = []
  for (let offset = -2; offset <= futureDays; offset += 1) {
    const iso = addDaysIso(anchor, offset)
    const [year, month, day] = parseIsoParts(iso)
    const utc = new Date(Date.UTC(year, month - 1, day))
    days.push({
      iso,
      dayNumber: day,
      weekdayShort: KAZAKH_WEEKDAYS[utc.getUTCDay()] ?? '',
      monthIndex: month - 1,
      monthShort: KAZAKH_MONTHS_SHORT[month - 1] ?? '',
      isToday: iso === anchor,
      isPast: iso < anchor,
    })
  }
  return days
})

const selectedMonthLabel = computed(() => {
  const [, month] = parseIsoParts(state.value.selectedDate)
  return KAZAKH_MONTHS[month - 1] ?? ''
})

const pickerMonthLabel = computed(
  () => `${KAZAKH_MONTHS[pickerMonth.value] ?? ''} ${pickerYear.value}`,
)

const isPickerAtMinMonth = computed(() => {
  const [todayYear, todayMonth] = parseIsoParts(todayIso.value)
  return pickerYear.value < todayYear || (pickerYear.value === todayYear && pickerMonth.value <= todayMonth - 1)
})

const isPickerAtMaxMonth = computed(() => {
  const [todayYear, todayMonth] = parseIsoParts(todayIso.value)
  const monthsAhead = (pickerYear.value - todayYear) * 12 + (pickerMonth.value - (todayMonth - 1))
  return monthsAhead >= MAX_PICKER_MONTHS_AHEAD
})

const pickerCells = computed<PickerCell[]>(() => {
  const year = pickerYear.value
  const month = pickerMonth.value
  const anchor = todayIso.value
  const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: PickerCell[] = []

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push({ key: `blank-${i}`, iso: null, dayNumber: null, isToday: false, isPast: true })
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    cells.push({
      key: iso,
      iso,
      dayNumber: day,
      isToday: iso === anchor,
      isPast: iso < anchor,
    })
  }
  return cells
})

const packageDisplayTitle = computed(() => {
  const pkg = selectedPackage.value
  const tariff = selectedTariff.value
  if (pkg.id === 'gift') return tariff.label
  return tariff.label === 'Стандарт' ? pkg.label : `${pkg.label} · ${tariff.label}`
})

function toggleDropdown() {
  dropdownOpen.value = !dropdownOpen.value
  if (dropdownOpen.value) {
    calendarPickerOpen.value = false
  }
}

function toggleCalendarPicker() {
  calendarPickerOpen.value = !calendarPickerOpen.value
  if (calendarPickerOpen.value) {
    dropdownOpen.value = false
    const [year, month] = parseIsoParts(state.value.selectedDate)
    pickerYear.value = year
    pickerMonth.value = month - 1
  }
}

function shiftPickerMonth(step: -1 | 1) {
  if (step < 0 && isPickerAtMinMonth.value) return
  if (step > 0 && isPickerAtMaxMonth.value) return
  const next = new Date(Date.UTC(pickerYear.value, pickerMonth.value + step, 1))
  pickerYear.value = next.getUTCFullYear()
  pickerMonth.value = next.getUTCMonth()
}

function updateSliderEdges() {
  const track = sliderTrackRef.value
  if (!track) return
  canScrollLeft.value = track.scrollLeft > 4
  canScrollRight.value = track.scrollLeft + track.clientWidth < track.scrollWidth - 4
}

function scrollDateIntoView(isoDate: string, smooth = true) {
  const track = sliderTrackRef.value
  if (!track) return
  const button = track.querySelector<HTMLElement>(`[data-date="${isoDate}"]`)
  if (!button) return
  const targetLeft = Math.max(0, button.offsetLeft - (track.clientWidth - button.offsetWidth) / 2)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  track.scrollTo({ left: targetLeft, behavior: smooth && !reduced ? 'smooth' : 'auto' })
}

function scrollSliderBy(direction: -1 | 1) {
  const track = sliderTrackRef.value
  if (!track) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const stepPx = Math.max(200, Math.round(track.clientWidth * 0.7))
  track.scrollBy({ left: direction * stepPx, behavior: reduced ? 'auto' : 'smooth' })
}

function pickDateFromCalendar(isoDate: string) {
  setBookingDate(isoDate)
  calendarPickerOpen.value = false
  nextTick(() => {
    scrollDateIntoView(isoDate, true)
  })
}

function handleSliderDateClick(day: CalendarDay) {
  if (day.isPast) return
  if (suppressDateClick) {
    suppressDateClick = false
    return
  }
  setBookingDate(day.iso)
}

function onSliderPointerDown(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.button !== 0 || !sliderTrackRef.value) return
  event.preventDefault()
  isMousePointerDown = true
  suppressDateClick = false
  pointerStartX = event.clientX
  startScrollLeft = sliderTrackRef.value.scrollLeft
}

function onSliderPointerMove(event: PointerEvent) {
  if (!isMousePointerDown || !sliderTrackRef.value) return
  const dx = event.clientX - pointerStartX
  if (!isDraggingSlider.value && Math.abs(dx) > 6) {
    isDraggingSlider.value = true
    suppressDateClick = true
  }
  if (isDraggingSlider.value) {
    sliderTrackRef.value.scrollLeft = startScrollLeft - dx
  }
}

function onSliderPointerUp() {
  if (!isMousePointerDown) return
  isMousePointerDown = false
  isDraggingSlider.value = false
  if (suppressDateClick) {
    if (clearSuppressTimer) clearTimeout(clearSuppressTimer)
    clearSuppressTimer = setTimeout(() => {
      suppressDateClick = false
      clearSuppressTimer = null
    }, 0)
  }
}

function toggleGiftMode() {
  state.value.mode = state.value.mode === 'gift' ? 'self' : 'gift'
}

function chooseTariff(packageId: PackageId, tariffId: string) {
  selectPackageTariff(packageId, tariffId)
  dropdownOpen.value = false
}

function handleDocumentPointerDown(event: PointerEvent) {
  if (!(event.target instanceof Node)) return
  if (dropdownOpen.value && dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    dropdownOpen.value = false
  }
  if (calendarPickerOpen.value && calendarPickerRef.value && !calendarPickerRef.value.contains(event.target)) {
    calendarPickerOpen.value = false
  }
}

function openCheckout() {
  dropdownOpen.value = false
  calendarPickerOpen.value = false
  isCheckoutOpen.value = true
}

function handleDocumentKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || isCheckoutOpen.value) return
  dropdownOpen.value = false
  calendarPickerOpen.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
  document.addEventListener('keydown', handleDocumentKeydown)
  window.addEventListener('pointermove', onSliderPointerMove)
  window.addEventListener('pointerup', onSliderPointerUp)
  window.addEventListener('pointercancel', onSliderPointerUp)
  window.addEventListener('resize', updateSliderEdges)
  nextTick(() => {
    updateSliderEdges()
  })
})

onBeforeUnmount(() => {
  if (clearSuppressTimer) {
    clearTimeout(clearSuppressTimer)
    clearSuppressTimer = null
  }
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
  document.removeEventListener('keydown', handleDocumentKeydown)
  window.removeEventListener('pointermove', onSliderPointerMove)
  window.removeEventListener('pointerup', onSliderPointerUp)
  window.removeEventListener('pointercancel', onSliderPointerUp)
  window.removeEventListener('resize', updateSliderEdges)
})
</script>

<template>
  <section
    id="booking"
    aria-label="Онлайн брондау"
    class="relative z-0 overflow-hidden border-t border-white/10 bg-espresso pt-16 text-ivory sm:pt-24"
  >
    <!-- Cozy pottery studio background (mirrored & warmer framing to differentiate from Reviews above) -->
    <img
      :src="siteConfig.booking.background"
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      class="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover object-right-bottom opacity-48"
    >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-gradient-to-b from-espresso via-espresso/50 to-espresso/95"
    />

    <div class="relative z-10 mx-auto max-w-[1220px] px-4 sm:px-8">
      <!-- Two-Panel Glassmorphism Booking Grid -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.14fr)] lg:items-start lg:gap-7">
        <!-- LEFT PANEL: Format Selector, Gift Toggle, Smooth Inline Included Features & Add-ons -->
        <div
          class="relative flex flex-col justify-between rounded-[24px] border border-white/18 bg-[#1E140F]/88 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,220,180,0.16)] sm:p-7 md:bg-[#1E140F]/68 md:backdrop-blur-xl"
          :class="dropdownOpen ? 'z-30' : 'z-20'"
        >
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#F0B475]/55 to-transparent"
          />

          <div>
            <!-- Top Row: Package/Tariff Dropdown + Gift Toggle -->
            <div class="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div ref="dropdownRef" class="relative min-w-0 flex-1">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  :aria-expanded="dropdownOpen"
                  class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#E0A974]/75 bg-[#2A1B13]/80 px-4 py-3 text-left shadow-[0_0_24px_rgba(224,169,116,0.2),inset_0_1px_0_rgba(255,226,188,0.16)] transition-[border-color,background-color] duration-200 hover:border-[#F0B475]"
                  @click="toggleDropdown"
                >
                  <span class="min-w-0 truncate text-sm text-white sm:text-[15px]">
                    <span class="font-semibold">{{ packageDisplayTitle }}</span>
                    <span class="ml-1.5 text-xs font-normal text-ivory/75 sm:text-[13px]">
                      ({{ selectedTariff.guests }} • {{ selectedTariff.duration }})
                    </span>
                  </span>
                  <svg
                    aria-hidden="true"
                    class="h-4 w-4 shrink-0 text-[#E8B17A] transition-transform duration-200"
                    :class="dropdownOpen ? 'rotate-180' : ''"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
                  </svg>
                </button>

                <!-- Package & Tariff Popover (hidden scrollbar) -->
                <div
                  v-if="dropdownOpen"
                  role="listbox"
                  aria-label="Формат пен тарифті таңдау"
                  class="absolute top-full right-0 left-0 z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-white/18 bg-[#1B120E]/96 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.8)] backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  <div
                    v-for="group in packageGroups"
                    :key="group.id"
                    class="mb-1.5 last:mb-0"
                  >
                    <p class="px-3 py-1.5 text-[10px] font-semibold tracking-[0.18em] text-[#E0A974]/85 uppercase">
                      {{ group.label }}
                    </p>
                    <button
                      v-for="tariff in group.tariffs"
                      :key="tariff.id"
                      type="button"
                      role="option"
                      :aria-selected="state.packageId === group.id && state.tariffId === tariff.id"
                      class="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors duration-150 sm:text-[13px]"
                      :class="
                        state.packageId === group.id && state.tariffId === tariff.id
                          ? 'bg-terracotta/25 text-white'
                          : 'text-ivory/80 hover:bg-white/8 hover:text-white'
                      "
                      @click="chooseTariff(group.id, tariff.id)"
                    >
                      <span class="min-w-0 truncate">
                        <span class="font-medium">{{ tariff.label }}</span>
                        <span class="ml-1.5 text-[11px] text-ivory-muted">
                          {{ tariff.guests }} • {{ tariff.duration }}
                        </span>
                      </span>
                      <span class="shrink-0 font-medium text-[#F2AE66] tabular-nums">
                        {{ formatTenge(tariff.price) }}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Gift Mode Toggle Switch -->
              <div class="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
                <span class="text-xs font-medium text-ivory/90 sm:text-[13px]">
                  Сыйлыққа
                </span>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="state.mode === 'gift'"
                  aria-label="Сыйлық сертификаты режимі"
                  class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-200"
                  :class="
                    state.mode === 'gift'
                      ? 'border-[#F0B475]/80 bg-terracotta/40'
                      : 'border-white/25 bg-white/10 hover:border-white/40'
                  "
                  @click="toggleGiftMode"
                >
                  <span
                    aria-hidden="true"
                    class="h-4.5 w-4.5 rounded-full transition-[translate,background-color,box-shadow] duration-200"
                    :class="
                      state.mode === 'gift'
                        ? 'translate-x-5 bg-[#F2AE66] shadow-[0_0_12px_rgba(242,174,102,0.85)]'
                        : 'translate-x-0 bg-[#E0A974]/85'
                    "
                  />
                </button>
              </div>
            </div>

            <!-- Smooth Inline "Құнына кіреді (N)" Accordion (borderless, smooth grid-rows transition) -->
            <div class="mt-5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  :aria-expanded="featuresExpanded"
                  class="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-ivory/65 transition-colors duration-200 hover:text-ivory sm:text-[13px]"
                  @click="featuresExpanded = !featuresExpanded"
                >
                  <span>Құнына кіреді ({{ activeFeatureCount }})</span>
                  <svg
                    aria-hidden="true"
                    class="h-3.5 w-3.5 transition-transform duration-300"
                    :class="featuresExpanded ? 'rotate-180' : ''"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
                  </svg>
                </button>

                <span
                  v-if="state.mode === 'gift'"
                  class="rounded-full border border-[#E0A974]/35 bg-terracotta/15 px-2.5 py-0.5 text-[11px] text-[#F5D3AD]"
                >
                  Сертификат • 6 ай
                </span>
              </div>

              <div
                :aria-hidden="!featuresExpanded"
                class="grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out"
                :class="featuresExpanded ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'"
              >
                <div class="overflow-hidden">
                  <ul class="space-y-2.5 pt-3.5 text-xs sm:text-[13px]">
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
                            ? 'cursor-default text-ivory/80'
                            : isFeatureChecked(feature)
                              ? 'cursor-pointer text-white'
                              : 'cursor-pointer text-ivory/50 hover:text-ivory/80'
                        "
                        @click="toggleFeature(feature)"
                      >
                        <span
                          aria-hidden="true"
                          class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-[border-color,background-color,color] duration-200"
                          :class="
                            feature.required
                              ? 'border-white/25 bg-white/10 text-white/60'
                              : isFeatureChecked(feature)
                                ? 'border-[#E0A974] bg-terracotta/30 text-[#F4C08A]'
                                : 'border-white/30 bg-white/5 text-transparent group-hover:border-white/55'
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
                            class="ml-1.5 text-[11px] font-medium whitespace-nowrap text-[#E8B17A]/90 tabular-nums"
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
                </div>
              </div>
            </div>
          </div>

          <!-- 3 Shared Add-on Checkboxes -->
          <div class="mt-5 space-y-3 border-t border-white/10 pt-5">
            <button
              v-for="addon in addonEntries"
              :key="addon.id"
              type="button"
              role="checkbox"
              :aria-checked="state.addons[addon.id]"
              class="group flex w-full cursor-pointer items-center gap-3 text-left text-sm transition-colors duration-200 sm:text-[15px]"
              :class="state.addons[addon.id] ? 'text-white' : 'text-ivory/80 hover:text-white'"
              @click="toggleAddon(addon.id)"
            >
              <span
                aria-hidden="true"
                class="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-[border-color,background-color,color] duration-200"
                :class="
                  state.addons[addon.id]
                    ? 'border-[#E8B17A] bg-terracotta/25 text-[#F2AE66]'
                    : 'border-white/30 bg-white/[0.04] text-transparent group-hover:border-white/55'
                "
              >
                <svg
                  v-if="state.addons[addon.id]"
                  class="h-3.5 w-3.5"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.1"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                </svg>
              </span>

              <span class="min-w-0 flex-1">
                <span>{{ addon.label }}</span>
                <span class="ml-1.5 text-xs font-normal text-ivory-muted tabular-nums sm:text-[13px]">
                  (+{{ formatTenge(addon.price) }})
                </span>
              </span>
            </button>
          </div>
        </div>

        <!-- RIGHT PANEL: Interactive Calendar Picker, Horizontal Date Slider, Time Slots & Register CTA -->
        <div
          class="relative flex flex-col justify-between rounded-[24px] border border-white/18 bg-[#1E140F]/88 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,220,180,0.16)] sm:p-7 md:bg-[#1E140F]/68 md:backdrop-blur-xl"
          :class="calendarPickerOpen ? 'z-30' : 'z-10'"
        >
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#F0B475]/55 to-transparent"
          />

          <div>
            <!-- Interactive Month Header + Full Calendar Picker Popover -->
            <div class="flex items-center justify-between gap-3">
              <div ref="calendarPickerRef" class="relative">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  :aria-expanded="calendarPickerOpen"
                  aria-label="Күнтізбеден күн таңдау"
                  class="group inline-flex cursor-pointer items-center gap-2 rounded-xl border border-transparent px-2 py-1.5 -ml-2 text-white transition-[border-color,background-color] duration-200 hover:border-white/15 hover:bg-white/[0.06]"
                  @click="toggleCalendarPicker"
                >
                  <svg
                    aria-hidden="true"
                    class="h-4.5 w-4.5 text-[#E8B17A] transition-colors group-hover:text-[#F2AE66]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                  >
                    <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
                    <path stroke-linecap="round" d="M8 2.5v4M16 2.5v4M3 9.5h18" />
                  </svg>
                  <span class="text-sm font-semibold tracking-wide sm:text-[15px]">
                    {{ selectedMonthLabel }}
                  </span>
                  <svg
                    aria-hidden="true"
                    class="h-3.5 w-3.5 text-ivory-muted transition-transform duration-200"
                    :class="calendarPickerOpen ? 'rotate-180 text-[#F2AE66]' : ''"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  >
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 9l6 6 6-6" />
                  </svg>
                </button>

                <!-- Monthly Mini-Calendar Popover -->
                <Transition
                  enter-active-class="transition-[opacity,translate] duration-150 ease-out"
                  enter-from-class="opacity-0 -translate-y-1"
                  enter-to-class="opacity-100 translate-y-0"
                  leave-active-class="transition-[opacity,translate] duration-120 ease-in"
                  leave-from-class="opacity-100 translate-y-0"
                  leave-to-class="opacity-0 -translate-y-1"
                >
                  <div
                    v-if="calendarPickerOpen"
                    role="dialog"
                    aria-label="Айлық күнтізбе"
                    class="absolute top-full left-0 z-30 mt-2 w-[276px] rounded-2xl border border-white/18 bg-[#1B120E]/96 p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:w-[296px]"
                  >
                    <div class="mb-3 flex items-center justify-between">
                      <button
                        type="button"
                        aria-label="Алдыңғы ай"
                        :disabled="isPickerAtMinMonth"
                        class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-white transition hover:border-white/35 disabled:pointer-events-none disabled:opacity-30"
                        @click="shiftPickerMonth(-1)"
                      >
                        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
                        </svg>
                      </button>
                      <p class="text-xs font-semibold tracking-wide text-white">
                        {{ pickerMonthLabel }}
                      </p>
                      <button
                        type="button"
                        aria-label="Келесі ай"
                        :disabled="isPickerAtMaxMonth"
                        class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-white transition hover:border-white/35 disabled:pointer-events-none disabled:opacity-30"
                        @click="shiftPickerMonth(1)"
                      >
                        <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
                        </svg>
                      </button>
                    </div>

                    <div class="mb-1.5 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-ivory-muted">
                      <span v-for="weekday in PICKER_WEEKDAYS" :key="weekday">{{ weekday }}</span>
                    </div>

                    <div class="grid grid-cols-7 gap-1">
                      <template v-for="cell in pickerCells" :key="cell.key">
                        <span v-if="!cell.iso" class="h-8" />
                        <button
                          v-else
                          type="button"
                          :disabled="cell.isPast"
                          class="flex h-8 w-full items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors duration-150"
                          :class="
                            cell.isPast
                              ? 'cursor-not-allowed text-white/25'
                              : state.selectedDate === cell.iso
                                ? 'cursor-pointer border border-[#F0B475] bg-terracotta/45 font-semibold text-white shadow-[0_0_12px_rgba(240,180,117,0.35)]'
                                : cell.isToday
                                  ? 'cursor-pointer border border-[#E0A974]/45 bg-white/[0.06] text-[#F2AE66] hover:bg-white/12'
                                  : 'cursor-pointer text-ivory/85 hover:bg-white/10 hover:text-white'
                          "
                          @click="pickDateFromCalendar(cell.iso)"
                        >
                          {{ cell.dayNumber }}
                        </button>
                      </template>
                    </div>
                  </div>
                </Transition>
              </div>

              <!-- Mobile Quick Slide Arrows -->
              <div class="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  aria-label="Алдыңғы күндер"
                  :disabled="!canScrollLeft"
                  class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/18 bg-white/[0.06] text-white transition hover:border-white/40 disabled:pointer-events-none disabled:opacity-30"
                  @click="scrollSliderBy(-1)"
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label="Келесі күндер"
                  :disabled="!canScrollRight"
                  class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/18 bg-white/[0.06] text-white transition hover:border-white/40 disabled:pointer-events-none disabled:opacity-30"
                  @click="scrollSliderBy(1)"
                >
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>

            <!-- Horizontal Draggable & Scrollable Date Slider -->
            <div class="mt-3.5 flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                aria-label="Алдыңғы күндер"
                :disabled="!canScrollLeft"
                class="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/[0.05] text-white transition hover:border-white/40 hover:bg-white/10 disabled:pointer-events-none disabled:opacity-30 sm:flex"
                @click="scrollSliderBy(-1)"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
                </svg>
              </button>

              <div
                ref="sliderTrackRef"
                role="radiogroup"
                aria-label="Күн таңдау слайдері"
                class="relative flex flex-1 items-center gap-2 overflow-x-auto px-0.5 py-2 select-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                :class="isDraggingSlider ? 'cursor-grabbing' : 'cursor-grab'"
                @scroll.passive="updateSliderEdges"
                @pointerdown="onSliderPointerDown"
              >
                <button
                  v-for="day in sliderDays"
                  :key="day.iso"
                  :data-date="day.iso"
                  type="button"
                  role="radio"
                  :aria-checked="state.selectedDate === day.iso"
                  :aria-disabled="day.isPast ? 'true' : undefined"
                  :tabindex="day.isPast ? -1 : 0"
                  class="flex min-h-[78px] w-[62px] shrink-0 flex-col items-center justify-center rounded-xl border px-1 py-2 transition-[border-color,background-color,box-shadow,opacity] duration-200 sm:min-h-[84px] sm:w-[66px]"
                  :class="
                    day.isPast
                      ? 'pointer-events-none border-white/8 bg-white/[0.03] text-white/30 opacity-55'
                      : state.selectedDate === day.iso
                        ? 'cursor-pointer border-[#F0B475] bg-gradient-to-b from-[#E59E55]/45 to-[#9B5427]/45 text-white shadow-[0_0_20px_rgba(229,158,85,0.4),inset_0_1px_0_rgba(255,232,200,0.35)]'
                        : 'cursor-pointer border-white/14 bg-white/[0.06] text-ivory hover:border-white/35 hover:bg-white/12'
                  "
                  @click="handleSliderDateClick(day)"
                >
                  <span class="text-base leading-none font-semibold tabular-nums sm:text-lg">
                    {{ day.dayNumber }}
                  </span>
                  <span
                    class="mt-1.5 text-[11px] leading-none"
                    :class="state.selectedDate === day.iso ? 'text-white/90' : 'text-ivory-muted'"
                  >
                    {{ day.weekdayShort }}
                  </span>
                  <span
                    v-if="day.isToday"
                    class="mt-1 text-[9px] leading-none font-medium sm:text-[10px]"
                    :class="state.selectedDate === day.iso ? 'text-[#FFE2BE]' : 'text-[#E0A974]'"
                  >
                    Бүгін
                  </span>
                  <span
                    v-else-if="day.dayNumber === 1"
                    class="mt-1 text-[9px] leading-none font-medium text-[#E0A974]/85 sm:text-[10px]"
                  >
                    {{ day.monthShort }}
                  </span>
                </button>
              </div>

              <button
                type="button"
                aria-label="Келесі күндер"
                :disabled="!canScrollRight"
                class="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/[0.05] text-white transition hover:border-white/40 hover:bg-white/10 disabled:pointer-events-none disabled:opacity-30 sm:flex"
                @click="scrollSliderBy(1)"
              >
                <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>

            <!-- Time Slot Pills -->
            <div
              role="radiogroup"
              aria-label="Уақыт таңдау"
              class="mt-4 flex flex-wrap items-center gap-2.5"
            >
              <button
                v-for="slot in siteConfig.timeSlots"
                :key="slot"
                type="button"
                role="radio"
                :aria-checked="effectiveSelectedTime === slot"
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium tabular-nums transition-[border-color,background-color,box-shadow,color] duration-200 sm:text-[13px]"
                :class="
                  effectiveSelectedTime === slot
                    ? 'border-[#F0B475] bg-gradient-to-b from-[#D98B45]/30 to-[#8F4B22]/30 text-white shadow-[0_0_20px_rgba(240,180,117,0.28)]'
                    : 'border-white/16 bg-white/[0.05] text-ivory/80 hover:border-white/35 hover:text-white'
                "
                @click="state.selectedTime = slot"
              >
                <span>{{ slot }}</span>
                <template v-if="effectiveSelectedTime === slot">
                  <span aria-hidden="true" class="text-white/55">•</span>
                  <span>Таңдалды</span>
                  <svg
                    aria-hidden="true"
                    class="h-3.5 w-3.5 text-[#F6A54C]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12.9 2.3c.4 2.8-1.4 4.7-2.6 6.2-1.2 1.5-2.1 2.7-2.1 4.4 0 1.4.8 2.6 2 3.1-.5-1-.3-2.2.5-3.1.8-.9 1.6-1.7 1.9-2.8 1.5 1.3 2.7 3 2.7 5.2 0 1.3-.5 2.5-1.4 3.4 2.8-.9 4.8-3.6 4.8-6.8 0-4.2-3.1-7.4-5.8-9.6ZM12 22a6.8 6.8 0 0 1-6.8-6.8c0-3.2 2-5.6 3.7-7.6.6-.7 1.2-1.4 1.6-2.2-.3 2 .4 3.2 1.1 4.2-1.4 1.3-2.1 2.7-2.1 4.4 0 2.5 2 4.5 4.5 4.5-.6 1.9-2 3.5-2 3.5Z" />
                  </svg>
                </template>
              </button>
            </div>
          </div>

          <!-- Total Price & Primary CTA -->
          <div class="mt-6 flex flex-col gap-4 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p class="text-2xl font-bold tracking-tight text-[#F2AE66] tabular-nums [text-shadow:0_0_22px_rgba(242,174,102,0.28)] sm:text-[30px]">
              {{ formatTenge(totalPrice) }}
            </p>

            <button
              type="button"
              class="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#F6C892]/55 bg-gradient-to-b from-[#E7A15C] via-[#CD7C3F] to-[#A95D2B] px-9 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_12px_30px_rgba(196,116,72,0.42),inset_0_1px_0_rgba(255,235,205,0.45)] transition-[filter,box-shadow] duration-200 hover:brightness-110 active:brightness-95"
              @click="openCheckout"
            >
              <span>Тіркелу</span>
              <svg
                aria-hidden="true"
                class="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-5-5 5 5-5 5" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <!-- Minimalist Footer -->
      <footer class="mt-16 border-t border-white/10 py-6 text-center text-xs text-ivory-muted sm:mt-20">
        <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
          <span class="inline-flex items-center gap-1.5 text-ivory/80">
            <svg
              aria-hidden="true"
              class="h-3.5 w-3.5 text-[#E0A974]"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
            </svg>
            <span>{{ siteConfig.brand.address }}</span>
          </span>
          <span aria-hidden="true" class="text-white/25">•</span>
          <span>{{ siteConfig.brand.parkingNote }}</span>
          <span aria-hidden="true" class="text-white/25">•</span>
          <span>© {{ siteConfig.brand.name }} {{ siteConfig.brand.copyrightYear }}</span>
        </div>
      </footer>
    </div>

    <BookingModal v-if="isCheckoutOpen" @close="isCheckoutOpen = false" />
  </section>
</template>
