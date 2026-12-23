import { createError } from 'h3'
import { cloneSiteConfig, SITE_CONFIG } from '../../../app/data/siteConfig'
import { requireAdminAuth } from '../../utils/adminAuth'
import {
  assertLibraryFilesExist,
  assertLocalWritable,
  collectSelectedMediaNames,
  copySelectedToPublic,
  pruneUnselectedPublic,
} from '../../utils/mediaLibrary'
import { resetSiteContent } from '../../utils/siteContent'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  assertLocalWritable()
  const defaults = cloneSiteConfig(SITE_CONFIG)
  try {
    await assertLibraryFilesExist(collectSelectedMediaNames(defaults))
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Әдепкі медиа файлдар табылмады.'
    throw createError({
      statusCode: 409,
      statusMessage: 'Conflict',
      message: `Әдепкі күйге қайтару мүмкін емес: ${message}`,
    })
  }
  await copySelectedToPublic(defaults)
  const reset = await resetSiteContent()
  await pruneUnselectedPublic(reset)
  return reset
})
