import { createError } from 'h3'
import { requireAdminAuth } from '../../../utils/adminAuth'
import {
  decodeMediaRouteParam,
  getMediaLibraryDir,
  resolveSafeFilePath,
  serveMediaFile,
} from '../../../utils/mediaLibrary'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  const name = decodeMediaRouteParam(event)
  const filePath = resolveSafeFilePath(getMediaLibraryDir(), name)
  if (!filePath) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }
  return await serveMediaFile(event, filePath, name, 'private, no-cache')
})

