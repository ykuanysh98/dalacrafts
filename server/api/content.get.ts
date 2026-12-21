import { setResponseHeader } from 'h3'
import { readSiteContent } from '../utils/siteContent'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return await readSiteContent()
})

