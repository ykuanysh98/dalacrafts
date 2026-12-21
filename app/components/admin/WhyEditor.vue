<script setup lang="ts">
import {
  WHY_PILLAR_ICONS,
  type SiteConfig,
  type WhyPillarIcon,
  type WhyPillarItem,
} from '~/data/siteConfig'

const whyUs = defineModel<SiteConfig['whyUs']>({ required: true })

const ICON_LABELS: Record<WhyPillarIcon, string> = {
  clay: 'Саз (clay)',
  master: 'Шебер (master)',
  mug: 'Кесе (mug)',
  apron: 'Алжапқыш (apron)',
  emotion: 'Эмоция (emotion)',
  gift: 'Сыйлық (gift)',
}

const inputClass =
  'w-full rounded-xl border border-white/15 bg-espresso/85 px-3 py-2 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold/70 focus:ring-1 focus:ring-gold/30'
const labelClass = 'mb-1 block text-xs font-medium text-ivory-muted'

function addPillar() {
  const nextNumber = String(whyUs.value.pillars.length + 1).padStart(2, '0')
  const item: WhyPillarItem = {
    id: `pillar-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    number: nextNumber,
    icon: 'clay',
    title: 'Жаңа артықшылық',
    description: 'Қысқаша сипаттамасы',
  }
  whyUs.value.pillars.push(item)
}

function removePillar(index: number) {
  if (whyUs.value.pillars.length <= 1) return
  whyUs.value.pillars.splice(index, 1)
}

function movePillar(index: number, delta: -1 | 1) {
  const target = index + delta
  const list = whyUs.value.pillars
  if (target < 0 || target >= list.length) return
  const current = list[index]
  const neighbor = list[target]
  if (!current || !neighbor) return
  list[index] = neighbor
  list[target] = current
}
</script>

<template>
  <div class="space-y-6">
    <!-- Section header & audio -->
    <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
      <h3 class="mb-4 text-sm font-semibold text-white">Бөлім тақырыбы және аудио</h3>
      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label :class="labelClass">Кіші тақырып (eyebrow)</label>
          <input v-model="whyUs.eyebrow" type="text" :class="inputClass">
        </div>
        <div>
          <label :class="labelClass">Аудио ұзақтығы (мысалы: 0:25)</label>
          <input v-model="whyUs.audioDuration" type="text" :class="inputClass">
        </div>
        <div class="sm:col-span-2">
          <label :class="labelClass">Негізгі тақырып</label>
          <textarea v-model="whyUs.heading" rows="2" :class="inputClass" />
        </div>
        <div>
          <label :class="labelClass">Фон суреті</label>
          <input v-model="whyUs.background" type="text" :class="inputClass">
        </div>
        <div>
          <label :class="labelClass">Аудио файл жолы</label>
          <input v-model="whyUs.audio" type="text" :class="inputClass">
        </div>
      </div>
    </div>

    <!-- Pillars list -->
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <h3 class="text-sm font-semibold text-white">
          Артықшылықтар ({{ whyUs.pillars.length }})
        </h3>
        <button
          type="button"
          class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition hover:bg-gold/20"
          @click="addPillar"
        >
          + Тармақ қосу
        </button>
      </div>

      <article
        v-for="(pillar, idx) in whyUs.pillars"
        :key="pillar.id"
        class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5"
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <span class="text-xs font-semibold text-gold">
            {{ pillar.number }} — {{ pillar.title }}
          </span>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="idx === 0"
              class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
              @click="movePillar(idx, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              :disabled="idx === whyUs.pillars.length - 1"
              class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
              @click="movePillar(idx, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              :disabled="whyUs.pillars.length <= 1"
              class="cursor-pointer rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-200 hover:bg-red-500/20 disabled:opacity-30"
              @click="removePillar(idx)"
            >
              Өшіру
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-[100px_180px_1fr]">
          <div>
            <label :class="labelClass">Нөмірі</label>
            <input v-model="pillar.number" type="text" :class="inputClass">
          </div>
          <div>
            <label :class="labelClass">Белгіше (icon)</label>
            <select v-model="pillar.icon" :class="inputClass">
              <option v-for="icon in WHY_PILLAR_ICONS" :key="icon" :value="icon">
                {{ ICON_LABELS[icon] }}
              </option>
            </select>
          </div>
          <div>
            <label :class="labelClass">Тақырыбы</label>
            <input v-model="pillar.title" type="text" :class="inputClass">
          </div>
          <div class="sm:col-span-3">
            <label :class="labelClass">Сипаттамасы</label>
            <textarea v-model="pillar.description" rows="2" :class="inputClass" />
          </div>
        </div>
      </article>
    </div>
  </div>
</template>
