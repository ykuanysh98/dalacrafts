export type AudienceId = 'couple' | 'solo' | 'friends' | 'family' | 'gift'
export type PackageId = AudienceId
export type BookingMode = 'self' | 'gift'
export type TimeSlot = string
export type BookingAddonId = 'coloredGlaze' | 'photoVideo' | 'romanticTable'

export const AUDIENCE_IDS = ['couple', 'solo', 'friends', 'family', 'gift'] as const satisfies readonly AudienceId[]
export const ADDON_IDS = ['coloredGlaze', 'photoVideo', 'romanticTable'] as const satisfies readonly BookingAddonId[]
export const TARGET_SECTIONS = ['#packages', '#booking'] as const
export const WHY_PILLAR_ICONS = ['clay', 'master', 'mug', 'apron', 'emotion', 'gift'] as const
export const GALLERY_CLUSTER_LAYOUTS = [
  'portrait-left',
  'wide-top',
  'portrait-right',
  'portrait-wide-right',
] as const
export const GALLERY_TILE_SPANS = ['row-2', 'col-2'] as const
export const REVIEW_KINDS = ['video', 'audio', 'whatsapp', '2gis'] as const
export const SOCIAL_PLATFORM_IDS = ['instagram', 'tiktok', '2gis', 'google', 'guests'] as const

export interface BookingAddon {
  id: BookingAddonId
  label: string
  price: number
}

export interface TariffFeature {
  id: string
  label: string
  required: boolean
  priceDelta: number
  defaultChecked: boolean
}

export type HeroRoomId = string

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
  features: readonly TariffFeature[]
}

export interface PackageGroup {
  id: PackageId
  label: string
  tariffs: readonly [PackageTariff, ...PackageTariff[]]
}

export type WhyPillarIcon = 'clay' | 'master' | 'mug' | 'apron' | 'emotion' | 'gift'

