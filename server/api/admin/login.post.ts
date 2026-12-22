import { createError, readBody } from 'h3'
import {
  assertLoginRateLimit,
  clearFailedLogins,
  isAdminConfigured,
  recordFailedLogin,
  setAdminSessionCookie,
  verifyAdminPassword,
} from '../../utils/adminAuth'

export default defineEventHandler(async (event) => {
  if (!isAdminConfigured()) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'ADMIN_PASSWORD .env файлында орнатылмаған.',
    })
  }

  assertLoginRateLimit(event)

  const body = (await readBody(event)) as { password?: unknown } | null
  if (!body || typeof body.password !== 'string' || body.password.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Құпиясөзді енгізіңіз.',
    })
  }

  if (!verifyAdminPassword(body.password)) {
    recordFailedLogin(event)
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'Құпиясөз қате.',
    })
  }

  clearFailedLogins(event)
  setAdminSessionCookie(event)
  return { ok: true }
})

