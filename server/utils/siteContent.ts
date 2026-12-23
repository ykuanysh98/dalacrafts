/// <reference path="../types/node-builtins.d.ts" />
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { assertLocalWritable, isSafeMediaFilename, normalizeLegacyMediaPath } from './mediaLibrary'
import {
  ADDON_IDS,
  AUDIENCE_IDS,
  cloneSiteConfig,
  GALLERY_CLUSTER_LAYOUTS,
  GALLERY_TILE_SPANS,
  SITE_CONFIG,
  SOCIAL_PLATFORM_IDS,
  TARGET_SECTIONS,
  WHY_PILLAR_ICONS,
  type AudienceId,
  type AudienceOption,
  type BookingAddon,
  type BookingAddonId,
  type GalleryClusterLayout,
  type GalleryTile,
  type GalleryTileSpan,
  type HeroRoom,
  type MutableGalleryCluster,
  type MutablePackageGroup,
  type MutablePackageTariff,
  type MutableReviewItem,
  type PackageId,
  type SiteConfig,
  type SocialPlatformId,
  type SocialTrustCard,
  type TariffFeature,
  type WhyPillarIcon,
  type WhyPillarItem,
} from '../../app/data/siteConfig'

const MAX_STRING_LEN = 2000
const MAX_LIST_LEN = 100
const MAX_WAVEFORM_LEN = 200
const MAX_PRICE = 100_000_000
const TIME_SLOT_RE = /^([01]\d|2[0-3]):[0-5]\d$/
const SAFE_RELATIVE_PATH_RE = /^\/(?!\/|\\)/
const STRICT_CONTROL_CHAR_RE = /[\x00-\x1F\x7F]/
const TEXT_CONTROL_CHAR_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/
const WHATSAPP_PHONE_RE = /^\d{7,15}$/

export type ValidationResult =
  | { ok: true; data: SiteConfig }
  | { ok: false; error: string }

function getContentFilePath(): string {
  const configured = process.env.CONTENT_FILE_PATH?.trim()
  if (configured) return path.resolve(configured)
  return path.resolve(process.cwd(), 'data/site-content.json')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(message: string): never {
  throw new Error(message)
}

function expectRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) fail(`${label}: объект болуы тиіс.`)
  return value
}

function expectArray(value: unknown, label: string, maxLen = MAX_LIST_LEN): unknown[] {
  if (!Array.isArray(value)) fail(`${label}: тізім болуы тиіс.`)
  if (value.length > maxLen) fail(`${label}: элемент саны ${maxLen}-ден аспауы тиіс.`)
  return value
}

function expectString(value: unknown, label: string, allowEmpty = false, strict = false): string {
  if (typeof value !== 'string') fail(`${label}: мәтін болуы тиіс.`)
  const trimmed = value.trim()
  if (trimmed.length > MAX_STRING_LEN) fail(`${label}: тым ұзын мәтін (макс ${MAX_STRING_LEN}).`)
  const controlRe = strict ? STRICT_CONTROL_CHAR_RE : TEXT_CONTROL_CHAR_RE
  if (controlRe.test(trimmed)) fail(`${label}: жарамсыз басқару таңбалары бар.`)
  if (!allowEmpty && trimmed.length === 0) fail(`${label}: бос болмауы тиіс.`)
  return trimmed
}

function expectId(value: unknown, label: string, seen: Set<string>): string {
  const id = expectString(value, label, false, true)
  if (seen.has(id)) fail(`${label}: "${id}" ID қайталанбауы тиіс.`)
  seen.add(id)
  return id
}

function expectUrlOrPath(value: unknown, label: string, allowEmpty = false): string {
  const raw = expectString(value, label, allowEmpty, true)
  if (raw === '') return ''
  if (raw.startsWith('/')) {
    if (!SAFE_RELATIVE_PATH_RE.test(raw)) {
      fail(`${label}: жарамсыз салыстырмалы жол ("//..." немесе "/\\..." рұқсат етілмейді).`)
    }
    return raw
  }
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    fail(`${label}: http://, https:// сілтемесі немесе "/" жолы болуы тиіс.`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    fail(`${label}: тек http://, https:// немесе "/" жолдарына рұқсат етіледі.`)
  }
  return raw
}

