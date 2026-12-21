import { requireAdminAuth } from '../../../utils/adminAuth'
import { collectSelectedMediaNames, listLibraryMedia } from '../../../utils/mediaLibrary'
import { readSiteContent } from '../../../utils/siteContent'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const config = await readSiteContent()
  return await listLibraryMedia(collectSelectedMediaNames(config))
})

