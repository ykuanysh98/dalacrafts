import type { SiteConfig } from '~/data/siteConfig'

export type MediaKind = 'image' | 'video' | 'audio'

export interface MediaLibraryItem {
  name: string
  url: string
  previewUrl: string
  kind: MediaKind
  size: number
  updatedAt: string
  used: boolean
}

const LOCAL_MEDIA_RE = /^\/media\/([^/\\]+)$/

export function extractLocalMediaName(value: string | undefined): string | null {
  if (!value) return null
  const match = LOCAL_MEDIA_RE.exec(value.trim())
  const name = match?.[1]
  if (!name || name === '.' || name === '..' || name.includes('..')) return null
  return name
}

export function resolveMediaPreviewUrl(value: string | undefined, readonly = false): string {
  const trimmed = value?.trim() ?? ''
  if (!trimmed) return ''
  const name = extractLocalMediaName(trimmed)
  if (name) return readonly ? `/media/${encodeURIComponent(name)}` : `/api/admin/media/${encodeURIComponent(name)}`
  return trimmed
}

export function formatMediaSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`
}

export function collectDraftMediaNames(config: SiteConfig): string[] {
  const names = new Set<string>()
  const add = (value: string | undefined) => {
    const name = extractLocalMediaName(value)
    if (name) names.add(name)
  }

  add(config.contacts.kaspiQrImage)
  add(config.media.hero.poster)
  add(config.media.hero.asmrAudio)
  for (const room of config.heroRooms) {
    add(room.video)
    add(room.panorama360)
  }
  for (const option of config.audienceOptions) {
    add(option.image)
  }
  for (const group of Object.values(config.packages)) {
    for (const tariff of group.tariffs) {
      add(tariff.video)
    }
  }
  add(config.whyUs.background)
  add(config.whyUs.audio)
  add(config.booking.background)
  for (const cluster of config.galleryClusters) {
    for (const tile of cluster.tiles) {
      add(tile.image)
      add(tile.video)
    }
  }
  add(config.reviews.background)
  for (const item of config.reviews.items) {
    if (item.kind === 'video') {
      add(item.poster)
      add(item.video)
    } else if (item.kind === 'audio') {
      add(item.avatar)
      add(item.audio)
    } else if (item.kind === 'whatsapp') {
      add(item.avatar)
    }
  }

  return [...names]
}

export function useMediaLibrary() {
  const items = useState<MediaLibraryItem[]>('admin-media-items', () => [])
  const loading = useState<boolean>('admin-media-loading', () => false)
  const uploading = useState<boolean>('admin-media-uploading', () => false)
  const draftUsedNames = useState<string[]>('admin-media-draft-used', () => [])
  const readonlyMode = useState<boolean>('admin-media-readonly', () => false)

  async function fetchLibrary() {
    loading.value = true
    try {
      const list = await $fetch<MediaLibraryItem[]>('/api/admin/media')
      items.value = list
    } finally {
      loading.value = false
    }
  }

  async function uploadFile(file: File): Promise<MediaLibraryItem> {
    if (readonlyMode.value) {
      throw new Error('Vercel-де тек оқу режимі белсенді. Файлды локалды /admin панелінде жүктеңіз.')
    }
    uploading.value = true
    try {
      const formData = new FormData()
      formData.append('file', file)
      const created = await $fetch<MediaLibraryItem>('/api/admin/media/upload', {
        method: 'POST',
        body: formData,
      })
      items.value = [created, ...items.value.filter((item) => item.name !== created.name)]
      return created
    } finally {
      uploading.value = false
    }
  }

  async function deleteFile(name: string) {
    if (readonlyMode.value) {
      throw new Error('Vercel-де тек оқу режимі белсенді. Файлды локалды /admin панелінде өшіріңіз.')
    }
    await $fetch(`/api/admin/media/${encodeURIComponent(name)}`, {
      method: 'DELETE',
    })
    items.value = items.value.filter((item) => item.name !== name)
  }

  function setDraftUsedNames(names: string[]) {
    draftUsedNames.value = names
  }

  function setReadonlyMode(value: boolean) {
    readonlyMode.value = value
  }

  return {
    items,
    loading,
    uploading,
    draftUsedNames,
    readonlyMode,
    fetchLibrary,
    uploadFile,
    deleteFile,
    setDraftUsedNames,
    setReadonlyMode,
  }
}

