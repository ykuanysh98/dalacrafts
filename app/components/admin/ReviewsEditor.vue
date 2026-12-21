<script setup lang="ts">
import {
  REVIEW_KINDS,
  SOCIAL_PLATFORM_IDS,
  type MutableAudioReviewItem,
  type MutableReviewItem,
  type ReviewKind,
  type SiteConfig,
  type SocialPlatformId,
} from '~/data/siteConfig'

const reviews = defineModel<SiteConfig['reviews']>({ required: true })

const newKind = ref<ReviewKind>('2gis')

const KIND_LABELS: Record<ReviewKind, string> = {
  video: 'Видео пікір',
  audio: 'Аудио пікір',
  whatsapp: 'WhatsApp пікірі',
  '2gis': '2GIS пікірі',
}

const inputClass =
  'w-full rounded-xl border border-white/15 bg-espresso/85 px-3 py-2 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold/70 focus:ring-1 focus:ring-gold/30'
const labelClass = 'mb-1 block text-xs font-medium text-ivory-muted'

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`
}

function addReview() {
  const kind = newKind.value
  let item: MutableReviewItem
  if (kind === 'video') {
    item = {
      id: makeId('video'),
      kind: 'video',
      author: 'Жаңа қонақ',
      age: '25 жаста',
      sessionLabel: 'Жұптық сеанс',
      rating: 5,
      duration: '0:20',
      poster: '/media/reviews/video-1-poster.webp',
      video: '/media/reviews/video-1.mp4',
      quote: 'Пікір мәтіні',
      instagram: '@guest',
      phone: '',
    }
  } else if (kind === 'audio') {
    item = {
      id: makeId('audio'),
      kind: 'audio',
      author: 'Жаңа қонақ',
      age: '28 жаста',
      sessionLabel: 'Жеке сеанс',
      rating: 5,
      duration: '0:15',
      avatar: '/media/reviews/avatar-nurlan.webp',
      audio: '/media/hero/asmr-wheel.mp3',
      quote: 'Пікір мәтіні',
      instagram: '@guest',
      phone: '',
      waveform: [25, 45, 35, 70, 85, 55, 40, 65, 80, 50, 35, 25],
    }
  } else if (kind === 'whatsapp') {
    item = {
      id: makeId('whatsapp'),
      kind: 'whatsapp',
      author: 'Жаңа қонақ',
      avatar: '/media/reviews/avatar-aruzhan.webp',
      quote: 'Пікір мәтіні',
      time: '12:00 PM',
      instagram: '@guest',
      phone: '',
    }
  } else {
    item = {
      id: makeId('2gis'),
      kind: '2gis',
      author: 'Жаңа қонақ',
      rating: '5.0',
      sessionLabel: 'Достармен',
      dateLabel: '2GIS пікірі',
      quote: 'Пікір мәтіні',
    }
  }
  reviews.value.items.unshift(item)
}

function removeReview(index: number) {
  reviews.value.items.splice(index, 1)
}

function moveReview(index: number, delta: -1 | 1) {
  const target = index + delta
  const list = reviews.value.items
  if (target < 0 || target >= list.length) return
  const current = list[index]
  const neighbor = list[target]
  if (!current || !neighbor) return
  list[index] = neighbor
  list[target] = current
}

function updateRating(item: { rating: number }, raw: string) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return
  item.rating = Math.min(5, Math.max(1, n))
}

function updateWaveform(item: MutableAudioReviewItem, raw: string) {
  const nums = raw
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => Number(part))
    .filter((n) => Number.isFinite(n))
    .map((n) => Math.min(100, Math.max(0, Math.round(n))))
  if (nums.length > 0) {
    item.waveform = nums
  }
}

const missingSocialIds = computed<SocialPlatformId[]>(() =>
  SOCIAL_PLATFORM_IDS.filter((id) => !reviews.value.socialCards.some((card) => card.id === id)),
)

function addSocialCard(id: SocialPlatformId) {
  reviews.value.socialCards.push({
    id,
    title: id.toUpperCase(),
    subtitle: 'Қысқаша сипаттама',
  })
}

function removeSocialCard(index: number) {
  reviews.value.socialCards.splice(index, 1)
}

function setOptionalText(obj: { eyebrow?: string; href?: string }, key: 'eyebrow' | 'href', val: string) {
  if (val.trim() === '') {
    delete obj[key]
  } else {
    obj[key] = val
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Background -->
    <div class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5">
      <label :class="labelClass">Пікірлер бөлімінің фоны</label>
      <input v-model="reviews.background" type="text" :class="inputClass">
    </div>

    <!-- Reviews list -->
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-sm font-semibold text-white">
          Пікірлер ({{ reviews.items.length }})
        </h3>
        <div class="flex flex-wrap items-center gap-2">
          <select
            v-model="newKind"
            class="rounded-xl border border-white/15 bg-espresso-soft px-3 py-2 text-xs text-ivory outline-none focus:border-gold/70"
          >
            <option v-for="kind in REVIEW_KINDS" :key="kind" :value="kind">
              {{ KIND_LABELS[kind] }}
            </option>
          </select>
          <button
            type="button"
            class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition hover:bg-gold/20"
            @click="addReview"
          >
            + Пікір қосу
          </button>
        </div>
      </div>

      <p
        v-if="reviews.items.length === 0"
        class="rounded-2xl border border-dashed border-white/20 p-6 text-center text-sm text-ivory-muted"
      >
        Пікірлер жоқ.
      </p>

      <article
        v-for="(item, idx) in reviews.items"
        :key="item.id"
        class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5"
      >
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div class="flex items-center gap-2">
            <span class="rounded-lg bg-gold/15 px-2 py-0.5 text-[11px] font-medium text-gold">
              {{ KIND_LABELS[item.kind] }}
            </span>
            <span class="text-sm font-medium text-white">{{ item.author }}</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              :disabled="idx === 0"
              class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
              @click="moveReview(idx, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              :disabled="idx === reviews.items.length - 1"
              class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
              @click="moveReview(idx, 1)"
            >
              ↓
            </button>
            <button
              type="button"
              class="cursor-pointer rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-200 hover:bg-red-500/20"
              @click="removeReview(idx)"
            >
              Өшіру
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label :class="labelClass">Автор</label>
            <input v-model="item.author" type="text" :class="inputClass">
          </div>

          <template v-if="item.kind === 'video'">
            <div>
              <label :class="labelClass">Жасы</label>
              <input v-model="item.age" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Сеанс</label>
              <input v-model="item.sessionLabel" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Рейтинг (1–5)</label>
              <input
                :value="item.rating"
                type="number"
                min="1"
                max="5"
                step="0.5"
                :class="inputClass"
                @input="updateRating(item, ($event.target as HTMLInputElement).value)"
              >
            </div>
            <div>
              <label :class="labelClass">Ұзақтығы</label>
              <input v-model="item.duration" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Instagram</label>
              <input v-model="item.instagram" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Телефон</label>
              <input v-model="item.phone" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Poster суреті</label>
              <input v-model="item.poster" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Видео жолы</label>
              <input v-model="item.video" type="text" :class="inputClass">
            </div>
          </template>

          <template v-else-if="item.kind === 'audio'">
            <div>
              <label :class="labelClass">Жасы</label>
              <input v-model="item.age" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Сеанс</label>
              <input v-model="item.sessionLabel" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Рейтинг (1–5)</label>
              <input
                :value="item.rating"
                type="number"
                min="1"
                max="5"
                step="0.5"
                :class="inputClass"
                @input="updateRating(item, ($event.target as HTMLInputElement).value)"
              >
            </div>
            <div>
              <label :class="labelClass">Ұзақтығы</label>
              <input v-model="item.duration" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Instagram</label>
              <input v-model="item.instagram" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Телефон</label>
              <input v-model="item.phone" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Аватар</label>
              <input v-model="item.avatar" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Аудио жолы</label>
              <input v-model="item.audio" type="text" :class="inputClass">
            </div>
            <div class="sm:col-span-2 lg:col-span-3">
              <label :class="labelClass">Толқын (0–100 сандары үтір арқылы)</label>
              <input
                :value="item.waveform.join(', ')"
                type="text"
                :class="inputClass"
                @change="updateWaveform(item, ($event.target as HTMLInputElement).value)"
              >
            </div>
          </template>

          <template v-else-if="item.kind === 'whatsapp'">
            <div>
              <label :class="labelClass">Уақыты (мысалы: 12:32 PM)</label>
              <input v-model="item.time" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Аватар</label>
              <input v-model="item.avatar" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Instagram</label>
              <input v-model="item.instagram" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Телефон</label>
              <input v-model="item.phone" type="text" :class="inputClass">
            </div>
          </template>

          <template v-else>
            <div>
              <label :class="labelClass">Рейтинг мәтіні (мысалы: 5.0)</label>
              <input v-model="item.rating" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Сеанс</label>
              <input v-model="item.sessionLabel" type="text" :class="inputClass">
            </div>
            <div>
              <label :class="labelClass">Белгі / Күн</label>
              <input v-model="item.dateLabel" type="text" :class="inputClass">
            </div>
          </template>

          <div class="sm:col-span-2 lg:col-span-3">
            <label :class="labelClass">Пікір мәтіні</label>
            <textarea v-model="item.quote" rows="2" :class="inputClass" />
          </div>
        </div>
      </article>
    </div>

    <!-- Social trust cards -->
    <div class="space-y-4 border-t border-white/10 pt-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h3 class="text-sm font-semibold text-white">
          Әлеуметтік сенім карточкалары ({{ reviews.socialCards.length }})
        </h3>
        <div v-if="missingSocialIds.length > 0" class="flex flex-wrap gap-1.5">
          <button
            v-for="id in missingSocialIds"
            :key="id"
            type="button"
            class="cursor-pointer rounded-lg border border-gold/40 bg-gold/10 px-2.5 py-1 text-xs text-gold hover:bg-gold/20"
            @click="addSocialCard(id)"
          >
            + {{ id }}
          </button>
        </div>
      </div>

      <article
        v-for="(card, sIdx) in reviews.socialCards"
        :key="card.id"
        class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4"
      >
        <div class="mb-3 flex items-center justify-between gap-2">
          <span class="rounded-lg bg-white/10 px-2 py-0.5 text-xs font-medium text-gold uppercase">
            {{ card.id }}
          </span>
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-red-400/25 px-2.5 py-1 text-xs text-red-200 hover:bg-red-500/15"
            @click="removeSocialCard(sIdx)"
          >
            Өшіру
          </button>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label :class="labelClass">Eyebrow (міндетті емес)</label>
            <input
              :value="card.eyebrow ?? ''"
              type="text"
              :class="inputClass"
              @input="setOptionalText(card, 'eyebrow', ($event.target as HTMLInputElement).value)"
            >
          </div>
          <div>
            <label :class="labelClass">Тақырыбы</label>
            <input v-model="card.title" type="text" :class="inputClass">
          </div>
          <div>
            <label :class="labelClass">Қосымша мәтін</label>
            <input v-model="card.subtitle" type="text" :class="inputClass">
          </div>
          <div>
            <label :class="labelClass">Сілтеме (міндетті емес)</label>
            <input
              :value="card.href ?? ''"
              type="text"
              :class="inputClass"
              @input="setOptionalText(card, 'href', ($event.target as HTMLInputElement).value)"
            >
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-5 text-xs text-ivory-muted">
          <label class="flex cursor-pointer items-center gap-2">
            <input v-model="card.verified" type="checkbox" class="accent-terracotta">
            <span>Расталған белгі (verified)</span>
          </label>
          <label class="flex cursor-pointer items-center gap-2">
            <input v-model="card.starRating" type="checkbox" class="accent-terracotta">
            <span>Жұлдызша рейтингі (starRating)</span>
          </label>
        </div>
      </article>
    </div>
  </div>
</template>
