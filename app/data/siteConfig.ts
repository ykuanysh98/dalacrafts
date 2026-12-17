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

export type GalleryClusterLayout =
  | 'portrait-left'
  | 'wide-top'
  | 'portrait-right'
  | 'portrait-wide-right'

export type GalleryTileSpan = 'row-2' | 'col-2'

export interface GalleryTile {
  id: string
  image: string
  video?: string
  alt: string
  span?: GalleryTileSpan
}

export interface GalleryCluster {
  id: string
  layout: GalleryClusterLayout
  tiles: readonly [GalleryTile, GalleryTile, GalleryTile]
}

export type ReviewKind = 'video' | 'audio' | 'whatsapp' | '2gis'

interface ReviewBase {
  id: string
  author: string
  quote: string
}

export interface VideoReviewItem extends ReviewBase {
  kind: 'video'
  age: string
  sessionLabel: string
  rating: number
  duration: string
  poster: string
  video: string
  instagram: string
  phone: string
}

export interface AudioReviewItem extends ReviewBase {
  kind: 'audio'
  age: string
  sessionLabel: string
  rating: number
  duration: string
  avatar: string
  audio: string
  instagram: string
  phone: string
  waveform: readonly number[]
}

export interface WhatsAppReviewItem extends ReviewBase {
  kind: 'whatsapp'
  avatar: string
  time: string
  instagram: string
  phone: string
}

export interface TwoGisReviewItem extends ReviewBase {
  kind: '2gis'
  rating: string
  sessionLabel: string
  dateLabel: string
}

export type ReviewItem =
  | VideoReviewItem
  | AudioReviewItem
  | WhatsAppReviewItem
  | TwoGisReviewItem

export type SocialPlatformId = '2gis' | 'instagram' | 'tiktok'

export interface SocialTrustCard {
  id: SocialPlatformId
  title: string
  subtitle: string
  ctaLabel: string
  href: string
  highlight?: boolean
}

const GALLERY_CLUSTERS: readonly GalleryCluster[] = [
  {
    id: 'cluster-a',
    layout: 'portrait-left',
    tiles: [
      {
        id: 'date-evening',
        image: '/media/gallery/date-evening.jpeg',
        video: '/media/hero/private-room.mp4',
        alt: 'DALACRAFTS шеберханасындағы жұптық кеш',
        span: 'row-2',
      },
      {
        id: 'friends',
        image: '/media/gallery/friends.jpeg',
        alt: 'Достармен қыш шеберлік сыныбы',
      },
      {
        id: 'birthday',
        image: '/media/gallery/birthday.jpeg',
        alt: 'Шеберханадағы туған күн кеші',
      },
    ],
  },
  {
    id: 'cluster-b',
    layout: 'wide-top',
    tiles: [
      {
        id: 'shelf-overview',
        image: '/media/gallery/shelf-overview.jpeg',
        video: '/media/hero/romantic-room.mp4',
        alt: 'Ағаш сөредегі дайын керамика бұйымдары',
        span: 'col-2',
      },
      {
        id: 'workshop',
        image: '/media/gallery/workshop.jpeg',
        alt: 'Шебердің қонаққа көмектесу сәті',
      },
      {
        id: 'bowl',
        image: '/media/gallery/bowl.jpeg',
        alt: 'Қолмен иленген саз тостағандар',
      },
    ],
  },
  {
    id: 'cluster-c',
    layout: 'portrait-right',
    tiles: [
      {
        id: 'family',
        image: '/media/gallery/family.jpeg',
        alt: 'Отбасылық шығармашылық кеш',
      },
      {
        id: 'clay-hands',
        image: '/media/gallery/clay-hands.jpeg',
        video: '/media/hero/pottery-wheel.mp4',
        alt: 'Қыш дөңгелегінде саз илеу процесі',
        span: 'row-2',
      },
      {
        id: 'glazing',
        image: '/media/gallery/glazing.jpeg',
        alt: 'Керамиканы глазурьмен бояу сәті',
      },
    ],
  },
  {
    id: 'cluster-d',
    layout: 'portrait-wide-right',
    tiles: [
      {
        id: 'solo-focus',
        image: '/media/gallery/solo-focus.jpeg',
        alt: 'Жеке қыш сеансындағы шығармашылық сәт',
        span: 'row-2',
      },
      {
        id: 'vase',
        image: '/media/gallery/vase.jpeg',
        alt: 'Қолдан жасалған керамикалық құмыралар',
      },
      {
        id: 'glazed-set',
        image: '/media/gallery/glazed-set.jpeg',
        alt: 'Глазурьмен әрленген дайын ыдыстар',
      },
    ],
  },
]

