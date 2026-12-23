/// <reference path="../types/node-builtins.d.ts" />
import { randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { copyFile, mkdir, readdir, rename, rm, stat, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createError, getHeader, getRouterParam, send, sendStream, setResponseHeader, setResponseStatus, type H3Event } from 'h3'
import type { SiteConfig } from '../../app/data/siteConfig'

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

export const UPLOAD_MAX_BYTES = 50 * 1024 * 1024
export const SAFE_MEDIA_NAME_RE =
  /^[a-z0-9][a-z0-9._-]{0,120}\.(webp|jpe?g|png|avif|gif|mp4|webm|mov|mp3|wav|ogg|m4a)$/i

const LEGACY_MEDIA_RE = /^\/media\/(audience|gallery|hero|reviews)\/([^/\\]+)$/
const PUBLIC_MEDIA_URL_RE = /^\/media\/([^/\\]+)$/

const EXT_INFO: Record<string, { kind: MediaKind; mime: string }> = {
  '.webp': { kind: 'image', mime: 'image/webp' },
  '.jpg': { kind: 'image', mime: 'image/jpeg' },
  '.jpeg': { kind: 'image', mime: 'image/jpeg' },
  '.png': { kind: 'image', mime: 'image/png' },
  '.avif': { kind: 'image', mime: 'image/avif' },
  '.gif': { kind: 'image', mime: 'image/gif' },
  '.mp4': { kind: 'video', mime: 'video/mp4' },
  '.webm': { kind: 'video', mime: 'video/webm' },
  '.mov': { kind: 'video', mime: 'video/quicktime' },
  '.mp3': { kind: 'audio', mime: 'audio/mpeg' },
  '.wav': { kind: 'audio', mime: 'audio/wav' },
  '.ogg': { kind: 'audio', mime: 'audio/ogg' },
  '.m4a': { kind: 'audio', mime: 'audio/mp4' },
}

const FTYP_BRANDS_BY_EXT: Record<string, readonly string[]> = {
  '.avif': ['avif', 'avis', 'mif1', 'msf1'],
  '.mp4': ['isom', 'iso2', 'iso5', 'iso6', 'avc1', 'mp41', 'mp42', 'dash', 'M4V '],
  '.mov': ['qt  '],
  '.m4a': ['M4A ', 'M4B '],
}

export function isVercelReadonly(): boolean {
  return process.env.VERCEL === '1' || process.env.VERCEL === 'true'
}

export function assertLocalWritable(): void {
  if (isVercelReadonly()) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'Vercel-де тек оқу режимі белсенді. Өзгерістерді локалды /admin панелінде сақтап, Git арқылы деплой жасаңыз.',
    })
  }
}

export function getMediaLibraryDir(): string {
  const configured = process.env.MEDIA_LIBRARY_DIR?.trim()
  if (configured) return path.resolve(configured)
  return path.resolve(process.cwd(), 'media-library')
}

export function getPublicMediaDir(): string {
  return path.resolve(process.cwd(), 'public/media')
}

export function isSafeMediaFilename(name: string): boolean {
  if (!name || path.basename(name) !== name || name.includes('..')) return false
  return SAFE_MEDIA_NAME_RE.test(name)
}

export function decodeMediaRouteParam(event: H3Event): string {
  const raw = getRouterParam(event, 'name') ?? ''
  try {
    return decodeURIComponent(raw)
  } catch {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Жарамсыз файл атауы.',
    })
  }
}

export function resolveSafeFilePath(baseDir: string, filename: string): string | null {
  if (!isSafeMediaFilename(filename)) return null
  const resolvedBase = path.resolve(baseDir)
  const resolvedTarget = path.resolve(resolvedBase, filename)
  if (!resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)) return null
  return resolvedTarget
}

export function getMediaMimeType(filename: string): string | null {
  return EXT_INFO[path.extname(filename).toLowerCase()]?.mime ?? null
}

export function getMediaKind(filename: string): MediaKind | null {
  return EXT_INFO[path.extname(filename).toLowerCase()]?.kind ?? null
}

