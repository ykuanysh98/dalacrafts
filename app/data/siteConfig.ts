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
  duration: string
  guests: string
  features: readonly string[]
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
        {
          id: 'couple-standard',
          label: 'Стандарт',
          price: 25_000,
          video: '/media/hero/pottery-wheel.mp4',
          duration: '90 мин',
          guests: '2 адам',
          features: [
            'Қыш дөңгелегінде 2 бұйым жасау',
            'Шебердің толық сүйемелдеуі және барлық материал',
            'Пеште күйдіру және мөлдір базалық глазурь',
          ],
        },
        {
          id: 'couple-vip',
          label: 'VIP',
          price: 35_000,
          video: '/media/hero/private-room.mp4',
          duration: '120 мин',
          guests: '2 адам',
          features: [
            'Қыш дөңгелегі + қолмен илеу (4 бұйымға дейін)',
            'Түрлі-түсті глазурьмен бояу сеансы кіреді',
            'Шай, тәттілер және естелік фото-сәттер',
          ],
        },
        {
          id: 'couple-private',
          label: 'Жеке бөлме',
          price: 40_000,
          video: '/media/hero/private-room.mp4',
          duration: '120 мин',
          guests: '2 адам',
          features: [
            'Бөгде қонақсыз толық жеке шеберхана бөлмесі',
            'Жеке шебер, барлық материал және екі күйдіру',
            'Өз музыкаңыз және шай үстелі',
          ],
        },
        {
          id: 'couple-romantic',
          label: 'Романтикалық кеш',
          price: 45_000,
          video: '/media/hero/romantic-room.mp4',
          duration: '150 мин',
          guests: '2 адам',
          features: [
            'Майшамдармен безендірілген романтикалық жеке бөлме',
            'Қыш дөңгелегі, глазурь және күйдіру толық кіреді',
            'Жемістер, десерт, сусындар және мини-фотосессия',
          ],
        },
      ],
    },
    solo: {
      id: 'solo',
      label: 'Жеке сеанс',
      tariffs: [
        {
          id: 'solo-standard',
          label: 'Стандарт',
          price: 15_000,
          video: '/media/hero/pottery-wheel.mp4',
          duration: '90 мин',
          guests: '1 адам',
          features: [
            'Қыш дөңгелегінде 1–2 бұйым жасау',
            'Саз, құрал-жабдық және пеште күйдіру кіреді',
            'Шай мен тыныш медитативті атмосфера',
          ],
        },
        {
          id: 'solo-master',
          label: 'Шебермен жеке',
          price: 22_000,
          video: '/media/hero/private-room.mp4',
          duration: '120 мин',
          guests: '1 адам',
          features: [
            'Шебермен 1-ге-1 тереңдетілген практика',
            'Күрделі пішіндерді игеру және базалық глазурь',
            'Жеке кеңістік пен толық назар',
          ],
        },
        {
          id: 'solo-vip',
          label: 'VIP сеанс',
          price: 28_000,
          video: '/media/hero/romantic-room.mp4',
          duration: '150 мин',
          guests: '1 адам',
          features: [
            'Жеке бөлмеде еркін шығармашылық (3 бұйымға дейін)',
            'Түрлі-түсті глазурьмен бояу және екі күйдіру',
            'Кофе/шай, тәттілер және процесс видеосы',
          ],
        },
      ],
    },
    friends: {
      id: 'friends',
      label: 'Достармен',
      tariffs: [
        {
          id: 'friends-standard',
          label: 'Стандарт',
          price: 12_000,
          video: '/media/hero/pottery-wheel.mp4',
          duration: '90 мин',
          guests: '1 адамнан (3+)',
          features: [
            'Әр қатысушыға 1–2 бұйым (қыш дөңгелегі немесе қолмен)',
            'Барлық саз, алжапқыш және күйдіру кіреді',
            'Көңілді атмосфера мен шебер көмегі',
          ],
        },
        {
          id: 'friends-party',
          label: 'Кешкі жиын',
          price: 18_000,
          video: '/media/hero/private-room.mp4',
          duration: '120 мин',
          guests: '1 адамнан (3+)',
          features: [
            'Жасау + сол күні түсті ангобпен безендіру',
            'Шай, жеңіл фуршет және естелік фотолар',
            'Туған күн мен достар кездесуіне мінсіз формат',
          ],
        },
        {
          id: 'friends-private',
          label: 'Жеке бөлме',
          price: 25_000,
          video: '/media/hero/romantic-room.mp4',
          duration: '150 мин',
          guests: '1 адамнан (4+)',
          features: [
            'Тек сіздің компанияға арналған жабық бөлме',
            'Глазурь, екі күйдіру және өз плейлистіңіз',
            'Фуршет аймағы мен шексіз шай-кофе',
          ],
        },
      ],
    },
    family: {
      id: 'family',
      label: 'Отбасымен',
      tariffs: [
        {
          id: 'family-standard',
          label: 'Стандарт',
          price: 30_000,
          video: '/media/hero/pottery-wheel.mp4',
          duration: '90 мин',
          guests: '3–4 адам',
          features: [
            'Ересектер мен балаларға арналған ортақ сеанс',
            'Әр мүшеге бұйым жасау және қауіпсіз материалдар',
            'Барлық бұйымды пеште күйдіру кіреді',
          ],
        },
        {
          id: 'family-private',
          label: 'Жеке бөлме',
          price: 38_000,
          video: '/media/hero/private-room.mp4',
          duration: '120 мин',
          guests: '3–5 адам',
          features: [
            'Отбасыға арналған тыныш жеке бөлме',
            'Қыш дөңгелегі + балаларға арналған еркін мүсіндеу',
            'Шай, тәттілер және отбасылық фото-сәт',
          ],
        },
        {
          id: 'family-vip',
          label: 'VIP отбасылық',
          price: 48_000,
          video: '/media/hero/romantic-room.mp4',
          duration: '150 мин',
          guests: '4–6 адам',
          features: [
            'Жеке кең бөлме және 2 шебердің қатар көмегі',
            'Түрлі-түсті глазурьмен бояу және екі күйдіру',
            'Отбасылық дастарқан мен фото/видео естелік',
          ],
        },
      ],
    },
    gift: {
      id: 'gift',
      label: 'Сыйлық сертификаты',
      tariffs: [
        {
          id: 'gift-solo',
          label: 'Жеке сертификат',
          price: 15_000,
          video: '/media/hero/pottery-wheel.mp4',
          duration: '6 ай жарамды',
          guests: '1 адам',
          features: [
            '1 адамға арналған толық қыш сеансы',
            'Электронды немесе қораптағы дизайндық сертификат',
            'Алушы өзіне ыңғайлы күнді таңдайды',
          ],
        },
        {
          id: 'gift-couple',
          label: 'Жұптық сертификат',
          price: 25_000,
          video: '/media/hero/romantic-room.mp4',
          duration: '6 ай жарамды',
          guests: '2 адам',
          features: [
            '2 адамға арналған «Жұптық кеш» форматы',
            'Барлық материалдар мен күйдіру толық кіреді',
            'Алматы бойынша жеткізу немесе жедел PDF',
          ],
        },
        {
          id: 'gift-family',
          label: 'Отбасылық сертификат',
          price: 30_000,
          video: '/media/hero/private-room.mp4',
          duration: '6 ай жарамды',
          guests: '3–4 адам',
          features: [
            'Отбасылық шығармашылық кеш сертификаты',
            'Балалар мен ата-аналарға ортақ формат',
            'Сыйлық қорабы мен ашықхат кіреді',
          ],
        },
        {
          id: 'gift-vip',
          label: 'VIP сертификат',
          price: 45_000,
          video: '/media/hero/romantic-room.mp4',
          duration: '6 ай жарамды',
          guests: '2 адам',
          features: [
            'Романтикалық жеке бөлме, майшам және фуршет',
            'Түрлі-түсті глазурь + фото-естелік толық кіреді',
            'Премиум сыйлық қаптамасы',
          ],
        },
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
