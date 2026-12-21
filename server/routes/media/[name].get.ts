import { createError } from 'h3'
import {
  collectSelectedMediaNames,
  decodeMediaRouteParam,
  getPublicMediaDir,
  resolveSafeFilePath,
  serveMediaFile,
} from '../../utils/mediaLibrary'
import { readSiteContent } from '../../utils/siteContent'

export default defineEventHandler(async (event) => {
  const name = decodeMediaRouteParam(event)
  const filePath = resolveSafeFilePath(getPublicMediaDir(), name)
  if (!filePath) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }
  const config = await readSiteContent()
  if (!collectSelectedMediaNames(config).has(name)) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }
  return await serveMediaFile(event, filePath, name, 'public, no-cache')
})

