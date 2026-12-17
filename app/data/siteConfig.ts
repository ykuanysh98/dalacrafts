export type AudienceId = 'couple' | 'solo' | 'friends' | 'family' | 'gift'
export type PackageId = AudienceId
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

export interface PackageTariff {
  id: string
  label: string
  price: number
  video: string
}

export interface PackageGroup {
  id: PackageId
  label: string
  tariffs: readonly [PackageTariff, ...PackageTariff[]]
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
    couple: {
      id: 'couple',
      label: 'Жұптық кеш',
      tariffs: [
        { id: 'couple-standard', label: 'Стандарт', price: 25_000, video: '/media/hero/pottery-wheel.mp4' },
        { id: 'couple-vip', label: 'VIP', price: 35_000, video: '/media/hero/private-room.mp4' },
        { id: 'couple-private', label: 'Жеке бөлме', price: 40_000, video: '/media/hero/private-room.mp4' },
        { id: 'couple-romantic', label: 'Романтикалық кеш', price: 45_000, video: '/media/hero/romantic-room.mp4' },
      ],
    },
    solo: {
      id: 'solo',
      label: 'Жеке сеанс',
      tariffs: [
        { id: 'solo-standard', label: 'Стандарт', price: 15_000, video: '/media/hero/pottery-wheel.mp4' },
        { id: 'solo-master', label: 'Шебермен жеке', price: 22_000, video: '/media/hero/private-room.mp4' },
        { id: 'solo-vip', label: 'VIP сеанс', price: 28_000, video: '/media/hero/romantic-room.mp4' },
      ],
    },
    friends: {
      id: 'friends',
      label: 'Достармен',
      tariffs: [
        { id: 'friends-standard', label: 'Стандарт', price: 12_000, video: '/media/hero/pottery-wheel.mp4' },
        { id: 'friends-party', label: 'Кешкі жиын', price: 18_000, video: '/media/hero/private-room.mp4' },
        { id: 'friends-private', label: 'Жеке бөлме', price: 25_000, video: '/media/hero/romantic-room.mp4' },
      ],
    },
    family: {
      id: 'family',
      label: 'Отбасымен',
      tariffs: [
        { id: 'family-standard', label: 'Стандарт', price: 30_000, video: '/media/hero/pottery-wheel.mp4' },
        { id: 'family-private', label: 'Жеке бөлме', price: 38_000, video: '/media/hero/private-room.mp4' },
        { id: 'family-vip', label: 'VIP отбасылық', price: 48_000, video: '/media/hero/romantic-room.mp4' },
      ],
    },
    gift: {
      id: 'gift',
      label: 'Сыйлық сертификаты',
      tariffs: [
        { id: 'gift-solo', label: 'Жеке сертификат', price: 15_000, video: '/media/hero/pottery-wheel.mp4' },
        { id: 'gift-couple', label: 'Жұптық сертификат', price: 25_000, video: '/media/hero/romantic-room.mp4' },
        { id: 'gift-family', label: 'Отбасылық сертификат', price: 30_000, video: '/media/hero/private-room.mp4' },
        { id: 'gift-vip', label: 'VIP сертификат', price: 45_000, video: '/media/hero/romantic-room.mp4' },
      ],
    },
  } satisfies Record<PackageId, PackageGroup>,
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
