<script setup lang="ts">
const { config: siteConfig } = useSiteConfig()

type ModalTab = 'payment' | 'manager'
type PaymentView = 'kaspi' | 'card'

interface PaymentReceipt {
  orderId: string
  paidAt: string
  methodLabel: string
  customerPhone: string
  email: string
  emailSent: boolean
  packageLabel: string
  tariffLabel: string
  isGift: boolean
  dateLabel: string
  timeLabel: string
  optionsSummary: string[]
  total: number
}

const emit = defineEmits<{
  close: []
}>()

const {
  state,
  selectedPackage,
  selectedTariff,
  effectiveSelectedTime,
  activeAddonsList,
  totalPrice,
  isFeatureChecked,
  whatsappUrl,
} = useBookingState()

const QR_MATRIX: readonly string[] = [
  '111111101011001111111',
  '100000100100101000001',
  '101110101101001011101',
  '101110100010101011101',
  '101110101011001011101',
  '100000100100101000001',
  '111111101010101111111',
  '000000001101000000000',
  '101101110000011010110',
  '010010010000000101001',
  '110101100000011100101',
  '001011010000001011010',
  '101100100000010101101',
  '000000001011010010010',
  '111111100100101101001',
  '100000101011010010110',
  '101110100101101011001',
  '101110101100010100110',
  '101110100010111010101',
  '100000101101000101001',
  '111111101010110010111',
]

const qrModules = QR_MATRIX.flatMap((row, y) =>
  [...row].flatMap((cell, x) => (cell === '1' ? [{ x, y }] : [])),
)

const activeTab = ref<ModalTab>('payment')
const paymentView = ref<PaymentView>('kaspi')
const isProcessing = ref(false)
const copiedReceipt = ref(false)
const formError = ref('')
const receiptEmailError = ref('')

const customerPhone = ref('')
const customerEmail = ref('')

const cardNumber = ref('')
const cardExpiry = ref('')
const cardCvv = ref('')

const receipt = ref<PaymentReceipt | null>(null)
const receiptEmailInput = ref('')

let previousOverflow = ''
let processingTimer: ReturnType<typeof setTimeout> | null = null
let copyResetTimer: ReturnType<typeof setTimeout> | null = null

const formattedDate = computed(() => formatKazakhDate(state.value.selectedDate))

const selectedOptionsList = computed(() => {
  const items: string[] = []
  for (const feature of selectedTariff.value.features) {
    if (!feature.required && !feature.defaultChecked && isFeatureChecked(feature)) {
      items.push(feature.label)
    }
  }
  for (const addon of activeAddonsList.value) {
    items.push(addon.label)
  }
  return items
})

const receiptWhatsappUrl = computed(() => {
  if (!receipt.value) return whatsappUrl.value
  const r = receipt.value
  const text =
    `Сәлеметсіз бе! ${siteConfig.value.brand.name} шеберханасына төлем жасадым.\n` +
    `Чек №: ${r.orderId}\n` +
    `Телефон: ${r.customerPhone}\n` +
    `Формат: ${r.packageLabel} (${r.tariffLabel})${r.isGift ? ' — Сыйлыққа' : ''}\n` +
    `Күні мен уақыты: ${r.dateLabel}, ${r.timeLabel}\n` +
    `Сома: ${formatTenge(r.total)} (${r.methodLabel})`
  return `https://wa.me/${siteConfig.value.contacts.whatsappPhone}?text=${encodeURIComponent(text)}`
})

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function switchPaymentView(view: PaymentView) {
  paymentView.value = view
  formError.value = ''
}

function onPhoneInput(event: Event) {
  const input = event.target as HTMLInputElement
  let digits = input.value.replace(/\D/g, '')
  if (digits.startsWith('8')) digits = `7${digits.slice(1)}`
  if (digits.length > 0 && !digits.startsWith('7')) digits = `7${digits}`
  digits = digits.slice(0, 11)

  let formatted = ''
  if (digits.length > 0) {
    formatted = `+${digits[0]}`
    if (digits.length > 1) formatted += ` (${digits.slice(1, 4)}`
    if (digits.length > 4) formatted += `) ${digits.slice(4, 7)}`
    if (digits.length > 7) formatted += `-${digits.slice(7, 9)}`
    if (digits.length > 9) formatted += `-${digits.slice(9, 11)}`
  }
  customerPhone.value = formatted
  input.value = formatted
}