function expectMediaPath(
  value: unknown,
  label: string,
  allowEmpty = false,
  migrateLegacy = false,
): string {
  let raw = expectString(value, label, allowEmpty, true)
  if (raw === '') return ''
  if (migrateLegacy) raw = normalizeLegacyMediaPath(raw)
  if (raw.startsWith('/')) {
    if (!raw.startsWith('/media/')) {
      fail(`${label}: медиа жолы /media/<файл> немесе http(s):// сілтемесі болуы тиіс.`)
    }
    const filename = raw.slice('/media/'.length)
    if (!isSafeMediaFilename(filename)) {
      fail(`${label}: жарамсыз медиа файл атауы (ішкі папкалар мен SVG рұқсат етілмейді).`)
    }
    return `/media/${filename}`
  }
  return expectUrlOrPath(raw, label, allowEmpty)
}

function expectBoolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') fail(`${label}: true/false болуы тиіс.`)
  return value
}

function expectNumber(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(`${label}: ${min}..${max} аралығындағы сан болуы тиіс.`)
  }
  return value
}

function expectEnum<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    fail(`${label}: жарамды мәндері — ${allowed.join(', ')}.`)
  }
  return value as T
}

function parseGalleryTile(
  input: unknown,
  label: string,
  seenIds: Set<string>,
  migrateLegacy: boolean,
): GalleryTile {
  const obj = expectRecord(input, label)
  const id = expectId(obj.id, `${label}.id`, seenIds)
  const image = expectMediaPath(obj.image, `${label}.image`, false, migrateLegacy)
  const alt = expectString(obj.alt, `${label}.alt`)
  const tile: GalleryTile = { id, image, alt }
  if (obj.video !== undefined && obj.video !== '') {
    tile.video = expectMediaPath(obj.video, `${label}.video`, true, migrateLegacy)
  }
  if (obj.span !== undefined && obj.span !== '') {
    tile.span = expectEnum<GalleryTileSpan>(obj.span, GALLERY_TILE_SPANS, `${label}.span`)
  }
  return tile
}

function parseReviewItem(
  input: unknown,
  idx: number,
  seenIds: Set<string>,
  migrateLegacy: boolean,
): MutableReviewItem {
  const label = `reviews.items[${idx}]`
  const obj = expectRecord(input, label)
  const id = expectId(obj.id, `${label}.id`, seenIds)
  const author = expectString(obj.author, `${label}.author`)
  const quote = expectString(obj.quote, `${label}.quote`)

  switch (obj.kind) {
    case 'video':
      return {
        id,
        kind: 'video',
        author,
        quote,
        age: expectString(obj.age, `${label}.age`),
        sessionLabel: expectString(obj.sessionLabel, `${label}.sessionLabel`),
        rating: expectNumber(obj.rating, `${label}.rating`, 1, 5),
        duration: expectString(obj.duration, `${label}.duration`),
        poster: expectMediaPath(obj.poster, `${label}.poster`, false, migrateLegacy),
        video: expectMediaPath(obj.video, `${label}.video`, false, migrateLegacy),
        instagram: expectString(obj.instagram, `${label}.instagram`, true),
        phone: expectString(obj.phone, `${label}.phone`, true),
      }
    case 'audio': {
      const waveformRaw = expectArray(obj.waveform, `${label}.waveform`, MAX_WAVEFORM_LEN)
      if (waveformRaw.length === 0) fail(`${label}.waveform: кем дегенде 1 мән болуы тиіс.`)
      const waveform = waveformRaw.map((n, wIdx) =>
        expectNumber(n, `${label}.waveform[${wIdx}]`, 0, 100),
      )
      return {
        id,
        kind: 'audio',
        author,
        quote,
        age: expectString(obj.age, `${label}.age`),
        sessionLabel: expectString(obj.sessionLabel, `${label}.sessionLabel`),
        rating: expectNumber(obj.rating, `${label}.rating`, 1, 5),
        duration: expectString(obj.duration, `${label}.duration`),
        avatar: expectMediaPath(obj.avatar, `${label}.avatar`, false, migrateLegacy),
        audio: expectMediaPath(obj.audio, `${label}.audio`, false, migrateLegacy),
        instagram: expectString(obj.instagram, `${label}.instagram`, true),
        phone: expectString(obj.phone, `${label}.phone`, true),
        waveform,
      }
    }
    case 'whatsapp':
      return {
        id,
        kind: 'whatsapp',
        author,
        quote,
        avatar: expectMediaPath(obj.avatar, `${label}.avatar`, false, migrateLegacy),
        time: expectString(obj.time, `${label}.time`),
        instagram: expectString(obj.instagram, `${label}.instagram`, true),
        phone: expectString(obj.phone, `${label}.phone`, true),
      }
    case '2gis':
      return {
        id,
        kind: '2gis',
        author,
        quote,
        rating: expectString(obj.rating, `${label}.rating`),
        sessionLabel: expectString(obj.sessionLabel, `${label}.sessionLabel`),
        dateLabel: expectString(obj.dateLabel, `${label}.dateLabel`),
      }
    default:
      fail(`${label}.kind: video, audio, whatsapp немесе 2gis болуы тиіс.`)
  }
}

