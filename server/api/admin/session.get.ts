import { setResponseHeader } from 'h3'
import { isAdminAuthenticated, isAdminConfigured } from '../../utils/adminAuth'
import { isVercelReadonly } from '../../utils/mediaLibrary'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return {
    configured: isAdminConfigured(),
    authenticated: isAdminAuthenticated(event),
    readonly: isVercelReadonly(),
  }
})

