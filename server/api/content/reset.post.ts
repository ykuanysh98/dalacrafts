import { requireAdminAuth } from '../../utils/adminAuth'
import { resetSiteContent } from '../../utils/siteContent'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  return await resetSiteContent()
})

