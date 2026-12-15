import {
  SITE_CONFIG,
  type AudienceId,
  type BookingMode,
  type PackageId,
  type TimeSlot,
} from '~/data/siteConfig'

export interface BookingState {
  audience: AudienceId | null
  packageId: PackageId
  mode: BookingMode
  addons: {
    coloredGlaze: boolean
    photoVideo: boolean
  }
  selectedTime: TimeSlot
}

const MODE_LABELS: Record<BookingMode, string> = {
  self: 'Өзіме',
  gift: 'Сыйлыққа',
}

export function formatTenge(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`
}

export function useBookingState() {
  const state = useState<BookingState>('booking-state', () => ({
    audience: null,
    packageId: 'couple',
    mode: 'self',
    addons: {
      coloredGlaze: false,
      photoVideo: false,
    },
    selectedTime: '15:00',
  }))

  const selectedPackage = computed(() => SITE_CONFIG.packages[state.value.packageId])

  const totalPrice = computed(() => {
    let total = selectedPackage.value.price
    if (state.value.addons.coloredGlaze) total += SITE_CONFIG.addons.coloredGlaze.price
    if (state.value.addons.photoVideo) total += SITE_CONFIG.addons.photoVideo.price
    return total
  })

  function selectAudience(audience: AudienceId) {
    state.value.audience = audience
    if (audience === 'gift') {
      state.value.mode = 'gift'
      return
    }
    state.value.packageId = audience
    state.value.mode = 'self'
  }

  const whatsappMessage = computed(() => {
    const activeAddons: string[] = []
    if (state.value.addons.coloredGlaze) activeAddons.push(SITE_CONFIG.addons.coloredGlaze.label)
    if (state.value.addons.photoVideo) activeAddons.push(SITE_CONFIG.addons.photoVideo.label)

    const addonsText = activeAddons.length > 0 ? activeAddons.join(', ') : 'Жоқ'
    return (
      `Сәлеметсіз бе! ${SITE_CONFIG.brand.name} шеберханасына жазылғым келеді. ` +
      `Формат: ${selectedPackage.value.label}, ` +
      `Режим: ${MODE_LABELS[state.value.mode]}, ` +
      `Қосымша: ${addonsText}, ` +
      `Уақыт: ${state.value.selectedTime}. ` +
      `Жалпы сома: ${formatTenge(totalPrice.value)}.`
    )
  })

  const whatsappUrl = computed(
    () =>
      `https://wa.me/${SITE_CONFIG.contacts.whatsappPhone}?text=${encodeURIComponent(whatsappMessage.value)}`,
  )

  return {
    state,
    selectedPackage,
    totalPrice,
    selectAudience,
    whatsappMessage,
    whatsappUrl,
  }
}