export function normalizeLegacyMediaPath(value: string): string {
  const match = LEGACY_MEDIA_RE.exec(value)
  if (!match) return value
  const [, section, file] = match
  if (!section || !file) return value
  return `/media/${section}-${file}`
}

export function extractLocalMediaName(value: string | undefined): string | null {
  if (!value) return null
  const match = PUBLIC_MEDIA_URL_RE.exec(value)
  const name = match?.[1]
  if (!name || !isSafeMediaFilename(name)) return null
  return name
}

function bytesToAscii(data: Uint8Array, start: number, end: number): string {
  let out = ''
  const limit = Math.min(data.length, end)
  for (let i = start; i < limit; i++) {
    out += String.fromCharCode(data[i] ?? 0)
  }
  return out
}

function matchesPrefix(data: Uint8Array, prefix: readonly number[]): boolean {
  if (data.length < prefix.length) return false
  for (let i = 0; i < prefix.length; i++) {
    if (data[i] !== prefix[i]) return false
  }
  return true
}

function readUint32BE(data: Uint8Array, offset: number): number {
  return (
    ((data[offset] ?? 0) * 0x1000000) +
    (((data[offset + 1] ?? 0) << 16) | ((data[offset + 2] ?? 0) << 8) | (data[offset + 3] ?? 0))
  )
}

function matchesFtypBrands(data: Uint8Array, allowedBrands: readonly string[]): boolean {
  if (data.length < 12) return false
  if (bytesToAscii(data, 4, 8) !== 'ftyp') return false
  const boxSize = Math.min(readUint32BE(data, 0), data.length)
  const majorBrand = bytesToAscii(data, 8, 12)
  if (allowedBrands.includes(majorBrand)) return true
  for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
    const compatible = bytesToAscii(data, offset, offset + 4)
    if (allowedBrands.includes(compatible)) return true
  }
  return false
}

export function verifyMagicBytes(ext: string, data: Uint8Array): boolean {
  const lower = ext.toLowerCase()
  const ftypBrands = FTYP_BRANDS_BY_EXT[lower]
  if (ftypBrands) return matchesFtypBrands(data, ftypBrands)

  switch (lower) {
    case '.png':
      return matchesPrefix(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    case '.jpg':
    case '.jpeg':
      return matchesPrefix(data, [0xff, 0xd8, 0xff])
    case '.gif': {
      const sig = bytesToAscii(data, 0, 6)
      return sig === 'GIF87a' || sig === 'GIF89a'
    }
    case '.webp':
      return data.length >= 12 && bytesToAscii(data, 0, 4) === 'RIFF' && bytesToAscii(data, 8, 12) === 'WEBP'
    case '.webm':
      return matchesPrefix(data, [0x1a, 0x45, 0xdf, 0xa3])
    case '.wav':
      return data.length >= 12 && bytesToAscii(data, 0, 4) === 'RIFF' && bytesToAscii(data, 8, 12) === 'WAVE'
    case '.ogg':
      return bytesToAscii(data, 0, 4) === 'OggS'
    case '.mp3':
      if (bytesToAscii(data, 0, 3) === 'ID3') return true
      return data.length >= 2 && data[0] === 0xff && ((data[1] ?? 0) & 0xe0) === 0xe0
    default:
      return false
  }
}

function sanitizeUploadBase(rawBase: string): string {
  const slug = rawBase
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[-._]+|[-._]+$/g, '')
    .slice(0, 80)
  return slug || `media-${Date.now().toString(36)}`
}

export function collectSelectedMediaNames(config: SiteConfig): Set<string> {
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

  return names
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    const s = await stat(filePath)
    return s.isFile()
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw err
  }
}

export async function assertLibraryFilesExist(names: Iterable<string>): Promise<void> {
  const libDir = getMediaLibraryDir()
  const missing: string[] = []
  for (const name of names) {
    const target = resolveSafeFilePath(libDir, name)
    if (!target || !(await fileExists(target))) {
      missing.push(name)
    }
  }
  if (missing.length > 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: `Медиа кітапханада табылмады: ${missing.join(', ')}.`,
    })
  }
}

