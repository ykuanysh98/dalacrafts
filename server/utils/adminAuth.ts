/// <reference path="../types/node-builtins.d.ts" />
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import {
  createError,
  deleteCookie,
  getCookie,
  getRequestIP,
  getRequestProtocol,
  setCookie,
  type H3Event,
} from 'h3'

const SESSION_COOKIE_NAME = 'dc_admin_session'
const SESSION_TTL_MS = 24 * 60 * 60 * 1000
const MAX_LOGIN_ATTEMPTS = 10
const LOGIN_WINDOW_MS = 15 * 60 * 1000

const failedLogins = new Map<string, { count: number; resetAt: number }>()

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? ''
}

export function isAdminConfigured(): boolean {
  return getAdminPassword().length > 0
}

function getSessionSecret(password: string): Buffer {
  const configuredSecret = process.env.ADMIN_SESSION_SECRET?.trim()
  if (configuredSecret) return sha256(configuredSecret)
  return createHmac('sha256', 'dalacrafts-admin-session-v1').update(password).digest()
}

function signPayload(payloadB64: string, secret: Buffer): string {
  return createHmac('sha256', secret).update(payloadB64).digest('base64url')
}

function isTrustedProxy(): boolean {
  return process.env.TRUST_PROXY === 'true'
}

function isSecureRequest(event: H3Event): boolean {
  return getRequestProtocol(event, { xForwardedProto: isTrustedProxy() }) === 'https'
}

function getClientKey(event: H3Event): string {
  return getRequestIP(event, { xForwardedFor: isTrustedProxy() }) ?? 'unknown'
}

function pruneExpiredAttempts(now: number) {
  for (const [key, entry] of failedLogins.entries()) {
    if (entry.resetAt <= now) failedLogins.delete(key)
  }
}

export function assertLoginRateLimit(event: H3Event) {
  const now = Date.now()
  if (failedLogins.size > 200) pruneExpiredAttempts(now)
  const entry = failedLogins.get(getClientKey(event))
  if (!entry) return
  if (entry.resetAt <= now) {
    failedLogins.delete(getClientKey(event))
    return
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
      message: 'Тым көп сәтсіз әрекет. 15 минуттан кейін қайталап көріңіз.',
    })
  }
}

export function recordFailedLogin(event: H3Event) {
  const now = Date.now()
  const key = getClientKey(event)
  const entry = failedLogins.get(key)
  if (!entry || entry.resetAt <= now) {
    failedLogins.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS })
    return
  }
  entry.count += 1
}

export function clearFailedLogins(event: H3Event) {
  failedLogins.delete(getClientKey(event))
}

export function verifyAdminPassword(candidate: string): boolean {
  const expected = getAdminPassword()
  if (!expected || !candidate) return false
  return timingSafeEqual(sha256(candidate), sha256(expected))
}

export function setAdminSessionCookie(event: H3Event) {
  const password = getAdminPassword()
  const secret = getSessionSecret(password)
  const payloadB64 = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL_MS })).toString('base64url')
  const token = `${payloadB64}.${signPayload(payloadB64, secret)}`

  setCookie(event, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecureRequest(event),
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

export function clearAdminSessionCookie(event: H3Event) {
  deleteCookie(event, SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isSecureRequest(event),
  })
}

export function isAdminAuthenticated(event: H3Event): boolean {
  const password = getAdminPassword()
  if (!password) return false
  const token = getCookie(event, SESSION_COOKIE_NAME)
  if (!token) return false

  const dotIdx = token.indexOf('.')
  if (dotIdx <= 0 || dotIdx !== token.lastIndexOf('.')) return false

  const payloadB64 = token.slice(0, dotIdx)
  const signature = token.slice(dotIdx + 1)
  const expectedSig = signPayload(payloadB64, getSessionSecret(password))

  const sigBuf = Buffer.from(signature)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return false
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as { exp?: unknown }
    return typeof parsed.exp === 'number' && Number.isFinite(parsed.exp) && parsed.exp > Date.now()
  } catch {
    return false
  }
}

export function requireAdminAuth(event: H3Event) {
  if (!isAdminConfigured()) {
    throw createError({
      statusCode: 503,
      statusMessage: 'Service Unavailable',
      message: 'ADMIN_PASSWORD .env файлында орнатылмаған.',
    })
  }
  if (!isAdminAuthenticated(event)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'Авторизация қажет.',
    })
  }
}
