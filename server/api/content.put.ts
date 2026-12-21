import { createError, readBody } from 'h3'
import { requireAdminAuth } from '../utils/adminAuth'
import { validateSiteContent, writeSiteContent } from '../utils/siteContent'

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  const body: unknown = await readBody(event)
  const validated = validateSiteContent(body)
  if (!validated.ok) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: validated.error,
    })
  }
  await writeSiteContent(validated.data)
  return validated.data
})

