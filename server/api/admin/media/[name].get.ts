import { createError } from 'h3'
import { requireAdminAuth } from '../../../utils/adminAuth'
import {
  decodeMediaRouteParam,
  getMediaLibraryDir,
  isVercelReadonly,
  resolveSafeFilePath,
  serveMediaFile,
} from '../../../utils/mediaLibrary'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  if (isVercelReadonly()) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }
  const name = decodeMediaRouteParam(event)
  const filePath = resolveSafeFilePath(getMediaLibraryDir(), name)
  if (!filePath) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }
  return await serveMediaFile(event, filePath, name, 'private, no-cache')
})

