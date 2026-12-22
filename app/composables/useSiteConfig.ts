import { AUDIENCE_IDS, cloneSiteConfig, SITE_CONFIG, type SiteConfig } from '~/data/siteConfig'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyArray(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0
}

function isSiteConfigShape(value: unknown): value is SiteConfig {
  if (!isRecord(value)) return false
  if (!isRecord(value.brand) || !isRecord(value.contacts) || !isRecord(value.booking)) return false
  if (!isRecord(value.media) || !isRecord(value.media.hero)) return false
  if (!isRecord(value.addons) || !isRecord(value.packages)) return false
  if (!isRecord(value.whyUs) || !isNonEmptyArray(value.whyUs.pillars)) return false
  if (!isRecord(value.reviews) || !Array.isArray(value.reviews.items) || !Array.isArray(value.reviews.socialCards)) return false
  if (!isNonEmptyArray(value.heroRooms) || !isNonEmptyArray(value.timeSlots)) return false
  if (!Array.isArray(value.audienceOptions) || !Array.isArray(value.galleryClusters)) return false
  return AUDIENCE_IDS.every((id) => {
    const group = (value.packages as Record<string, unknown>)[id]
    return isRecord(group) && isNonEmptyArray(group.tariffs)
  })
}

export function useSiteConfig() {
  const config = useState<SiteConfig>('site-config', () => cloneSiteConfig(SITE_CONFIG))

  async function load() {
    await callOnce('site-config-init', async () => {
      try {
        const remote = await $fetch<unknown>('/api/content')
        if (isSiteConfigShape(remote)) {
          config.value = cloneSiteConfig(remote)
        }
      } catch {
        // Keep bundled SITE_CONFIG defaults if the content API is unavailable
      }
    })
  }

  function setConfig(next: SiteConfig) {
    config.value = cloneSiteConfig(next)
  }

  return {
    config,
    load,
    setConfig,
  }
}

