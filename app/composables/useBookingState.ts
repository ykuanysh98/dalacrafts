import {
  type AudienceId,
  type BookingAddonId,
  type BookingMode,
  type PackageId,
  type TariffFeature,
  type TimeSlot,
} from '~/data/siteConfig'

export interface BookingState {
  audience: AudienceId | null
  packageId: PackageId
  tariffId: string
  mode: BookingMode
  featureOverrides: Record<string, boolean>
  addons: Record<BookingAddonId, boolean>
  selectedDate: string
  selectedTime: TimeSlot
}

const ALMATY_TIMEZONE = 'Asia/Almaty'

const MODE_LABELS: Record<BookingMode, string> = {
  self: 'Өзіме',
  gift: 'Сыйлыққа',
}

const KAZAKH_MONTHS_GENITIVE = [
  'қаңтар',
  'ақпан',
  'наурыз',
  'сәуір',
  'мамыр',
  'маусым',
  'шілде',
  'тамыз',
  'қыркүйек',
  'қазан',
  'қараша',
  'желтоқсан',
] as const

export function getAlmatyTodayIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ALMATY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const year = parts.find((part) => part.type === 'year')?.value ?? '2026'
  const month = parts.find((part) => part.type === 'month')?.value ?? '01'
  const day = parts.find((part) => part.type === 'day')?.value ?? '01'
  return `${year}-${month}-${day}`
}

export function formatKazakhDate(isoDate: string): string {
  const [, month, day] = isoDate.split('-').map(Number)
  if (!month || !day) return isoDate
  return `${day} ${KAZAKH_MONTHS_GENITIVE[month - 1] ?? ''}`.trim()
}

export function formatTenge(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`
}

export function useBookingState() {
  const { config: siteConfig } = useSiteConfig()

  const state = useState<BookingState>('booking-state', () => ({
    audience: null,
    packageId: 'couple',
    tariffId: siteConfig.value.packages.couple.tariffs[0].id,
    mode: 'self',
    featureOverrides: {},
    addons: {
      coloredGlaze: true,
      photoVideo: false,
      romanticTable: false,
    },
    selectedDate: getAlmatyTodayIso(),
    selectedTime: siteConfig.value.timeSlots.includes('16:30')
      ? '16:30'
      : siteConfig.value.timeSlots[0],
  }))

  const selectedPackage = computed(() => siteConfig.value.packages[state.value.packageId])

  const effectiveSelectedTime = computed(() =>
    siteConfig.value.timeSlots.includes(state.value.selectedTime)
      ? state.value.selectedTime
      : siteConfig.value.timeSlots[0],
  )

  const selectedTariff = computed(
    () =>
      selectedPackage.value.tariffs.find((tariff) => tariff.id === state.value.tariffId) ??
      selectedPackage.value.tariffs[0],
  )

  function isFeatureChecked(feature: TariffFeature): boolean {
    if (feature.required) return true
    return state.value.featureOverrides[feature.id] ?? feature.defaultChecked
  }

  function toggleFeature(feature: TariffFeature) {
    if (feature.required) return
    state.value.featureOverrides = {
      ...state.value.featureOverrides,
      [feature.id]: !isFeatureChecked(feature),
    }
  }

  function toggleAddon(addonId: BookingAddonId) {
    state.value.addons = {
      ...state.value.addons,
      [addonId]: !state.value.addons[addonId],
    }
  }

  const activeFeatureCount = computed(
    () => selectedTariff.value.features.filter((feature) => isFeatureChecked(feature)).length,
  )

  const effectiveTariffPrice = computed(() => {
    let price = selectedTariff.value.price
    for (const feature of selectedTariff.value.features) {
      if (feature.required || feature.priceDelta <= 0) continue
      const checked = isFeatureChecked(feature)
      if (feature.defaultChecked && !checked) price -= feature.priceDelta
      if (!feature.defaultChecked && checked) price += feature.priceDelta
    }
    return Math.max(0, price)
  })

  const activeAddonsList = computed(() =>
    (Object.keys(siteConfig.value.addons) as BookingAddonId[])
      .filter((id) => state.value.addons[id])
      .map((id) => siteConfig.value.addons[id]),
  )

  const totalPrice = computed(() => {
    const addonsTotal = activeAddonsList.value.reduce((sum, addon) => sum + addon.price, 0)
    return effectiveTariffPrice.value + addonsTotal
  })

  function selectAudience(audience: AudienceId) {
    const nextTariffId = siteConfig.value.packages[audience].tariffs[0].id
    const changed = state.value.packageId !== audience || state.value.tariffId !== nextTariffId
    state.value.audience = audience
    state.value.packageId = audience
    state.value.tariffId = nextTariffId
    state.value.mode = audience === 'gift' ? 'gift' : 'self'
    if (changed) state.value.featureOverrides = {}
  }

  function selectTariff(tariffId: string) {
    if (state.value.tariffId === tariffId) return
    state.value.tariffId = tariffId
    state.value.featureOverrides = {}
  }

  function selectPackageTariff(packageId: PackageId, tariffId: string) {
    const changed = state.value.packageId !== packageId || state.value.tariffId !== tariffId
    state.value.audience = packageId
    state.value.packageId = packageId
    state.value.tariffId = tariffId
    if (packageId === 'gift') state.value.mode = 'gift'
    if (changed) state.value.featureOverrides = {}
  }

  function setBookingDate(isoDate: string) {
    state.value.selectedDate = isoDate
  }

  const whatsappMessage = computed(() => {
    const addonsText =
      activeAddonsList.value.length > 0
        ? activeAddonsList.value.map((addon) => addon.label).join(', ')
        : 'Жоқ'
    const activeExtras = selectedTariff.value.features
      .filter((feature) => !feature.required && !feature.defaultChecked && isFeatureChecked(feature))
      .map((feature) => feature.label)
    const excludedDefaults = selectedTariff.value.features
      .filter((feature) => !feature.required && feature.defaultChecked && !isFeatureChecked(feature))
      .map((feature) => feature.label)

    const optionNotes: string[] = []
    if (activeExtras.length > 0) optionNotes.push(`+${activeExtras.join(', ')}`)
    if (excludedDefaults.length > 0) optionNotes.push(`алынды: ${excludedDefaults.join(', ')}`)
    const featuresPart = optionNotes.length > 0 ? ` [${optionNotes.join('; ')}]` : ''

    return (
      `Сәлеметсіз бе! ${siteConfig.value.brand.name} шеберханасына жазылғым келеді. ` +
      `Формат: ${selectedPackage.value.label} (${selectedTariff.value.label})${featuresPart}, ` +
      `Режим: ${MODE_LABELS[state.value.mode]}, ` +
      `Қосымша: ${addonsText}, ` +
      `Күні мен уақыты: ${formatKazakhDate(state.value.selectedDate)}, ${effectiveSelectedTime.value}. ` +
      `Жалпы сома: ${formatTenge(totalPrice.value)}.`
    )
  })

  const whatsappUrl = computed(
    () =>
      `https://wa.me/${siteConfig.value.contacts.whatsappPhone}?text=${encodeURIComponent(whatsappMessage.value)}`,
  )

  return {
    state,
    selectedPackage,
    selectedTariff,
    effectiveSelectedTime,
    effectiveTariffPrice,
    activeFeatureCount,
    activeAddonsList,
    totalPrice,
    isFeatureChecked,
    toggleFeature,
    toggleAddon,
    selectAudience,
    selectTariff,
    selectPackageTariff,
    setBookingDate,
    whatsappMessage,
    whatsappUrl,
  }
}
