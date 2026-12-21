<script setup lang="ts">
import {
  AUDIENCE_IDS,
  type MutablePackageGroup,
  type MutablePackageTariff,
  type PackageId,
  type TariffFeature,
} from '~/data/siteConfig'

const packages = defineModel<Record<PackageId, MutablePackageGroup>>({ required: true })

const activeGroupId = ref<PackageId>('couple')
const activeGroup = computed(() => packages.value[activeGroupId.value])

const inputClass =
  'w-full rounded-xl border border-white/15 bg-espresso/85 px-3 py-2 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold/70 focus:ring-1 focus:ring-gold/30'
const labelClass = 'mb-1 block text-xs font-medium text-ivory-muted'

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function addTariff() {
  const tariff: MutablePackageTariff = {
    id: makeId(`${activeGroupId.value}-tariff`),
    label: 'Жаңа тариф',
    price: 0,
    video: '/media/hero-pottery-wheel.mp4',
    duration: '90 мин',
    guests: '2 адам',
    features: [],
  }
  activeGroup.value.tariffs.push(tariff)
}

function removeTariff(index: number) {
  if (activeGroup.value.tariffs.length <= 1) return
  activeGroup.value.tariffs.splice(index, 1)
}

function moveTariff(index: number, delta: -1 | 1) {
  const target = index + delta
  const list = activeGroup.value.tariffs
  if (target < 0 || target >= list.length) return
  const current = list[index]
  const neighbor = list[target]
  if (!current || !neighbor) return
  list[index] = neighbor
  list[target] = current
}

function addFeature(tariff: MutablePackageTariff) {
  const feature: TariffFeature = {
    id: makeId('feat'),
    label: 'Жаңа опция',
    required: false,
    priceDelta: 0,
    defaultChecked: true,
  }
  tariff.features.push(feature)
}

function removeFeature(tariff: MutablePackageTariff, index: number) {
  tariff.features.splice(index, 1)
}

function onRequiredToggle(feature: TariffFeature) {
  if (feature.required) {
    feature.defaultChecked = true
  }
}

function toNonNegativeNumber(value: string): number {
  const num = Number(value)
  return Number.isFinite(num) && num >= 0 ? num : 0
}
</script>