export async function copySelectedToPublic(config: SiteConfig): Promise<void> {
  assertLocalWritable()
  const libDir = getMediaLibraryDir()
  const pubDir = getPublicMediaDir()
  await mkdir(pubDir, { recursive: true })

  for (const name of collectSelectedMediaNames(config)) {
    const src = resolveSafeFilePath(libDir, name)
    const dest = resolveSafeFilePath(pubDir, name)
    if (!src || !dest) continue

    const srcStat = await stat(src)
    let needsCopy = true
    try {
      const destStat = await stat(dest)
      if (destStat.isFile() && destStat.size === srcStat.size && destStat.mtimeMs >= srcStat.mtimeMs) {
        needsCopy = false
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err
    }

    if (!needsCopy) continue
    const tmpDest = `${dest}.${process.pid}.${randomUUID()}.tmp`
    try {
      await copyFile(src, tmpDest)
      await rename(tmpDest, dest)
    } catch (err) {
      await unlink(tmpDest).catch(() => {})
      throw err
    }
  }
}

export async function pruneUnselectedPublic(config: SiteConfig): Promise<void> {
  assertLocalWritable()
  const pubDir = getPublicMediaDir()
  await mkdir(pubDir, { recursive: true })
  const selected = collectSelectedMediaNames(config)
  const entries = await readdir(pubDir)

  for (const entry of entries) {
    if (entry === '.gitkeep') continue
    const target = path.resolve(pubDir, entry)
    if (!target.startsWith(`${pubDir}${path.sep}`)) continue
    const entryStat = await stat(target).catch(() => null)
    if (!entryStat) continue
    if (entryStat.isDirectory()) {
      await rm(target, { recursive: true, force: true })
    } else if (!selected.has(entry)) {
      await unlink(target).catch(() => {})
    }
  }
}

export async function listLibraryMedia(usedNames: Set<string>): Promise<MediaLibraryItem[]> {
  if (isVercelReadonly()) return []
  const libDir = getMediaLibraryDir()
  await mkdir(libDir, { recursive: true })
  const entries = await readdir(libDir)
  const items: MediaLibraryItem[] = []

  for (const name of entries) {
    const filePath = resolveSafeFilePath(libDir, name)
    const kind = getMediaKind(name)
    if (!filePath || !kind) continue
    const s = await stat(filePath).catch(() => null)
    if (!s || !s.isFile()) continue
    items.push({
      name,
      url: `/media/${name}`,
      previewUrl: `/api/admin/media/${encodeURIComponent(name)}`,
      kind,
      size: s.size,
      updatedAt: s.mtime.toISOString(),
      used: usedNames.has(name),
    })
  }

  items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name))
  return items
}

export async function saveUploadedMedia(originalName: string, data: Uint8Array): Promise<MediaLibraryItem> {
  assertLocalWritable()
  if (data.byteLength === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Файл бос.',
    })
  }
  if (data.byteLength > UPLOAD_MAX_BYTES) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Файл өлшемі 50 МБ-тан аспауы тиіс.',
    })
  }

  const ext = path.extname(path.basename(originalName)).toLowerCase()
  const extInfo = EXT_INFO[ext]
  if (!extInfo) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Қолдау көрсетілмейтін файл форматы (SVG рұқсат етілмейді).',
    })
  }

  if (!verifyMagicBytes(ext, data)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Файл мазмұны оның кеңейтіміне сәйкес келмейді.',
    })
  }

  const libDir = getMediaLibraryDir()
  await mkdir(libDir, { recursive: true })
  const rawBase = path.basename(originalName).slice(0, -ext.length)
  const slug = sanitizeUploadBase(rawBase)
  let filename = `${slug}${ext}`
  let targetPath = resolveSafeFilePath(libDir, filename)

  if (!targetPath || (await fileExists(targetPath))) {
    filename = `${slug}-${Date.now().toString(36)}-${randomUUID().slice(0, 4)}${ext}`
    targetPath = resolveSafeFilePath(libDir, filename)
  }
  if (!targetPath) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Файл атауын өңдеу мүмкін болмады.',
    })
  }

  const tmpPath = `${targetPath}.${process.pid}.${randomUUID()}.tmp`
  try {
    await writeFile(tmpPath, data)
    await rename(tmpPath, targetPath)
  } catch (err) {
    await unlink(tmpPath).catch(() => {})
    throw err
  }

  const s = await stat(targetPath)
  return {
    name: filename,
    url: `/media/${filename}`,
    previewUrl: `/api/admin/media/${encodeURIComponent(filename)}`,
    kind: extInfo.kind,
    size: s.size,
    updatedAt: s.mtime.toISOString(),
    used: false,
  }
}