export function validateSiteContent(
  input: unknown,
  options?: { migrateLegacyMedia?: boolean },
): ValidationResult {
  const migrateLegacy = Boolean(options?.migrateLegacyMedia)
  try {
    const root = expectRecord(input, 'content')

    const brandRaw = expectRecord(root.brand, 'brand')
    const brand: SiteConfig['brand'] = {
      name: expectString(brandRaw.name, 'brand.name'),
      address: expectString(brandRaw.address, 'brand.address'),
      parkingNote: expectString(brandRaw.parkingNote, 'brand.parkingNote'),
      copyrightYear: Math.trunc(expectNumber(brandRaw.copyrightYear, 'brand.copyrightYear', 2000, 2100)),
    }

    const contactsRaw = expectRecord(root.contacts, 'contacts')
    const whatsappPhone = expectString(contactsRaw.whatsappPhone, 'contacts.whatsappPhone')
    if (!WHATSAPP_PHONE_RE.test(whatsappPhone)) {
      fail('contacts.whatsappPhone: тек 7–15 цифрдан тұруы тиіс (мысалы: 77001234567).')
    }
    const contacts: SiteConfig['contacts'] = {
      whatsappPhone,
      instagramUrl: expectUrlOrPath(contactsRaw.instagramUrl, 'contacts.instagramUrl'),
      tiktokUrl: expectUrlOrPath(contactsRaw.tiktokUrl, 'contacts.tiktokUrl'),
      kaspiQrUrl: expectUrlOrPath(contactsRaw.kaspiQrUrl, 'contacts.kaspiQrUrl', true),
      kaspiQrImage: expectMediaPath(contactsRaw.kaspiQrImage, 'contacts.kaspiQrImage', true, migrateLegacy),
      workingHours: expectString(contactsRaw.workingHours, 'contacts.workingHours'),
    }

    const roomIds = new Set<string>()
    const heroRoomsList = expectArray(root.heroRooms, 'heroRooms').map((item, idx): HeroRoom => {
      const obj = expectRecord(item, `heroRooms[${idx}]`)
      return {
        id: expectId(obj.id, `heroRooms[${idx}].id`, roomIds),
        label: expectString(obj.label, `heroRooms[${idx}].label`),
        video: expectMediaPath(obj.video, `heroRooms[${idx}].video`, false, migrateLegacy),
        panorama360: expectMediaPath(obj.panorama360, `heroRooms[${idx}].panorama360`, false, migrateLegacy),
      }
    })
    if (heroRoomsList.length === 0) fail('heroRooms: кем дегенде 1 зал болуы тиіс.')
    const heroRooms = heroRoomsList as [HeroRoom, ...HeroRoom[]]

    const audienceIdsSeen = new Set<string>()
    const audienceOptions = expectArray(root.audienceOptions, 'audienceOptions').map((item, idx): AudienceOption => {
      const obj = expectRecord(item, `audienceOptions[${idx}]`)
      const id = expectEnum<AudienceId>(obj.id, AUDIENCE_IDS, `audienceOptions[${idx}].id`)
      if (audienceIdsSeen.has(id)) fail(`audienceOptions: "${id}" қайталанбауы тиіс.`)
      audienceIdsSeen.add(id)
      return {
        id,
        label: expectString(obj.label, `audienceOptions[${idx}].label`),
        image: expectMediaPath(obj.image, `audienceOptions[${idx}].image`, false, migrateLegacy),
        targetSection: expectEnum<'#packages' | '#booking'>(
          obj.targetSection,
          TARGET_SECTIONS,
          `audienceOptions[${idx}].targetSection`,
        ),
      }
    })
    if (audienceIdsSeen.size !== AUDIENCE_IDS.length) {
      fail(`audienceOptions: барлық 5 негізгі бөлім (${AUDIENCE_IDS.join(', ')}) болуы тиіс.`)
    }

    const packagesRaw = expectRecord(root.packages, 'packages')
    const seenTariffIds = new Set<string>()
    const seenFeatureIds = new Set<string>()
    const packages = {} as Record<PackageId, MutablePackageGroup>
    for (const pkgId of AUDIENCE_IDS) {
      const groupRaw = expectRecord(packagesRaw[pkgId], `packages.${pkgId}`)
      const groupLabel = expectString(groupRaw.label, `packages.${pkgId}.label`)
      const tariffsList = expectArray(groupRaw.tariffs, `packages.${pkgId}.tariffs`).map(
        (tItem, tIdx): MutablePackageTariff => {
          const tLabel = `packages.${pkgId}.tariffs[${tIdx}]`
          const tObj = expectRecord(tItem, tLabel)
          const features = expectArray(tObj.features, `${tLabel}.features`).map(
            (fItem, fIdx): TariffFeature => {
              const fLabel = `${tLabel}.features[${fIdx}]`
              const fObj = expectRecord(fItem, fLabel)
              return {
                id: expectId(fObj.id, `${fLabel}.id`, seenFeatureIds),
                label: expectString(fObj.label, `${fLabel}.label`),
                required: expectBoolean(fObj.required, `${fLabel}.required`),
                priceDelta: expectNumber(fObj.priceDelta, `${fLabel}.priceDelta`, 0, MAX_PRICE),
                defaultChecked: expectBoolean(fObj.defaultChecked, `${fLabel}.defaultChecked`),
              }
            },
          )
          return {
            id: expectId(tObj.id, `${tLabel}.id`, seenTariffIds),
            label: expectString(tObj.label, `${tLabel}.label`),
            price: expectNumber(tObj.price, `${tLabel}.price`, 0, MAX_PRICE),
            video: expectMediaPath(tObj.video, `${tLabel}.video`, false, migrateLegacy),
            duration: expectString(tObj.duration, `${tLabel}.duration`),
            guests: expectString(tObj.guests, `${tLabel}.guests`),
            features,
          }
        },
      )
      if (tariffsList.length === 0) fail(`packages.${pkgId}.tariffs: кем дегенде 1 тариф болуы тиіс.`)
      packages[pkgId] = {
        id: pkgId,
        label: groupLabel,
        tariffs: tariffsList as [MutablePackageTariff, ...MutablePackageTariff[]],
      }
    }

    const addonsRaw = expectRecord(root.addons, 'addons')
    const addons = {} as Record<BookingAddonId, BookingAddon>
    for (const addonId of ADDON_IDS) {
      const aObj = expectRecord(addonsRaw[addonId], `addons.${addonId}`)
      addons[addonId] = {
        id: addonId,
        label: expectString(aObj.label, `addons.${addonId}.label`),
        price: expectNumber(aObj.price, `addons.${addonId}.price`, 0, MAX_PRICE),
      }
    }

    const whyRaw = expectRecord(root.whyUs, 'whyUs')
    const pillarIds = new Set<string>()
    const pillarsList = expectArray(whyRaw.pillars, 'whyUs.pillars').map((item, idx): WhyPillarItem => {
      const pLabel = `whyUs.pillars[${idx}]`
      const obj = expectRecord(item, pLabel)
      return {
        id: expectId(obj.id, `${pLabel}.id`, pillarIds),
        number: expectString(obj.number, `${pLabel}.number`),
        icon: expectEnum<WhyPillarIcon>(obj.icon, WHY_PILLAR_ICONS, `${pLabel}.icon`),
        title: expectString(obj.title, `${pLabel}.title`),
        description: expectString(obj.description, `${pLabel}.description`),
      }
    })
    if (pillarsList.length === 0) fail('whyUs.pillars: кем дегенде 1 тармақ болуы тиіс.')
    const whyUs: SiteConfig['whyUs'] = {
      eyebrow: expectString(whyRaw.eyebrow, 'whyUs.eyebrow'),
      heading: expectString(whyRaw.heading, 'whyUs.heading'),
      background: expectMediaPath(whyRaw.background, 'whyUs.background', false, migrateLegacy),
      audio: expectMediaPath(whyRaw.audio, 'whyUs.audio', false, migrateLegacy),
      audioDuration: expectString(whyRaw.audioDuration, 'whyUs.audioDuration'),
      pillars: pillarsList as [WhyPillarItem, ...WhyPillarItem[]],
    }

    const bookingRaw = expectRecord(root.booking, 'booking')
    const booking: SiteConfig['booking'] = {
      background: expectMediaPath(bookingRaw.background, 'booking.background', false, migrateLegacy),
    }

    const clusterIds = new Set<string>()
    const tileIds = new Set<string>()
    const galleryClusters = expectArray(root.galleryClusters, 'galleryClusters').map(
      (item, idx): MutableGalleryCluster => {
        const cLabel = `galleryClusters[${idx}]`
        const obj = expectRecord(item, cLabel)
        const tilesRaw = expectArray(obj.tiles, `${cLabel}.tiles`, 3)
        if (tilesRaw.length !== 3) fail(`${cLabel}.tiles: дәл 3 плитка болуы тиіс.`)
        return {
          id: expectId(obj.id, `${cLabel}.id`, clusterIds),
          layout: expectEnum<GalleryClusterLayout>(obj.layout, GALLERY_CLUSTER_LAYOUTS, `${cLabel}.layout`),
          tiles: [
            parseGalleryTile(tilesRaw[0], `${cLabel}.tiles[0]`, tileIds, migrateLegacy),
            parseGalleryTile(tilesRaw[1], `${cLabel}.tiles[1]`, tileIds, migrateLegacy),
            parseGalleryTile(tilesRaw[2], `${cLabel}.tiles[2]`, tileIds, migrateLegacy),
          ],
        }
      },
    )

    const reviewsRaw = expectRecord(root.reviews, 'reviews')
    const reviewIds = new Set<string>()
    const reviewItems = expectArray(reviewsRaw.items, 'reviews.items').map((item, idx) =>
      parseReviewItem(item, idx, reviewIds, migrateLegacy),
    )
    const socialIds = new Set<string>()
    const socialCards = expectArray(reviewsRaw.socialCards, 'reviews.socialCards').map(
      (item, idx): SocialTrustCard => {
        const sLabel = `reviews.socialCards[${idx}]`
        const obj = expectRecord(item, sLabel)
        const id = expectEnum<SocialPlatformId>(obj.id, SOCIAL_PLATFORM_IDS, `${sLabel}.id`)
        if (socialIds.has(id)) fail(`reviews.socialCards: "${id}" қайталанбауы тиіс.`)
        socialIds.add(id)
        const card: SocialTrustCard = {
          id,
          title: expectString(obj.title, `${sLabel}.title`),
          subtitle: expectString(obj.subtitle, `${sLabel}.subtitle`),
        }
        if (obj.eyebrow !== undefined && obj.eyebrow !== '') {
          card.eyebrow = expectString(obj.eyebrow, `${sLabel}.eyebrow`, true)
        }
        if (obj.verified !== undefined) {
          card.verified = expectBoolean(obj.verified, `${sLabel}.verified`)
        }
        if (obj.starRating !== undefined) {
          card.starRating = expectBoolean(obj.starRating, `${sLabel}.starRating`)
        }
        if (obj.href !== undefined && obj.href !== '') {
          card.href = expectUrlOrPath(obj.href, `${sLabel}.href`, true)
        }
        return card
      },
    )
    const reviews: SiteConfig['reviews'] = {
      background: expectMediaPath(reviewsRaw.background, 'reviews.background', false, migrateLegacy),
      items: reviewItems,
      socialCards,
    }

    const seenSlots = new Set<string>()
    const timeSlotsList = expectArray(root.timeSlots, 'timeSlots').map((slot, idx) => {
      const value = expectString(slot, `timeSlots[${idx}]`)
      if (!TIME_SLOT_RE.test(value)) fail(`timeSlots[${idx}]: HH:MM форматында болуы тиіс (мысалы: 16:30).`)
      if (seenSlots.has(value)) fail(`timeSlots: "${value}" қайталанбауы тиіс.`)
      seenSlots.add(value)
      return value
    })
    if (timeSlotsList.length === 0) fail('timeSlots: кем дегенде 1 уақыт слоты болуы тиіс.')
    const timeSlots = timeSlotsList as [string, ...string[]]

    const mediaRaw = expectRecord(root.media, 'media')
    const heroMediaRaw = expectRecord(mediaRaw.hero, 'media.hero')
    const media: SiteConfig['media'] = {
      hero: {
        poster: expectMediaPath(heroMediaRaw.poster, 'media.hero.poster', false, migrateLegacy),
        asmrAudio: expectMediaPath(heroMediaRaw.asmrAudio, 'media.hero.asmrAudio', false, migrateLegacy),
      },
    }

    return {
      ok: true,
      data: {
        brand,
        contacts,
        heroRooms,
        audienceOptions,
        packages,
        addons,
        whyUs,
        booking,
        galleryClusters,
        reviews,
        timeSlots,
        media,
      },
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Жарамсыз деректер форматы.',
    }
  }
}