<template>
  <div class="space-y-6">
    <!-- Package group tabs -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="id in AUDIENCE_IDS"
        :key="id"
        type="button"
        class="cursor-pointer rounded-full border px-4 py-1.5 text-xs font-medium transition"
        :class="
          activeGroupId === id
            ? 'border-gold bg-terracotta/25 text-white shadow-[0_0_16px_rgba(224,169,116,0.2)]'
            : 'border-white/15 bg-white/[0.04] text-ivory-muted hover:border-white/30 hover:text-ivory'
        "
        @click="activeGroupId = id"
      >
        {{ packages[id].label }}
      </button>
    </div>

    <!-- Active group header -->
    <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="min-w-[220px] flex-1">
          <label :for="`pkg-label-${activeGroupId}`" :class="labelClass">
            Пакет тобының атауы ({{ activeGroupId }})
          </label>
          <input
            :id="`pkg-label-${activeGroupId}`"
            v-model="activeGroup.label"
            type="text"
            :class="inputClass"
          >
        </div>
        <button
          type="button"
          class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition hover:bg-gold/20"
          @click="addTariff"
        >
          + Тариф қосу
        </button>
      </div>
    </div>

    <!-- Tariffs -->
    <div class="space-y-5">
      <article
        v-for="(tariff, tIdx) in activeGroup.tariffs"
        :key="tariff.id"
        class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div class="flex items-center gap-2.5">
            <span class="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] font-medium text-gold">
              #{{ tIdx + 1 }}
            </span>
            <h3 class="text-sm font-semibold text-white">
              {{ tariff.label || 'Атаусыз тариф' }}
            </h3>
            <span class="hidden font-mono text-[10px] text-ivory/40 sm:inline">
              {{ tariff.id }}
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="tIdx === 0"
              class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted transition hover:border-white/35 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Жоғары"
              @click="moveTariff(tIdx, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              :disabled="tIdx === activeGroup.tariffs.length - 1"
              class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted transition hover:border-white/35 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Төмен"
              @click="moveTariff(tIdx, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              :disabled="activeGroup.tariffs.length <= 1"
              class="cursor-pointer rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-200 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-30"
              @click="removeTariff(tIdx)"
            >
              Өшіру
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label :class="labelClass">Атауы</label>
            <input v-model="tariff.label" type="text" :class="inputClass">
          </div>
          <div>
            <label :class="labelClass">Бағасы (₸)</label>
            <input
              :value="tariff.price"
              type="number"
              min="0"
              step="500"
              :class="inputClass"
              @input="tariff.price = toNonNegativeNumber(($event.target as HTMLInputElement).value)"
            >
          </div>
          <div>
            <label :class="labelClass">Ұзақтығы</label>
            <input v-model="tariff.duration" type="text" :class="inputClass" placeholder="90 мин">
          </div>
          <div>
            <label :class="labelClass">Қонақ саны</label>
            <input v-model="tariff.guests" type="text" :class="inputClass" placeholder="2 адам">
          </div>
          <div class="sm:col-span-2 lg:col-span-3">
            <AdminMediaField
              v-model="tariff.video"
              label="Тариф видеосы"
              accept="video"
            />
          </div>
        </div>

        <!-- Features -->
        <div class="mt-5 border-t border-white/10 pt-4">
          <div class="mb-3 flex items-center justify-between gap-2">
            <h4 class="text-xs font-semibold tracking-wider text-ivory/80 uppercase">
              Тариф опциялары ({{ tariff.features.length }})
            </h4>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-white/20 px-3 py-1 text-xs text-ivory transition hover:border-gold/60 hover:text-gold"
              @click="addFeature(tariff)"
            >
              + Опция қосу
            </button>
          </div>

          <p v-if="tariff.features.length === 0" class="text-xs text-ivory/45">
            Әзірге опция жоқ.
          </p>

          <div v-else class="space-y-2.5">
            <div
              v-for="(feature, fIdx) in tariff.features"
              :key="feature.id"
              class="grid grid-cols-1 items-end gap-2.5 rounded-xl border border-white/10 bg-espresso/55 p-3 lg:grid-cols-[1fr_120px_auto_auto_auto]"
            >
              <div>
                <label :class="labelClass">Мәтіні</label>
                <input v-model="feature.label" type="text" :class="inputClass">
              </div>
              <div>
                <label :class="labelClass">Қосымша баға (₸)</label>
                <input
                  :value="feature.priceDelta"
                  type="number"
                  min="0"
                  step="500"
                  :class="inputClass"
                  @input="feature.priceDelta = toNonNegativeNumber(($event.target as HTMLInputElement).value)"
                >
              </div>
              <label class="flex cursor-pointer items-center gap-2 pb-2 text-xs text-ivory-muted">
                <input
                  v-model="feature.required"
                  type="checkbox"
                  class="accent-terracotta"
                  @change="onRequiredToggle(feature)"
                >
                <span>Міндетті</span>
              </label>
              <label
                class="flex items-center gap-2 pb-2 text-xs text-ivory-muted"
                :class="feature.required ? 'opacity-50' : 'cursor-pointer'"
              >
                <input
                  v-model="feature.defaultChecked"
                  type="checkbox"
                  :disabled="feature.required"
                  class="accent-terracotta"
                >
                <span>Әдепкі қосулы</span>
              </label>
              <button
                type="button"
                class="cursor-pointer rounded-lg border border-red-400/25 px-2.5 py-2 text-xs text-red-200 transition hover:bg-red-500/15"
                @click="removeFeature(tariff, fIdx)"
              >
                Өшіру
              </button>
            </div>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
