import { createError, readBody } from 'h3'
import { requireAdminAuth } from '../utils/adminAuth'
import {
  assertLibraryFilesExist,
  assertLocalWritable,
  collectSelectedMediaNames,
  copySelectedToPublic,
  pruneUnselectedPublic,
} from '../utils/mediaLibrary'
import { validateSiteContent, writeSiteContent } from '../utils/siteContent'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  assertLocalWritable()
  const body: unknown = await readBody(event)
  const validated = validateSiteContent(body)
  if (!validated.ok) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: validated.error,
    })
  }
  await assertLibraryFilesExist(collectSelectedMediaNames(validated.data))
  await copySelectedToPublic(validated.data)
  await writeSiteContent(validated.data)
  await pruneUnselectedPublic(validated.data)
  return validated.data
})
