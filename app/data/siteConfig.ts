export type AudienceId = 'couple' | 'solo' | 'friends' | 'family' | 'gift'
export type PackageId = 'couple' | 'solo' | 'friends' | 'family'
export type BookingMode = 'self' | 'gift'
export type TimeSlot = '15:00' | '17:30' | '20:00'

export type HeroRoomId = 'main-hall' | 'private-room' | 'romantic-room'

export interface HeroRoom {
  id: HeroRoomId
  label: string
  video: string
  panorama360: string
}

export interface AudienceOption {
  id: AudienceId
  label: string
  image: string
  targetSection: '#packages' | '#booking'
}

export interface PackageOption {
  id: PackageId
  label: string
  price: number
}

export const SITE_CONFIG = {
  brand: {
    name: 'DALACRAFTS',
    address: 'Алматы, Төле би 45',
    parkingNote: 'Тегін паркинг',
    copyrightYear: 2026,
  },
  contacts: {
    whatsappPhone: '77000000000',
    kaspiQrUrl: '',
  },
  heroRooms: [
    {
      id: 'main-hall',
      label: 'Негізгі Зал',
      video: '/media/hero/pottery-wheel.mp4',
      panorama360: '/media/hero/studio-360.jpeg',
    },
    {
      id: 'private-room',
      label: 'Жеке бөлме',
      video: '/media/hero/private-room.mp4',
      panorama360: '/media/hero/studio-360.jpeg',
    },
    {
      id: 'romantic-room',
      label: 'Романтикалық бөлме',
      video: '/media/hero/romantic-room.mp4',
      panorama360: '/media/hero/studio-360.jpeg',
    },
  ] as const satisfies readonly HeroRoom[],
  audienceOptions: [
    { id: 'couple', label: 'Жұбыммен', image: '/media/audience/couple.png', targetSection: '#packages' },
    { id: 'solo', label: 'Жалғыз', image: '/media/audience/solo.png', targetSection: '#packages' },
    { id: 'friends', label: 'Достармен', image: '/media/audience/friends.png', targetSection: '#packages' },
    { id: 'family', label: 'Отбасымен', image: '/media/audience/family.png', targetSection: '#packages' },
    { id: 'gift', label: 'Сыйлыққа', image: '/media/audience/gift.png', targetSection: '#booking' },
  ] as const satisfies readonly AudienceOption[],
  packages: {
    couple: { id: 'couple', label: 'Жұптық кеш', price: 25_000 },
    solo: { id: 'solo', label: 'Жеке сеанс', price: 15_000 },
    friends: { id: 'friends', label: 'Достармен', price: 12_000 },
    family: { id: 'family', label: 'Отбасымен', price: 30_000 },
  } satisfies Record<PackageId, PackageOption>,
  addons: {
    coloredGlaze: { label: 'Түрлі-түсті глазурь', price: 3_000 },
    photoVideo: { label: 'Фото/видео түсірілім', price: 0 },
  },
  timeSlots: ['15:00', '17:30', '20:00'] as const satisfies readonly TimeSlot[],
  media: {
    hero: {
      poster: '/media/hero/pottery-wheel-poster.jpeg',
      asmrAudio: '/media/hero/asmr-wheel.mp3',
    },
  },
} as const