async function readBundledSiteContent(): Promise<SiteConfig> {
  try {
    const bundled = await useStorage('assets:site-content').getItem('site-content.json')
    if (bundled == null) return cloneSiteConfig(SITE_CONFIG)
    const parsed: unknown = typeof bundled === 'string' ? JSON.parse(bundled) : bundled
    const validated = validateSiteContent(parsed, { migrateLegacyMedia: true })
    if (!validated.ok) {
      console.error('[siteContent] Invalid bundled content, falling back to defaults:', validated.error)
      return cloneSiteConfig(SITE_CONFIG)
    }
    return validated.data
  } catch (err) {
    console.error('[siteContent] Failed to read bundled content, falling back to defaults:', err)
    return cloneSiteConfig(SITE_CONFIG)
  }
}

export async function readSiteContent(): Promise<SiteConfig> {
  const filePath = getContentFilePath()
  let raw: string
  try {
    raw = await readFile(filePath, 'utf8')
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return await readBundledSiteContent()
    }
    console.error('[siteContent] Failed to read content file:', err)
    return await readBundledSiteContent()
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    const validated = validateSiteContent(parsed, { migrateLegacyMedia: true })
    if (!validated.ok) {
      console.error('[siteContent] Invalid stored content, falling back to defaults:', validated.error)
      return cloneSiteConfig(SITE_CONFIG)
    }
    return validated.data
  } catch (err) {
    console.error('[siteContent] Corrupt JSON content, falling back to defaults:', err)
    return cloneSiteConfig(SITE_CONFIG)
  }
}

export async function writeSiteContent(data: SiteConfig): Promise<void> {
  assertLocalWritable()
  const filePath = getContentFilePath()
  const dir = path.dirname(filePath)
  await mkdir(dir, { recursive: true })
  const tmpPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf8')
    await rename(tmpPath, filePath)
  } catch (err) {
    await unlink(tmpPath).catch(() => {})
    throw err
  }
}

export async function resetSiteContent(): Promise<SiteConfig> {
  assertLocalWritable()
  const defaults = cloneSiteConfig(SITE_CONFIG)
  await writeSiteContent(defaults)
  return defaults
}
