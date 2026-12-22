import { createError } from 'h3'
import { requireAdminAuth } from '../../../utils/adminAuth'
import {
  collectSelectedMediaNames,
  decodeMediaRouteParam,
  deleteLibraryMediaFile,
} from '../../../utils/mediaLibrary'
import { readSiteContent } from '../../../utils/siteContent'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  const name = decodeMediaRouteParam(event)
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: 'Bad Request', message: 'Файл атауы көрсетілмеді.' })
  }
  const config = await readSiteContent()
  await deleteLibraryMediaFile(name, collectSelectedMediaNames(config))
  return { ok: true }
})

