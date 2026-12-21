import { createError, getHeader, readMultipartFormData } from 'h3'
import { requireAdminAuth } from '../../../utils/adminAuth'
import { saveUploadedMedia, UPLOAD_MAX_BYTES } from '../../../utils/mediaLibrary'

const MULTIPART_OVERHEAD_BYTES = 1024 * 1024

export default defineEventHandler(async (event) => {
  requireAdminAuth(event)
  const rawLength = Number(getHeader(event, 'content-length'))
  if (Number.isFinite(rawLength) && rawLength > UPLOAD_MAX_BYTES + MULTIPART_OVERHEAD_BYTES) {
    throw createError({
      statusCode: 413,
      statusMessage: 'Payload Too Large',
      message: 'Файл өлшемі 50 МБ-тан аспауы тиіс.',
    })
  }
  const parts = await readMultipartFormData(event)
  const filePart = parts?.find((part) => part.name === 'file' && part.filename && part.data)
  if (!filePart || !filePart.filename) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'Жүктелетін файл табылмады.',
    })
  }
  return await saveUploadedMedia(filePart.filename, filePart.data)
})