const REVIEW_ITEMS: readonly ReviewItem[] = [
  {
    id: '2gis-2',
    kind: '2gis',
    author: 'Санжар',
    rating: '5.0',
    sessionLabel: 'Достармен',
    dateLabel: '2GIS пікірі',
    quote: 'Достарымызбен туған күнге келдік — шай, музыка, шынайы шығармашылық демалыс болды.',
  },
  {
    id: 'whatsapp-2',
    kind: 'whatsapp',
    author: 'Камила',
    avatar: '/media/reviews/avatar-aruzhan.jpeg',
    quote: 'Қызымызбен отбасылық сеансқа келдік, екі сағаттың қалай өткенін байқамай қалдық! Міндетті түрде тағы келеміз.',
    time: '04:15 PM',
    instagram: '@kamila_almaty',
    phone: '+7 (705) 612-30-90',
  },
  {
    id: 'audio-2',
    kind: 'audio',
    author: 'Ернар',
    age: '31 жаста',
    sessionLabel: 'Отбасымен',
    rating: 5,
    duration: '0:18',
    avatar: '/media/reviews/avatar-nurlan.jpeg',
    audio: '/media/hero/asmr-wheel.mp3',
    quote: 'Жұмыстан кейін миды демалдыруға таптырмас орын екен. Жеке бөлмесі өте тыныш.',
    instagram: '@ernar_s',
    phone: '+7 (708) 211-45-67',
    waveform: [30, 54, 40, 76, 88, 60, 44, 70, 92, 62, 48, 80, 68, 38, 52, 74, 46, 64, 50, 34, 58, 42, 30, 24],
  },
  {
    id: 'video-3',
    kind: 'video',
    author: 'Дана',
    age: '25 жаста',
    sessionLabel: 'Жеке сеанс',
    rating: 5,
    duration: '0:21',
    poster: '/media/reviews/video-1-poster.jpeg',
    video: '/media/reviews/video-1.mp4',
    quote: 'Өз қолыммен жасаған шыныаяқтан таңертең кофе ішу — бөлек бір ләззат екен!',
    instagram: '@dana.studio',
    phone: '+7 (747) 509-12-88',
  },
  {
    id: 'video-2',
    kind: 'video',
    author: 'Мадина мен Арман',
    age: '26 жаста',
    sessionLabel: 'Жұптық кеш',
    rating: 5,
    duration: '0:19',
    poster: '/media/reviews/video-2-poster.jpeg',
    video: '/media/hero/romantic-room.mp4',
    quote: 'Кеш өте жылы өтті! Өзіміз жасаған қос кесені естелікке алып кеттік.',
    instagram: '@madina_arman',
    phone: '+7 (702) 418-90-14',
  },
  {
    id: 'video-1',
    kind: 'video',
    author: 'Айгерім',
    age: '24 жаста',
    sessionLabel: 'Жұптық сеанс',
    rating: 5,
    duration: '0:24',
    poster: '/media/reviews/video-1-poster.jpeg',
    video: '/media/reviews/video-1.mp4',
    quote: 'Алғаш рет келдік, атмосфера өте керемет болды! Шебер бәрін үйретті.',
    instagram: '@aigerim_k',
    phone: '+7 (707) 345-21-12',
  },
  {
    id: 'audio-1',
    kind: 'audio',
    author: 'Нұрлан',
    age: '28 жаста',
    sessionLabel: 'Жеке сеанс',
    rating: 5,
    duration: '0:15',
    avatar: '/media/reviews/avatar-nurlan.jpeg',
    audio: '/media/hero/asmr-wheel.mp3',
    quote: 'Ұстаз бәрін бабымен түсіндірді, өзім жасаған тостағанды әкеттім.',
    instagram: '@nurlan_clay',
    phone: '+7 (777) 888-22-33',
    waveform: [24, 42, 30, 68, 52, 92, 64, 48, 86, 98, 72, 40, 56, 36, 78, 54, 44, 66, 32, 50, 38, 28, 42, 22],
  },
  {
    id: 'whatsapp-1',
    kind: 'whatsapp',
    author: 'Аружан',
    avatar: '/media/reviews/avatar-aruzhan.jpeg',
    quote: 'Сәлеметсіз бе! Бүгін жұбайыммен бардық, өте ұнады! Ыдысымызды асыға күтеміз! Рақмет үлкен!',
    time: '12:32 PM',
    instagram: '@aruzhan_ceramics',
    phone: '+7 (701) 555-44-33',
  },
  {
    id: '2gis-1',
    kind: '2gis',
    author: 'Динара',
    rating: '5.0',
    sessionLabel: 'Отбасылық кеш',
    dateLabel: '2GIS пікірі',
    quote: 'Өте жайлы орын. Шеберлер өте мейірімді, бәрін үйретті. Күйдірілген ыдыстарды алдық!',
  },
  {
    id: 'video-4',
    kind: 'video',
    author: 'Әсел мен Дархан',
    age: '27 жаста',
    sessionLabel: 'Романтикалық кеш',
    rating: 5,
    duration: '0:22',
    poster: '/media/reviews/video-2-poster.jpeg',
    video: '/media/hero/romantic-room.mp4',
    quote: 'Майшам жарығы мен саз илеу — ең ерекше кездесу кешіміз болды!',
    instagram: '@asel_darkhan',
    phone: '+7 (701) 934-55-10',
  },
  {
    id: 'audio-3',
    kind: 'audio',
    author: 'Тимур',
    age: '29 жаста',
    sessionLabel: 'Сыйлық сертификаты',
    rating: 5,
    duration: '0:14',
    avatar: '/media/reviews/avatar-nurlan.jpeg',
    audio: '/media/hero/asmr-wheel.mp3',
    quote: 'Жарыма сыйлық сертификатын алдым, қорабы мен безендірілуі өте сапалы екен.',
    instagram: '@timur_kz',
    phone: '+7 (775) 320-19-44',
    waveform: [36, 48, 62, 44, 82, 94, 58, 72, 40, 86, 66, 52, 74, 90, 48, 38, 60, 50, 70, 44, 32, 46, 36, 26],
  },
  {
    id: 'whatsapp-3',
    kind: 'whatsapp',
    author: 'Жансая',
    avatar: '/media/reviews/avatar-aruzhan.jpeg',
    quote: 'Дайын глазурьмен күйдірілген құмырамды бүгін алдым, дәл өзім қалағандай түс шығыпты! Алғысым шексіз!',
    time: '06:48 PM',
    instagram: '@zhansaya_art',
    phone: '+7 (707) 844-10-29',
  },
]