export interface WhyPillarItem {
  id: string
  number: string
  icon: WhyPillarIcon
  title: string
  description: string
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

export type SocialPlatformId = 'instagram' | 'tiktok' | '2gis' | 'google' | 'guests'

export interface SocialTrustCard {
  id: SocialPlatformId
  eyebrow?: string
  title: string
  subtitle: string
  verified?: boolean
  starRating?: boolean
  href?: string
}

const WHY_PILLARS: readonly WhyPillarItem[] = [
  {
    id: 'antistress',
    number: '01',
    icon: 'clay',
    title: 'Антистресс және детокс',
    description: 'Қолыңыз дымқыл сазға тиген сәтте телефон да, шаршау да ұмытылады.',
  },
  {
    id: 'master-support',
    number: '02',
    icon: 'master',
    title: 'Өз идеяңыз — шебер қолдауы',
    description: 'Кружка, ваза не Pinterest-тегі үлгі: не жасасаңыз да шебер қасыңызда демейді.',
  },
  {
    id: 'durable-ware',
    number: '03',
    icon: 'mug',
    title: 'Күнде қолданатын берік ыдыс',
    description: 'Пеште 2 рет күйдіріліп, тамаққа қауіпсіз мөлдір глазурьмен қапталады.',
  },
  {
    id: 'clean-carefree',
    number: '04',
    icon: 'apron',
    title: 'Киімге қауіпсіз, әбігерсіз',
    description: 'Табиғи саз оңай жуылады. Алжапқыш, құралдар мен ыстық шай — бәрі бізден.',
  },
  {
    id: 'beyond-routine',
    number: '05',
    icon: 'emotion',
    title: 'Қалыпты демалыстан бөлек',
    description: 'Жұбыңызбен не достарыңызбен кафе-киноның орнына тірі эмоция мен ортақ іс.',
  },
  {
    id: 'aesthetics-gift',
    number: '06',
    icon: 'gift',
    title: 'Эстетика және сыйлық қорабы',
    description: 'Жылы жарық, тыныш музыка. Дайын бұйымды әдемі қорапта береміз не жеткіземіз.',
  },
]

const GALLERY_CLUSTERS: readonly GalleryCluster[] = [
  {
    id: 'cluster-a',
    layout: 'portrait-left',
    tiles: [
      {
        id: 'date-evening',
        image: '/media/gallery-date-evening.webp',
        video: '/media/hero-private-room.mp4',
        alt: 'DALACRAFTS шеберханасындағы жұптық кеш',
        span: 'row-2',
      },
      {
        id: 'friends',
        image: '/media/gallery-friends.webp',
        alt: 'Достармен қыш шеберлік сыныбы',
      },
      {
        id: 'birthday',
        image: '/media/gallery-birthday.webp',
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
        image: '/media/gallery-shelf-overview.webp',
        video: '/media/hero-romantic-room.mp4',
        alt: 'Ағаш сөредегі дайын керамика бұйымдары',
        span: 'col-2',
      },
      {
        id: 'workshop',
        image: '/media/gallery-workshop.webp',
        alt: 'Шебердің қонаққа көмектесу сәті',
      },
      {
        id: 'bowl',
        image: '/media/gallery-bowl.webp',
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
        image: '/media/gallery-family.webp',
        alt: 'Отбасылық шығармашылық кеш',
      },
      {
        id: 'clay-hands',
        image: '/media/gallery-clay-hands.webp',
        video: '/media/hero-pottery-wheel.mp4',
        alt: 'Қыш дөңгелегінде саз илеу процесі',
        span: 'row-2',
      },
      {
        id: 'glazing',
        image: '/media/gallery-glazing.webp',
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
        image: '/media/gallery-solo-focus.webp',
        alt: 'Жеке қыш сеансындағы шығармашылық сәт',
        span: 'row-2',
      },
      {
        id: 'vase',
        image: '/media/gallery-vase.webp',
        alt: 'Қолдан жасалған керамикалық құмыралар',
      },
      {
        id: 'glazed-set',
        image: '/media/gallery-glazed-set.webp',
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
    avatar: '/media/reviews-avatar-aruzhan.webp',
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
    avatar: '/media/reviews-avatar-nurlan.webp',
    audio: '/media/hero-asmr-wheel.mp3',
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
    poster: '/media/reviews-video-1-poster.webp',
    video: '/media/reviews-video-1.mp4',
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
    poster: '/media/reviews-video-2-poster.webp',
    video: '/media/hero-romantic-room.mp4',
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
    poster: '/media/reviews-video-1-poster.webp',
    video: '/media/reviews-video-1.mp4',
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
    avatar: '/media/reviews-avatar-nurlan.webp',
    audio: '/media/hero-asmr-wheel.mp3',
    quote: 'Ұстаз бәрін бабымен түсіндірді, өзім жасаған тостағанды әкеттім.',
    instagram: '@nurlan_clay',
    phone: '+7 (777) 888-22-33',
    waveform: [24, 42, 30, 68, 52, 92, 64, 48, 86, 98, 72, 40, 56, 36, 78, 54, 44, 66, 32, 50, 38, 28, 42, 22],
  },
  {
    id: 'whatsapp-1',
    kind: 'whatsapp',
    author: 'Аружан',
    avatar: '/media/reviews-avatar-aruzhan.webp',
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
    poster: '/media/reviews-video-2-poster.webp',
    video: '/media/hero-romantic-room.mp4',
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
    avatar: '/media/reviews-avatar-nurlan.webp',
    audio: '/media/hero-asmr-wheel.mp3',
    quote: 'Жарыма сыйлық сертификатын алдым, қорабы мен безендірілуі өте сапалы екен.',
    instagram: '@timur_kz',
    phone: '+7 (775) 320-19-44',
    waveform: [36, 48, 62, 44, 82, 94, 58, 72, 40, 86, 66, 52, 74, 90, 48, 38, 60, 50, 70, 44, 32, 46, 36, 26],
  },
  {
    id: 'whatsapp-3',
    kind: 'whatsapp',
    author: 'Жансая',
    avatar: '/media/reviews-avatar-aruzhan.webp',
    quote: 'Дайын глазурьмен күйдірілген құмырамды бүгін алдым, дәл өзім қалағандай түс шығыпты! Алғысым шексіз!',
    time: '06:48 PM',
    instagram: '@zhansaya_art',
    phone: '+7 (707) 844-10-29',
  },
]

const SOCIAL_TRUST_CARDS: readonly SocialTrustCard[] = [
  {
    id: 'instagram',
    eyebrow: '@dalacrafts',
    title: '120 000+ оқырман',
    subtitle: '10K+ белгілер • Тірі Reels',
    verified: true,
    href: 'https://instagram.com/dalacrafts',
  },
  {
    id: 'tiktok',
    eyebrow: '@dalacrafts',
    title: '85 000+ оқырман',
    subtitle: '1.4M+ лайк • Трендтік видеолар',
    verified: true,
    href: 'https://tiktok.com/@dalacrafts',
  },
  {
    id: '2gis',
    title: '2GIS • 4.9',
    subtitle: '640+ шынайы пікір',
    starRating: true,
    href: 'https://2gis.kz/almaty',
  },
  {
    id: 'google',
    title: 'Google • 4.9',
    subtitle: '320+ пікір',
    starRating: true,
    href: 'https://maps.google.com/?q=DALACRAFTS+Almaty',
  },
  {
    id: 'guests',
    title: '10 000+',
    subtitle: 'бақытты қонақ',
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
    instagramUrl: 'https://instagram.com/dalacrafts',
    tiktokUrl: 'https://tiktok.com/@dalacrafts',
    kaspiQrUrl: '',
    kaspiQrImage: '',
    workingHours: 'Күн сайын 10:00–22:00',
  },
  heroRooms: [
    {
      id: 'main-hall',
      label: 'Негізгі Зал',
      video: '/media/img_2932.mp4',
      panorama360: '/media/img_2924.webp',
    },
    {
      id: 'private-room',
      label: 'Жеке бөлме',
      video: '/media/img_2933.mp4',
      panorama360: '/media/hero-studio-360.webp',
    },
    {
      id: 'romantic-room',
      label: 'Романтикалық бөлме',
      video: '/media/hero-romantic-room.mp4',
      panorama360: '/media/hero-studio-360.webp',
    },
  ] as const satisfies readonly HeroRoom[],
  audienceOptions: [
    { id: 'couple', label: 'Жұбыммен', image: '/media/audience-couple.webp', targetSection: '#packages' },
    { id: 'solo', label: 'Жалғыз', image: '/media/audience-solo.webp', targetSection: '#packages' },
    { id: 'friends', label: 'Достармен', image: '/media/audience-friends.webp', targetSection: '#packages' },
    { id: 'family', label: 'Отбасымен', image: '/media/audience-family.webp', targetSection: '#packages' },
    { id: 'gift', label: 'Сыйлыққа', image: '/media/audience-gift.webp', targetSection: '#booking' },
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
          video: '/media/img_0288.mp4',
          duration: '90 мин',
          guests: '2 адам',
          features: [
            { id: 'cs-wheel', label: 'Қыш дөңгелегінде 2 бұйым жасау', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cs-master', label: 'Шебердің сүйемелдеуі, материал және күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cs-tea', label: 'Жылы шай мен тәттілер үстелі', required: false, priceDelta: 2_000, defaultChecked: true },
            { id: 'cs-extra-item', label: 'Қосымша 1 бұйым жасау және күйдіру', required: false, priceDelta: 4_000, defaultChecked: false },
          ],
        },
        {
          id: 'couple-vip',
          label: 'VIP',
          price: 35_000,
          video: '/media/hero-private-room.mp4',
          duration: '120 мин',
          guests: '2 адам',
          features: [
            { id: 'cv-wheel', label: 'Қыш дөңгелегі + қолмен илеу (4 бұйымға дейін)', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cv-kiln', label: 'Екі реттік пеште күйдіру және барлық материал', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cv-angob', label: 'Ангобпен авторлық өрнектеу сеансы', required: false, priceDelta: 3_000, defaultChecked: true },
            { id: 'cv-treats', label: 'Авторлық шай мен десерттер дастарқаны', required: false, priceDelta: 4_000, defaultChecked: true },
          ],
        },
        {
          id: 'couple-private',
          label: 'Жеке бөлме',
          price: 40_000,
          video: '/media/hero-private-room.mp4',
          duration: '120 мин',
          guests: '2 адам',
          features: [
            { id: 'cp-room', label: 'Бөгде қонақсыз толық жеке шеберхана бөлмесі', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cp-master', label: 'Жеке шебер, барлық материал және екі күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cp-tea', label: 'Өз музыкаңыз және шай дастарқаны', required: false, priceDelta: 3_000, defaultChecked: true },
            { id: 'cp-extra', label: 'Қосымша 2 бұйым жасау және күйдіру', required: false, priceDelta: 4_000, defaultChecked: false },
          ],
        },
        {
          id: 'couple-romantic',
          label: 'Романтикалық кеш',
          price: 45_000,
          video: '/media/hero-romantic-room.mp4',
          duration: '150 мин',
          guests: '2 адам',
          features: [
            { id: 'cr-room', label: 'Майшамдармен безендірілген романтикалық жеке бөлме', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cr-kiln', label: 'Қыш дөңгелегі, базалық глазурь және екі күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'cr-dessert', label: 'Жемістер, десерт және сусындар жиынтығы', required: false, priceDelta: 4_000, defaultChecked: true },
            { id: 'cr-pack', label: 'Дайын бұйымдарды сыйлық қорабына орау', required: false, priceDelta: 3_000, defaultChecked: true },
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
          video: '/media/media-mxyoeui9.mp4',
          duration: '90 мин',
          guests: '1 адам',
          features: [
            { id: 'ss-wheel', label: 'Қыш дөңгелегінде 1–2 бұйым жасау', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'ss-kiln', label: 'Саз, құрал-жабдық және пеште күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'ss-tea', label: 'Шөп шайы мен тыныш демалыс аймағы', required: false, priceDelta: 1_500, defaultChecked: true },
            { id: 'ss-extra', label: 'Қосымша бұйым жасау (+1 дана)', required: false, priceDelta: 3_000, defaultChecked: false },
          ],
        },
        {
          id: 'solo-master',
          label: 'Шебермен жеке',
          price: 22_000,
          video: '/media/hero-private-room.mp4',
          duration: '120 мин',
          guests: '1 адам',
          features: [
            { id: 'sm-mentor', label: 'Шебермен 1-ге-1 тереңдетілген практика', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'sm-kiln', label: 'Күрделі пішіндерді игеру және базалық глазурь', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'sm-space', label: 'Жеке кеңістік пен кофе-брейк', required: false, priceDelta: 3_000, defaultChecked: true },
          ],
        },
        {
          id: 'solo-vip',
          label: 'VIP сеанс',
          price: 28_000,
          video: '/media/hero-romantic-room.mp4',
          duration: '150 мин',
          guests: '1 адам',
          features: [
            { id: 'sv-room', label: 'Жеке бөлмеде еркін шығармашылық (3 бұйымға дейін)', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'sv-kiln', label: 'Екі реттік пеште күйдіру және материалдар', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'sv-angob', label: 'Авторлық текстура және ангобпен безендіру', required: false, priceDelta: 3_000, defaultChecked: true },
            { id: 'sv-coffee', label: 'Кофе-брейк және сыйлық қаптамасы', required: false, priceDelta: 3_000, defaultChecked: true },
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
          video: '/media/img-8582_3td6hgp5.mp4',
          duration: '90 мин',
          guests: '1 адамнан (3+)',
          features: [
            { id: 'fs-wheel', label: 'Әр қатысушыға 1–2 бұйым (қыш дөңгелегі немесе қолмен)', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fs-kiln', label: 'Барлық саз, алжапқыш және пеште күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fs-drinks', label: 'Шай мен жеңіл тәттілер үстелі', required: false, priceDelta: 2_000, defaultChecked: false },
          ],
        },
        {
          id: 'friends-party',
          label: 'Кешкі жиын',
          price: 18_000,
          video: '/media/hero-private-room.mp4',
          duration: '120 мин',
          guests: '1 адамнан (3+)',
          features: [
            { id: 'fp-craft', label: 'Жасау + сол күні түсті ангобпен безендіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fp-kiln', label: 'Барлық материалдар және күйдіру толық кіреді', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fp-furshet', label: 'Шай мен жеңіл фуршет дастарқаны', required: false, priceDelta: 3_000, defaultChecked: true },
          ],
        },
        {
          id: 'friends-private',
          label: 'Жеке бөлме',
          price: 25_000,
          video: '/media/hero-romantic-room.mp4',
          duration: '150 мин',
          guests: '1 адамнан (4+)',
          features: [
            { id: 'fpr-room', label: 'Тек сіздің компанияға арналған жабық бөлме', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fpr-kiln', label: 'Глазурь, екі күйдіру және өз плейлистіңіз', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fpr-furshet', label: 'Фуршет аймағы мен шексіз шай-кофе', required: false, priceDelta: 4_000, defaultChecked: true },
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
          video: '/media/aqn-fzgx_c_l-lgtby_seyrqd9axtmverysrp78yymnoo-pbp86pkewdyaoelgteopxp1dntc6gtfycu.mp4',
          duration: '90 мин',
          guests: '3–4 адам',
          features: [
            { id: 'fms-session', label: 'Ересектер мен балаларға арналған ортақ сеанс', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fms-kiln', label: 'Әр мүшеге бұйым жасау және пеште күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fms-tea', label: 'Отбасылық шай дастарқаны', required: false, priceDelta: 3_000, defaultChecked: false },
          ],
        },
        {
          id: 'family-private',
          label: 'Жеке бөлме',
          price: 38_000,
          video: '/media/hero-private-room.mp4',
          duration: '120 мин',
          guests: '3–5 адам',
          features: [
            { id: 'fmp-room', label: 'Отбасыға арналған тыныш жеке бөлме', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fmp-craft', label: 'Қыш дөңгелегі + балаларға еркін мүсіндеу және күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fmp-treats', label: 'Шай мен үй десерттері дастарқаны', required: false, priceDelta: 4_000, defaultChecked: true },
          ],
        },
        {
          id: 'family-vip',
          label: 'VIP отбасылық',
          price: 48_000,
          video: '/media/hero-romantic-room.mp4',
          duration: '150 мин',
          guests: '4–6 адам',
          features: [
            { id: 'fmv-room', label: 'Жеке кең бөлме және 2 шебердің қатар көмегі', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fmv-kiln', label: 'Екі реттік пеште күйдіру және барлық материал', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'fmv-extra', label: 'Әр қатысушыға қосымша бұйым күйдіру', required: false, priceDelta: 4_000, defaultChecked: true },
            { id: 'fmv-table', label: 'Отбасылық дастарқан және десерттер жиынтығы', required: false, priceDelta: 5_000, defaultChecked: true },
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
          video: '/media/hero-pottery-wheel.mp4',
          duration: '6 ай жарамды',
          guests: '1 адам',
          features: [
            { id: 'gs-session', label: '1 адамға арналған толық қыш сеансы', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gs-pdf', label: 'Электронды дизайндық сертификат (жедел PDF)', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gs-box', label: 'Дизайндық сыйлық қорабы мен ашықхат', required: false, priceDelta: 2_500, defaultChecked: false },
          ],
        },
        {
          id: 'gift-couple',
          label: 'Жұптық сертификат',
          price: 25_000,
          video: '/media/hero-romantic-room.mp4',
          duration: '6 ай жарамды',
          guests: '2 адам',
          features: [
            { id: 'gc-session', label: '2 адамға арналған «Жұптық кеш» форматы', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gc-kiln', label: 'Барлық материалдар мен күйдіру толық кіреді', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gc-delivery', label: 'Алматы бойынша қораппен курьерлік жеткізу', required: false, priceDelta: 3_000, defaultChecked: false },
          ],
        },
        {
          id: 'gift-family',
          label: 'Отбасылық сертификат',
          price: 30_000,
          video: '/media/hero-private-room.mp4',
          duration: '6 ай жарамды',
          guests: '3–4 адам',
          features: [
            { id: 'gf-session', label: 'Отбасылық шығармашылық кеш сертификаты', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gf-format', label: 'Балалар мен ата-аналарға ортақ формат және күйдіру', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gf-box', label: 'Сыйлық қорабы мен дербес құттықтау ашықхаты', required: false, priceDelta: 2_500, defaultChecked: true },
          ],
        },
        {
          id: 'gift-vip',
          label: 'VIP сертификат',
          price: 45_000,
          video: '/media/hero-romantic-room.mp4',
          duration: '6 ай жарамды',
          guests: '2 адам',
          features: [
            { id: 'gv-room', label: 'Романтикалық жеке бөлме, майшам және фуршет', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gv-box', label: 'Премиум сыйлық қаптамасы және барлық материал', required: true, priceDelta: 0, defaultChecked: true },
            { id: 'gv-treats', label: 'Жеміс-десерт дастарқаны және дербес ашықхат', required: false, priceDelta: 5_000, defaultChecked: true },
          ],
        },
      ],
    },
  } satisfies Record<PackageId, PackageGroup>,
  addons: {
    coloredGlaze: { id: 'coloredGlaze', label: 'Түрлі-түсті глазурлеу', price: 3_000 },
    photoVideo: { id: 'photoVideo', label: 'Фото/видео түсірілім', price: 5_000 },
    romanticTable: { id: 'romanticTable', label: 'Романтикалық үстел безендіру', price: 4_000 },
  } as const satisfies Record<BookingAddonId, BookingAddon>,
  whyUs: {
    eyebrow: 'НЕГЕ DALACRAFTS?',
    heading: 'Қаланың қарбаласынан 2 сағатқа үзіліс алыңыз.',
    background: '/media/gallery-shelf-overview.webp',
    audio: '/media/hero-asmr-wheel.mp3',
    audioDuration: '0:25',
    pillars: WHY_PILLARS,
  },
  booking: {
    background: '/media/reviews-bg-workshop.webp',
  },
  galleryClusters: GALLERY_CLUSTERS,
  reviews: {
    background: '/media/reviews-bg-workshop.webp',
    items: REVIEW_ITEMS,
    socialCards: SOCIAL_TRUST_CARDS,
  },
  timeSlots: ['12:00', '14:00', '16:30', '19:30'] as const satisfies readonly TimeSlot[],
  media: {
    hero: {
      poster: '/media/hero-pottery-wheel-poster.webp',
      asmrAudio: '/media/hero-asmr-wheel.mp3',
    },
  },
} as const

export interface MutablePackageTariff {
  id: string
  label: string
  price: number
  video: string
  duration: string
  guests: string
  features: TariffFeature[]
}

export interface MutablePackageGroup {
  id: PackageId
  label: string
  tariffs: [MutablePackageTariff, ...MutablePackageTariff[]]
}

export interface MutableGalleryCluster {
  id: string
  layout: GalleryClusterLayout
  tiles: [GalleryTile, GalleryTile, GalleryTile]
}

export interface MutableAudioReviewItem extends Omit<AudioReviewItem, 'waveform'> {
  waveform: number[]
}

export type MutableReviewItem =
  | VideoReviewItem
  | MutableAudioReviewItem
  | WhatsAppReviewItem
  | TwoGisReviewItem

export interface SiteConfig {
  brand: {
    name: string
    address: string
    parkingNote: string
    copyrightYear: number
  }
  contacts: {
    whatsappPhone: string
    instagramUrl: string
    tiktokUrl: string
    kaspiQrUrl: string
    kaspiQrImage: string
    workingHours: string
  }
  heroRooms: [HeroRoom, ...HeroRoom[]]
  audienceOptions: AudienceOption[]
  packages: Record<PackageId, MutablePackageGroup>
  addons: Record<BookingAddonId, BookingAddon>
  whyUs: {
    eyebrow: string
    heading: string
    background: string
    audio: string
    audioDuration: string
    pillars: [WhyPillarItem, ...WhyPillarItem[]]
  }
  booking: {
    background: string
  }
  galleryClusters: MutableGalleryCluster[]
  reviews: {
    background: string
    items: MutableReviewItem[]
    socialCards: SocialTrustCard[]
  }
  timeSlots: [TimeSlot, ...TimeSlot[]]
  media: {
    hero: {
      poster: string
      asmrAudio: string
    }
  }
}

export function cloneSiteConfig(source: typeof SITE_CONFIG | SiteConfig): SiteConfig {
  return JSON.parse(JSON.stringify(source)) as SiteConfig
}
