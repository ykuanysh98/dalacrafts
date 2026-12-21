<script setup lang="ts">
import {
  GALLERY_CLUSTER_LAYOUTS,
  GALLERY_TILE_SPANS,
  type GalleryClusterLayout,
  type GalleryTile,
  type GalleryTileSpan,
  type MutableGalleryCluster,
} from '~/data/siteConfig'

const clusters = defineModel<MutableGalleryCluster[]>({ required: true })

const LAYOUT_LABELS: Record<GalleryClusterLayout, string> = {
  'portrait-left': 'Сол жақта биік сурет',
  'wide-top': 'Жоғарыда кең сурет',
  'portrait-right': 'Оң жақта биік сурет',
  'portrait-wide-right': 'Оң жақта кең/биік',
}

const SPAN_LABELS: Record<GalleryTileSpan, string> = {
  'row-2': '2 жол биік (row-2)',
  'col-2': '2 баған кең (col-2)',
}

const inputClass =
  'w-full rounded-xl border border-white/15 bg-espresso/85 px-3 py-2 text-sm text-ivory placeholder-ivory/35 outline-none transition focus:border-gold/70 focus:ring-1 focus:ring-gold/30'
const labelClass = 'mb-1 block text-xs font-medium text-ivory-muted'

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

function addCluster() {
  const cluster: MutableGalleryCluster = {
    id: makeId('cluster'),
    layout: 'portrait-left',
    tiles: [
      { id: makeId('tile'), image: '/media/gallery/workshop.webp', alt: 'Галерея суреті 1', span: 'row-2' },
      { id: makeId('tile'), image: '/media/gallery/bowl.webp', alt: 'Галерея суреті 2' },
      { id: makeId('tile'), image: '/media/gallery/vase.webp', alt: 'Галерея суреті 3' },
    ],
  }
  clusters.value.push(cluster)
}

function removeCluster(index: number) {
  clusters.value.splice(index, 1)
}

function moveCluster(index: number, delta: -1 | 1) {
  const target = index + delta
  if (target < 0 || target >= clusters.value.length) return
  const current = clusters.value[index]
  const neighbor = clusters.value[target]
  if (!current || !neighbor) return
  clusters.value[index] = neighbor
  clusters.value[target] = current
}

function updateSpan(tile: GalleryTile, value: string) {
  if (value === 'row-2' || value === 'col-2') {
    tile.span = value
  } else {
    delete tile.span
  }
}

function updateVideo(tile: GalleryTile, value: string) {
  if (value.trim() === '') {
    delete tile.video
  } else {
    tile.video = value
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-xs text-ivory-muted">
        Әр кластерде дәл 3 плитка болуы керек. Бос қалдырсаңыз, галерея бөлімі жасырылады.
      </p>
      <button
        type="button"
        class="cursor-pointer rounded-xl border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-medium text-gold transition hover:bg-gold/20"
        @click="addCluster"
      >
        + Кластер қосу
      </button>
    </div>

    <div
      v-if="clusters.length === 0"
      class="rounded-2xl border border-dashed border-white/20 p-8 text-center text-sm text-ivory-muted"
    >
      Галерея кластерлері жоқ.
    </div>

    <article
      v-for="(cluster, cIdx) in clusters"
      :key="cluster.id"
      class="rounded-2xl border border-white/12 bg-espresso-soft/75 p-4 sm:p-5"
    >
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div class="flex flex-wrap items-center gap-3">
          <span class="rounded-lg bg-white/10 px-2 py-0.5 text-xs font-medium text-gold">
            Кластер #{{ cIdx + 1 }}
          </span>
          <select v-model="cluster.layout" class="rounded-lg border border-white/15 bg-espresso px-3 py-1.5 text-xs text-ivory outline-none focus:border-gold/70">
            <option v-for="layout in GALLERY_CLUSTER_LAYOUTS" :key="layout" :value="layout">
              {{ LAYOUT_LABELS[layout] }}
            </option>
          </select>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            :disabled="cIdx === 0"
            class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
            @click="moveCluster(cIdx, -1)"
          >
            ↑
          </button>
          <button
            type="button"
            :disabled="cIdx === clusters.length - 1"
            class="cursor-pointer rounded-lg border border-white/15 px-2 py-1 text-xs text-ivory-muted hover:text-white disabled:opacity-30"
            @click="moveCluster(cIdx, 1)"
          >
            ↓
          </button>
          <button
            type="button"
            class="cursor-pointer rounded-lg border border-red-400/30 bg-red-500/10 px-2.5 py-1 text-xs text-red-200 hover:bg-red-500/20"
            @click="removeCluster(cIdx)"
          >
            Өшіру
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        <div
          v-for="(tile, tIdx) in cluster.tiles"
          :key="tile.id"
          class="space-y-2.5 rounded-xl border border-white/10 bg-espresso/55 p-3.5"
        >
          <p class="text-xs font-medium text-gold/90">Плитка {{ tIdx + 1 }}</p>
          <div>
            <label :class="labelClass">Сурет (poster) жолы</label>
            <input v-model="tile.image" type="text" :class="inputClass">
          </div>
          <div>
            <label :class="labelClass">Видео жолы (міндетті емес)</label>
            <input
              :value="tile.video ?? ''"
              type="text"
              placeholder="/media/hero/..."
              :class="inputClass"
              @input="updateVideo(tile, ($event.target as HTMLInputElement).value)"
            >
          </div>
          <div>
            <label :class="labelClass">Alt сипаттама</label>
            <input v-model="tile.alt" type="text" :class="inputClass">
          </div>
          <div>
            <label :class="labelClass">Өлшемі (span)</label>
            <select
              :value="tile.span ?? ''"
              :class="inputClass"
              @change="updateSpan(tile, ($event.target as HTMLSelectElement).value)"
            >
              <option value="">Стандарт (1×1)</option>
              <option v-for="span in GALLERY_TILE_SPANS" :key="span" :value="span">
                {{ SPAN_LABELS[span] }}
              </option>
            </select>
          </div>
        </div>
      </div>
    </article>
  </div>
</template>