const SOCIAL_TRUST_CARDS: readonly SocialTrustCard[] = [
  {
    id: '2gis',
    title: '2GIS: DALACRAFTS',
    subtitle: '4.9 ★ • 640+ пікір',
    ctaLabel: 'Пікір қалдыру',
    href: 'https://2gis.kz/almaty',
  },
  {
    id: 'instagram',
    title: 'Instagram',
    subtitle: '@dalacrafts • 18.4K жазылушы',
    ctaLabel: 'Жазылу',
    href: 'https://instagram.com/dalacrafts',
    highlight: true,
  },
  {
    id: 'tiktok',
    title: 'TikTok',
    subtitle: '@dalacrafts.studio • 24.5K жазылушы',
    ctaLabel: 'Көру',
    href: 'https://tiktok.com/@dalacrafts.studio',
  },
]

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
  galleryClusters: GALLERY_CLUSTERS,
  reviews: {
    background: '/media/reviews/bg-workshop.jpeg',
    items: REVIEW_ITEMS,
    socialCards: SOCIAL_TRUST_CARDS,
  },
  timeSlots: ['15:00', '17:30', '20:00'] as const satisfies readonly TimeSlot[],
  media: {
    hero: {
      poster: '/media/hero/pottery-wheel-poster.jpeg',
      asmrAudio: '/media/hero/asmr-wheel.mp3',
    },
  },
} as const