function onCardNumberInput(event: Event) {
  const input = event.target as HTMLInputElement
  const formatted = input.value.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')
  cardNumber.value = formatted
  input.value = formatted
}

function onCardExpiryInput(event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, 4)
  const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
  cardExpiry.value = formatted
  input.value = formatted
}

function onCardCvvInput(event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, 3)
  cardCvv.value = digits
  input.value = digits
}

function validateContactFields(): boolean {
  formError.value = ''
  if (customerPhone.value.replace(/\D/g, '').length < 11) {
    formError.value = 'Телефон нөміріңізді толық енгізіңіз'
    return false
  }
  if (customerEmail.value.trim() && !isValidEmail(customerEmail.value)) {
    formError.value = 'Email мекенжайын дұрыс форматта жазыңыз'
    return false
  }
  return true
}

function formatAlmatyNow(): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Almaty',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return `${formatKazakhDate(getAlmatyTodayIso())}, ${formatter.format(new Date())}`
}

function createOrderId(): string {
  const randomCode = Math.floor(1000 + Math.random() * 9000)
  return `DC-${siteConfig.value.brand.copyrightYear}-${randomCode}`
}

function finalizePayment(methodLabel: string) {
  if (isProcessing.value) return
  isProcessing.value = true
  formError.value = ''

  const snapshotPhone = customerPhone.value.trim()
  const snapshotEmail = customerEmail.value.trim()
  const snapshotTotal = totalPrice.value
  const snapshotPackage = selectedPackage.value.label
  const snapshotTariff = selectedTariff.value.label
  const snapshotGift = state.value.mode === 'gift'
  const snapshotDate = formattedDate.value
  const snapshotTime = effectiveSelectedTime.value
  const snapshotOptions = [...selectedOptionsList.value]

  processingTimer = setTimeout(() => {
    receipt.value = {
      orderId: createOrderId(),
      paidAt: formatAlmatyNow(),
      methodLabel,
      customerPhone: snapshotPhone,
      email: snapshotEmail,
      emailSent: Boolean(snapshotEmail),
      packageLabel: snapshotPackage,
      tariffLabel: snapshotTariff,
      isGift: snapshotGift,
      dateLabel: snapshotDate,
      timeLabel: snapshotTime,
      optionsSummary: snapshotOptions,
      total: snapshotTotal,
    }
    receiptEmailInput.value = snapshotEmail
    cardNumber.value = ''
    cardExpiry.value = ''
    cardCvv.value = ''
    isProcessing.value = false
    processingTimer = null
  }, 550)
}

function submitKaspiPayment() {
  if (!validateContactFields()) return
  finalizePayment('Kaspi QR')
}

function submitCardPayment() {
  if (!validateContactFields()) return
  const rawCard = cardNumber.value.replace(/\D/g, '')
  if (rawCard.length !== 16) {
    formError.value = 'Карта нөмірі 16 саннан тұруы керек'
    return
  }
  const [monthStr, yearStr] = cardExpiry.value.split('/')
  const month = Number(monthStr)
  const fullYear = 2000 + Number(yearStr)
  if (!monthStr || !yearStr || yearStr.length !== 2 || month < 1 || month > 12) {
    formError.value = 'Мерзімін дұрыс енгізіңіз (MM/YY)'
    return
  }
  const [curYear = 2026, curMonth = 1] = getAlmatyTodayIso().split('-').map(Number)
  if (fullYear < curYear || (fullYear === curYear && month < curMonth)) {
    formError.value = 'Картаның мерзімі өтіп кеткен'
    return
  }
  if (cardCvv.value.length !== 3) {
    formError.value = '3 таңбалы CVV кодын енгізіңіз'
    return
  }
  finalizePayment(`Карта •••• ${rawCard.slice(-4)}`)
}

function sendReceiptToEmail() {
  if (!receipt.value) return
  receiptEmailError.value = ''
  const targetEmail = receiptEmailInput.value.trim()
  if (!isValidEmail(targetEmail)) {
    receiptEmailError.value = 'Жарамды email енгізіңіз'
    return
  }
  receipt.value = {
    ...receipt.value,
    email: targetEmail,
    emailSent: true,
  }
}