export async function deleteLibraryMediaFile(filename: string, usedNames: Set<string>): Promise<void> {
  assertLocalWritable()
  const libPath = resolveSafeFilePath(getMediaLibraryDir(), filename)
  if (!libPath) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Жарамсыз файл атауы.',
    })
  }
  if (usedNames.has(filename)) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: 'Бұл файл сайтта қолданылып тұр. Алдымен басқа медиа таңдап, сақтаңыз.',
    })
  }
  if (!(await fileExists(libPath))) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: 'Файл кітапханадан табылмады.',
    })
  }

  await unlink(libPath)
  const pubPath = resolveSafeFilePath(getPublicMediaDir(), filename)
  if (pubPath) {
    await unlink(pubPath).catch((err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') throw err
    })
  }
}

export async function serveMediaFile(
  event: H3Event,
  filePath: string,
  filename: string,
  cacheControl: string,
) {
  const mime = getMediaMimeType(filename)
  if (!mime) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  let fileStat
  try {
    fileStat = await stat(filePath)
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw createError({ statusCode: 404, statusMessage: 'Not Found' })
    }
    throw err
  }
  if (!fileStat.isFile()) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  const total = fileStat.size
  const etag = `"${total}-${Math.trunc(fileStat.mtimeMs)}"`
  setResponseHeader(event, 'Content-Type', mime)
  setResponseHeader(event, 'Accept-Ranges', 'bytes')
  setResponseHeader(event, 'Cache-Control', cacheControl)
  setResponseHeader(event, 'ETag', etag)
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  if (getHeader(event, 'if-none-match') === etag) {
    setResponseStatus(event, 304)
    return send(event, '')
  }

  const rangeHeader = getHeader(event, 'range')
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim())
    if (!match) {
      setResponseStatus(event, 416)
      setResponseHeader(event, 'Content-Range', `bytes */${total}`)
      return send(event, '')
    }
    const [, startStr, endStr] = match
    let start: number
    let end: number
    if (!startStr && !endStr) {
      setResponseStatus(event, 416)
      setResponseHeader(event, 'Content-Range', `bytes */${total}`)
      return send(event, '')
    } else if (!startStr && endStr) {
      const suffix = Number(endStr)
      if (!Number.isInteger(suffix) || suffix <= 0) {
        setResponseStatus(event, 416)
        setResponseHeader(event, 'Content-Range', `bytes */${total}`)
        return send(event, '')
      }
      start = Math.max(0, total - suffix)
      end = total - 1
    } else {
      start = Number(startStr)
      end = endStr ? Math.min(Number(endStr), total - 1) : total - 1
    }

    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= total || end < start) {
      setResponseStatus(event, 416)
      setResponseHeader(event, 'Content-Range', `bytes */${total}`)
      return send(event, '')
    }

    setResponseStatus(event, 206)
    setResponseHeader(event, 'Content-Range', `bytes ${start}-${end}/${total}`)
    setResponseHeader(event, 'Content-Length', end - start + 1)
    if (event.method === 'HEAD') return send(event, '')
    return sendStream(event, createReadStream(filePath, { start, end }))
  }

  setResponseHeader(event, 'Content-Length', total)
  if (event.method === 'HEAD') return send(event, '')
  return sendStream(event, createReadStream(filePath))
}