async function copyReceiptText() {
  if (!receipt.value) return
  const r = receipt.value
  const lines = [
    `${siteConfig.value.brand.name} — Төлем чегі`,
    `Чек №: ${r.orderId}`,
    `Уақыты: ${r.paidAt}`,
    `Телефон: ${r.customerPhone}`,
    `Формат: ${r.packageLabel} • ${r.tariffLabel}${r.isGift ? ' (Сыйлыққа)' : ''}`,
    `Сеанс: ${r.dateLabel}, ${r.timeLabel}`,
    r.optionsSummary.length > 0 ? `Опциялар: ${r.optionsSummary.join(', ')}` : '',
    `Төлем: ${r.methodLabel}`,
    `Сомасы: ${formatTenge(r.total)}`,
    `Мекенжай: ${siteConfig.value.brand.address}`,
  ].filter(Boolean)

  try {
    await navigator.clipboard.writeText(lines.join('\n'))
    copiedReceipt.value = true
    if (copyResetTimer) clearTimeout(copyResetTimer)
    copyResetTimer = setTimeout(() => {
      copiedReceipt.value = false
      copyResetTimer = null
    }, 2200)
  } catch {
    copiedReceipt.value = false
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
}

onMounted(() => {
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow
  document.removeEventListener('keydown', handleKeydown)
  if (processingTimer) {
    clearTimeout(processingTimer)
    processingTimer = null
  }
  if (copyResetTimer) {
    clearTimeout(copyResetTimer)
    copyResetTimer = null
  }
})
</script>

<template>
  <Teleport to="body">
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Тіркелу және төлем терезесі"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      @click.self="emit('close')"
    >
      <div
        class="relative flex max-h-[90dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-[24px] border border-white/15 bg-[#1B120E]/96 text-ivory shadow-[0_32px_80px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,220,180,0.14)]"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold/55 to-transparent"
        />

        <!-- Minimalist Underline Tab Bar + Close -->
        <header class="flex items-center justify-between gap-4 border-b border-white/10 px-5 pt-4">
          <div role="tablist" aria-label="Тіркелу бөлімдері" class="flex items-center gap-6">
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'payment'"
              class="relative cursor-pointer pb-3.5 text-xs font-medium tracking-wide transition-colors duration-200 sm:text-[13px]"
              :class="activeTab === 'payment' ? 'text-white' : 'text-ivory/50 hover:text-ivory/85'"
              @click="activeTab = 'payment'"
            >
              <span>Төлем</span>
              <span
                v-if="activeTab === 'payment'"
                aria-hidden="true"
                class="absolute inset-x-0 bottom-0 h-[1.5px] bg-gold-bright"
              />
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="activeTab === 'manager'"
              class="relative cursor-pointer pb-3.5 text-xs font-medium tracking-wide transition-colors duration-200 sm:text-[13px]"
              :class="activeTab === 'manager' ? 'text-white' : 'text-ivory/50 hover:text-ivory/85'"
              @click="activeTab = 'manager'"
            >
              <span>Менеджермен байланыс</span>
              <span
                v-if="activeTab === 'manager'"
                aria-hidden="true"
                class="absolute inset-x-0 bottom-0 h-[1.5px] bg-gold-bright"
              />
            </button>
          </div>

          <button
            type="button"
            aria-label="Терезені жабу"
            class="mb-3 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ivory/55 transition-colors hover:bg-white/8 hover:text-white"
            @click="emit('close')"
          >
            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <!-- Scrollable Body -->
        <div class="overflow-y-auto px-5 py-5 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
          <!-- TAB 1: PAYMENT / RECEIPT -->
          <div v-if="activeTab === 'payment'">
            <!-- PAID RECEIPT VIEW -->
            <div v-if="receipt" class="space-y-4">
              <div class="text-center">
                <span
                  aria-hidden="true"
                  class="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/12 text-emerald-400"
                >
                  <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <h3 class="mt-2.5 text-base font-semibold text-white">
                  Төлем расталды
                </h3>
                <p class="mt-0.5 text-[11px] text-ivory-muted tabular-nums">
                  {{ receipt.orderId }} • {{ receipt.paidAt }}
                </p>
              </div>

              <!-- Clean Screenshot-Ready Ticket Details -->
              <dl class="space-y-2 border-y border-dashed border-white/15 py-4 text-xs sm:text-[13px]">
                <div class="flex justify-between gap-4">
                  <dt class="text-ivory-muted">Формат</dt>
                  <dd class="text-right font-medium text-white">
                    {{ receipt.packageLabel }} · {{ receipt.tariffLabel }}
                    <span v-if="receipt.isGift" class="text-gold"> (Сыйлыққа)</span>
                  </dd>
                </div>
                <div class="flex justify-between gap-4">
                  <dt class="text-ivory-muted">Сеанс</dt>
                  <dd class="text-right font-medium text-white tabular-nums">
                    {{ receipt.dateLabel }}, {{ receipt.timeLabel }}
                  </dd>
                </div>
                <div class="flex justify-between gap-4">
                  <dt class="text-ivory-muted">Телефон</dt>
                  <dd class="text-right text-ivory/90 tabular-nums">
                    {{ receipt.customerPhone }}
                  </dd>
                </div>
                <div v-if="receipt.optionsSummary.length > 0" class="flex justify-between gap-4">
                  <dt class="text-ivory-muted">Қосымша</dt>
                  <dd class="text-right text-ivory/85">
                    {{ receipt.optionsSummary.join(', ') }}
                  </dd>
                </div>
                <div class="flex justify-between gap-4">
                  <dt class="text-ivory-muted">Төлем</dt>
                  <dd class="text-right text-ivory/90">{{ receipt.methodLabel }}</dd>
                </div>
                <div class="flex items-baseline justify-between gap-4 pt-2">
                  <dt class="text-ivory">Төленді</dt>
                  <dd class="text-lg font-bold text-gold-bright tabular-nums">
                    {{ formatTenge(receipt.total) }}
                  </dd>
                </div>
              </dl>

              <!-- Email Receipt Line / Hint -->
              <div v-if="receipt.emailSent" class="text-center text-xs">
                <p class="text-emerald-400">
                  Чек {{ receipt.email }} поштасына жолданды
                </p>
                <p class="mt-0.5 text-[11px] text-ivory-muted">
                  Скриншот жасап сақтап қоюға да болады
                </p>
              </div>
              <div v-else class="space-y-2">
                <div class="flex gap-2">
                  <input
                    v-model="receiptEmailInput"
                    type="email"
                    aria-label="Чек жіберетін email"
                    placeholder="Поштаға жіберу: name@example.com"
                    class="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder-white/35 outline-none transition focus:border-gold"
                  >
                  <button
                    type="button"
                    class="shrink-0 cursor-pointer rounded-xl border border-gold/50 bg-gold/15 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-gold/25"
                    @click="sendReceiptToEmail"
                  >
                    Жіберу
                  </button>
                </div>
                <p v-if="receiptEmailError" class="text-[11px] text-rose-400">
                  {{ receiptEmailError }}
                </p>
                <p v-else class="text-center text-[11px] text-ivory-muted">
                  немесе осы чекті скриншот жасап сақтап алыңыз
                </p>
              </div>

              <!-- Actions -->
              <div class="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  class="cursor-pointer rounded-xl border border-white/15 bg-white/[0.05] py-2.5 text-xs font-medium text-white transition hover:border-white/35"
                  @click="copyReceiptText"
                >
                  {{ copiedReceipt ? '✓ Көшірілді' : 'Көшіріп алу' }}
                </button>
                <a
                  :href="receiptWhatsappUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] py-2.5 text-xs font-medium text-emerald-300 transition hover:border-emerald-400/45"
                >
                  WhatsApp-қа жіберу
                </a>
              </div>
            </div>

            <!-- MINIMALIST CHECKOUT VIEW -->
            <div v-else class="space-y-4">
              <!-- Single-Line Borderless Summary -->
              <div class="flex items-baseline justify-between gap-3 border-b border-white/10 pb-3.5">
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium text-white">
                    {{ selectedPackage.label }}
                    <span class="text-ivory-muted">· {{ selectedTariff.label }}</span>
                    <span v-if="state.mode === 'gift'" class="ml-1.5 text-[11px] text-gold">Сыйлыққа</span>
                  </p>
                  <p class="mt-0.5 text-xs text-ivory-muted tabular-nums">
                    {{ formattedDate }}, {{ state.selectedTime }}
                    <span v-if="selectedOptionsList.length > 0">
                      • +{{ selectedOptionsList.length }} опция
                    </span>
                  </p>
                </div>
                <p class="shrink-0 text-xl font-bold text-gold-bright tabular-nums">
                  {{ formatTenge(totalPrice) }}
                </p>
              </div>

              <!-- Compact 1-Row Contact Fields -->
              <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  :value="customerPhone"
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  aria-label="Телефон нөмірі"
                  placeholder="+7 (707) 000-00-00"
                  class="w-full rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder-white/40 tabular-nums outline-none transition focus:border-gold sm:text-[13px]"
                  @input="onPhoneInput"
                >
                <input
                  v-model="customerEmail"
                  type="email"
                  autocomplete="email"
                  aria-label="Email (чек үшін, міндетті емес)"
                  placeholder="Email (чек үшін)"
                  class="w-full rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-xs text-white placeholder-white/40 outline-none transition focus:border-gold sm:text-[13px]"
                >
              </div>

              <p
                v-if="formError"
                role="alert"
                class="text-center text-xs text-rose-300"
              >
                {{ formError }}
              </p>

              <!-- VIEW A: CLEAN LARGE KASPI QR -->
              <div v-if="paymentView === 'kaspi'" class="flex flex-col items-center pt-1">
                <img
                  v-if="siteConfig.contacts.kaspiQrImage"
                  :src="siteConfig.contacts.kaspiQrImage"
                  alt="Kaspi QR төлем коды"
                  class="h-48 w-48 rounded-2xl bg-white object-contain p-3 shadow-[0_14px_34px_rgba(0,0,0,0.45)] sm:h-52 sm:w-52"
                >
                <div
                  v-else
                  aria-label="Kaspi QR төлем коды"
                  class="relative flex h-48 w-48 items-center justify-center rounded-2xl bg-white p-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.45)] sm:h-52 sm:w-52"
                >
                  <svg class="h-full w-full text-espresso" viewBox="0 0 21 21" shape-rendering="crispEdges">
                    <rect
                      v-for="mod in qrModules"
                      :key="`${mod.x}-${mod.y}`"
                      :x="mod.x"
                      :y="mod.y"
                      width="1"
                      height="1"
                      fill="currentColor"
                    />
                  </svg>
                  <span
                    aria-hidden="true"
                    class="absolute flex h-9 w-9 items-center justify-center rounded-xl bg-[#F14635] text-sm font-bold text-white shadow-md ring-4 ring-white"
                  >
                    K
                  </span>
                </div>

                <p class="mt-3 text-xs text-ivory-muted">
                  Kaspi.kz қосымшасымен сканерлеңіз
                </p>

                <a
                  v-if="siteConfig.contacts.kaspiQrUrl"
                  :href="siteConfig.contacts.kaspiQrUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="mt-2 text-xs font-medium text-gold transition hover:text-gold-bright"
                >
                  Kaspi.kz-де ашу ↗
                </a>

                <button
                  type="button"
                  :disabled="isProcessing"
                  class="mt-4 w-full cursor-pointer rounded-xl bg-[#F14635] py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(241,70,53,0.3)] transition hover:bg-[#DF3B2B] disabled:cursor-wait disabled:opacity-70"
                  @click="submitKaspiPayment"
                >
                  {{ isProcessing ? 'Тексерілуде...' : 'Kaspi QR арқылы төледім' }}
                </button>

                <button
                  type="button"
                  class="mt-3 inline-flex cursor-pointer items-center gap-1.5 py-1 text-xs font-medium text-ivory/70 transition-colors hover:text-gold-bright"
                  @click="switchPaymentView('card')"
                >
                  <span>Банк картасымен төлеу</span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              <!-- VIEW B: MINIMAL BANK CARD FORM -->
              <form v-else class="space-y-3 pt-1" @submit.prevent="submitCardPayment">
                <input
                  :value="cardNumber"
                  type="text"
                  inputmode="numeric"
                  autocomplete="cc-number"
                  aria-label="Карта нөмірі"
                  placeholder="Карта нөмірі (0000 0000 0000 0000)"
                  class="w-full rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-white/40 tabular-nums outline-none transition focus:border-gold"
                  @input="onCardNumberInput"
                >

                <div class="grid grid-cols-2 gap-2.5">
                  <input
                    :value="cardExpiry"
                    type="text"
                    inputmode="numeric"
                    autocomplete="cc-exp"
                    aria-label="Жарамдылық мерзімі"
                    placeholder="MM/YY"
                    class="w-full rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-white/40 tabular-nums outline-none transition focus:border-gold"
                    @input="onCardExpiryInput"
                  >
                  <input
                    :value="cardCvv"
                    type="password"
                    inputmode="numeric"
                    autocomplete="cc-csc"
                    aria-label="CVV коды"
                    placeholder="CVV"
                    class="w-full rounded-xl border border-white/14 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder-white/40 tabular-nums outline-none transition focus:border-gold"
                    @input="onCardCvvInput"
                  >
                </div>

                <button
                  type="submit"
                  :disabled="isProcessing"
                  class="mt-1 w-full cursor-pointer rounded-xl border border-[#F6C892]/50 bg-gradient-to-b from-[#E7A15C] via-[#CD7C3F] to-[#A95D2B] py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(196,116,72,0.35)] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                >
                  {{ isProcessing ? 'Өңделуде...' : 'Картамен төлеу' }}
                </button>

                <button
                  type="button"
                  class="mx-auto flex cursor-pointer items-center gap-1.5 py-1 text-xs font-medium text-ivory/70 transition-colors hover:text-gold-bright"
                  @click="switchPaymentView('kaspi')"
                >
                  <span aria-hidden="true">←</span>
                  <span>Kaspi QR арқылы төлеу</span>
                </button>
              </form>
            </div>
          </div>

          <!-- TAB 2: MINIMALIST MANAGER CONTACT LINKS -->
          <div v-else class="divide-y divide-white/10">
            <!-- WhatsApp -->
            <a
              :href="whatsappUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex items-center justify-between gap-3 py-3.5 first:pt-1 transition-colors"
            >
              <div class="flex min-w-0 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/90 text-white"
                >
                  <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.04 2a9.93 9.93 0 0 0-8.6 14.9L2 22l5.26-1.38A9.94 9.94 0 1 0 12.04 2Zm5.8 14.12c-.24.68-1.42 1.3-1.96 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.9-4.27-5.05-4.47-.15-.2-1.2-1.6-1.2-3.05s.76-2.16 1.03-2.46c.27-.3.59-.37.78-.37h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.6.18.3.78 1.28 1.67 2.08 1.15 1.03 2.12 1.35 2.42 1.5.3.15.47.13.65-.07.18-.2.74-.87.94-1.17.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.35.07.13.07.74-.17 1.42Z" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-medium text-white group-hover:text-gold-bright transition-colors">
                    WhatsApp
                  </p>
                  <p class="truncate text-xs text-ivory-muted">
                    Дайын брондау мәтінімен жазу
                  </p>
                </div>
              </div>
              <span class="shrink-0 text-xs text-ivory/50 transition group-hover:translate-x-0.5 group-hover:text-gold-bright">
                →
              </span>
            </a>

            <!-- Instagram -->
            <a
              :href="siteConfig.contacts.instagramUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex items-center justify-between gap-3 py-3.5 transition-colors"
            >
              <div class="flex min-w-0 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600 text-white"
                >
                  <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-medium text-white group-hover:text-gold-bright transition-colors">
                    Instagram
                  </p>
                  <p class="truncate text-xs text-ivory-muted">
                    @dalacrafts · Direct
                  </p>
                </div>
              </div>
              <span class="shrink-0 text-xs text-ivory/50 transition group-hover:translate-x-0.5 group-hover:text-gold-bright">
                →
              </span>
            </a>

            <!-- TikTok -->
            <a
              :href="siteConfig.contacts.tiktokUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="group flex items-center justify-between gap-3 py-3.5 transition-colors"
            >
              <div class="flex min-w-0 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black"
                >
                  <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none">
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
                <div class="min-w-0">
                  <p class="text-sm font-medium text-white group-hover:text-gold-bright transition-colors">
                    TikTok
                  </p>
                  <p class="truncate text-xs text-ivory-muted">
                    @dalacrafts · Чат
                  </p>
                </div>
              </div>
              <span class="shrink-0 text-xs text-ivory/50 transition group-hover:translate-x-0.5 group-hover:text-gold-bright">
                →
              </span>
            </a>

            <p class="pt-3.5 text-center text-[11px] text-ivory-muted">
              {{ siteConfig.brand.address }} • {{ siteConfig.contacts.workingHours }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
