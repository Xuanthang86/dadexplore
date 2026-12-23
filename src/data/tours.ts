import type { ServicePrice } from '../lib/pricing'

export type Category =
  | 'City Tours'
  | 'Ba Na Hills'
  | 'Da Nang - Hue'
  | 'Hoi An'
  | 'My Son Sanctuary'
  | 'Central Regions'
  | 'Customized'

export const categories: Category[] = [
  'City Tours',
  'Ba Na Hills',
  'Da Nang - Hue',
  'Hoi An',
  'My Son Sanctuary',
  'Central Regions',
  'Customized',
]

export const categoryLabelsVi: Record<Category, string> = {
  'City Tours': 'Tour nội thành',
  'Ba Na Hills': 'Bà Nà Hills',
  'Da Nang - Hue': 'Đà Nẵng - Huế',
  'Hoi An': 'Hội An',
  'My Son Sanctuary': 'Thánh địa Mỹ Sơn',
  'Central Regions': 'Miền Trung',
  Customized: 'Tùy chỉnh',
}

export const STOP_LABELS_VI: Record<string, string> = {
  'Marble Mountains': 'Ngũ Hành Sơn',
  'Linh Ung Pagoda': 'Chùa Linh Ứng',
  'My Khe Beach': 'Biển Mỹ Khê',
  'Da Nang Cathedral': 'Nhà thờ Con Gà',
  'Han Market': 'Chợ Hàn',
  'Dragon Bridge': 'Cầu Rồng',
  'Vincom Plaza Da Nang': 'Vincom Plaza Đà Nẵng',
  'Sun World Ba Na Hills': 'Sun World Bà Nà Hills',
  'Golden Bridge': 'Cầu Vàng',
  'Le Jardin Flower Garden': 'Vườn hoa Le Jardin',
  'Debay Wine Cellar': 'Hầm rượu Debay',
  'Linh Ung Pagoda Ba Na': 'Chùa Linh Ứng Bà Nà',
  'French Village': 'Làng Pháp',
  'Fantasy Park': 'Khu vui chơi Fantasy Park',
  'Luna Castle': 'Lâu đài Mặt Trăng',
  'Lap An Lagoon': 'Đầm Lập An',
  'Pearl Shop': 'Cửa hàng ngọc trai',
  'Hue Imperial City': 'Đại Nội Huế',
  'Thien Mu Pagoda': 'Chùa Thiên Mụ',
  'Thuy Xuan Incense Village': 'Làng hương Thủy Xuân',
  'Khai Dinh Tomb': 'Lăng Khải Định',
  'Cam Thanh Coconut Village': 'Rừng dừa Cẩm Thanh',
  'An Bang Beach': 'Biển An Bàng',
  'Hoi An Ancient Town': 'Phố cổ Hội An',
  'Fujian Assembly Hall': 'Hội quán Phúc Kiến',
  'Tan Ky Old House': 'Nhà cổ Tấn Ký',
  'Japanese Covered Bridge': 'Chùa Cầu Nhật Bản',
  'Ba Mu Temple Gate': 'Cổng chùa Bà Mụ',
  'Hoi An Night Market': 'Chợ đêm Hội An',
  'Hoi An Lantern River': 'Sông Hoài đèn lồng Hội An',
  'Da Nang': 'Đà Nẵng',
  'Ba Na Hills': 'Bà Nà Hills',
  'Hai Van Pass': 'Đèo Hải Vân',
  'My Son Sanctuary (optional)': 'Thánh địa Mỹ Sơn (tùy chọn)',
  'Hoi An': 'Hội An',
  Hue: 'Huế',
  'My Son Sanctuary': 'Thánh địa Mỹ Sơn',
  'Sunrise hikes & local food stops': 'Ngắm bình minh & thưởng thức ẩm thực bản địa',
}

export function getLocalizedStops(tour: Pick<Tour, 'stops' | 'stopsVi'>, lang: 'vi' | 'en'): string[] {
  if (lang === 'vi') {
    if (Array.isArray(tour.stopsVi) && tour.stopsVi.length > 0) return tour.stopsVi
    return tour.stops.map(s => STOP_LABELS_VI[s] ?? s)
  }
  return tour.stops
}

export interface ItineraryItem {
  time: string
  titleEn: string
  titleVi: string
  detailEn: string
  detailVi: string
}

export interface OptionalService {
  id: string
  nameEn: string
  nameVi: string
  price: ServicePrice
}

export interface TourFaq {
  qEn: string
  qVi: string
  aEn: string
  aVi: string
}

export interface Tour {
  id: string
  slug: string
  name: string
  nameVi: string
  category: Category
  /** Flexible pricing: fixed (with optional original/sale discount) OR contact (no numeric price displayed). */
  pricing: ServicePrice
  /** Legacy helper text kept for quick readability. */
  duration: string
  durationVi: string
  departureTime: string
  departureTimeVi: string
  groupSize: string
  groupSizeVi: string
  vehicle: string
  vehicleVi: string
  pickup: string
  pickupVi: string
  summary: string
  summaryVi: string
  description: string
  descriptionVi: string
  image: string
  imageAlt: string
  imageAltVi: string
  gallery: { src: string; alt: string; altVi: string }[]
  destinations: string[]
  stops: string[]
  stopsVi?: string[]
  itinerary: ItineraryItem[]
  included: string[]
  includedVi: string[]
  excluded: string[]
  excludedVi: string[]
  optionalServices: OptionalService[]
  faqs: TourFaq[]
  cancellationPolicyEn: string
  cancellationPolicyVi: string
  seo: {
    title: string
    description: string
  }
  featured?: boolean
  active?: boolean
}

export const tours: Tour[] = [
  {
    id: 'danang-city',
    slug: 'da-nang-city-tour',
    name: 'Da Nang City Tour',
    nameVi: 'Tour nội thành Đà Nẵng',
    category: 'City Tours',
    pricing: {
      mode: 'fixed',
      unit: 'per_person',
      amountUsd: 20,
      needsConfirmation: true,
      noteEn: 'Starting price per guest based on private car (4-7-9-16 seats). Final quote confirmed for your exact group size.',
      noteVi: 'Giá khởi điểm mỗi khách cho xe riêng (4-7-9-16 chỗ). Giá chốt được xác nhận theo đúng số khách của bạn.',
    },
    duration: '4-5 hours',
    durationVi: '4-5 giờ',
    departureTime: '08:00 or 14:00 (flexible)',
    departureTimeVi: '08:00 hoặc 14:00 (linh hoạt)',
    groupSize: '1-16 guests (private)',
    groupSizeVi: '1-16 khách (xe riêng)',
    vehicle: 'Private 4, 7, 9, or 16-seat car',
    vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
    pickup: 'Any hotel in Da Nang city center, My Khe Beach, or Da Nang Airport (Hoi An pickup available on request).',
    pickupVi: 'Đón tận nơi tại khách sạn trung tâm Đà Nẵng, biển Mỹ Khê hoặc sân bay Đà Nẵng (hỗ trợ đón từ Hội An theo yêu cầu).',
    summary: 'Pagodas, marble cliffs and the best of the riverfront, at a relaxed local pace.',
    summaryVi: 'Khám phá Ngũ Hành Sơn, chùa Linh Ứng và nhịp sống ven sông Hàn theo tốc độ thư thái.',
    description:
      'Explore the landmarks our family loves most in Da Nang without rushing. We pair limestone caves at Marble Mountains and sweeping coastal views from Linh Ung Pagoda with the everyday energy of Han Market, Da Nang Cathedral, My Khe Beach, Dragon Bridge, and Vincom Plaza.',
    descriptionVi:
      'Khám phá trọn vẹn những điểm đến thân thuộc nhất của Đà Nẵng theo nhịp đi thong thả: hang động linh thiêng ở Ngũ Hành Sơn, toàn cảnh biển từ chùa Linh Ứng, nét nhộn nhịp của Chợ Hàn, Nhà thờ Con Gà, bãi biển Mỹ Khê, Cầu Rồng và Vincom Plaza.',
    image: '/images/danang-city.webp',
    imageAlt: 'Dragon Bridge spanning the Han River in Da Nang at golden hour with Marble Mountains behind',
    imageAltVi: 'Cầu Rồng bắc qua sông Hàn Đà Nẵng lúc hoàng hôn cùng Ngũ Hành Sơn phía xa',
    gallery: [
      {
        src: '/images/danang-city.webp',
        alt: 'Dragon Bridge and Han River skyline in Da Nang',
        altVi: 'Cầu Rồng và sông Hàn Đà Nẵng',
      },
      {
        src: '/images/marble-mountains.webp',
        alt: 'Sunlight inside a cave pagoda at Marble Mountains Da Nang',
        altVi: 'Ánh nắng xuyên qua hang động chùa tại Ngũ Hành Sơn Đà Nẵng',
      },
      {
        src: '/images/hero-danang.webp',
        alt: 'My Khe Beach and Linh Ung Pagoda Lady Buddha statue on Son Tra Peninsula',
        altVi: 'Biển Mỹ Khê và tượng Phật Bà chùa Linh Ứng trên bán đảo Sơn Trà',
      },
    ],
    destinations: ['Da Nang'],
    stops: [
      'Marble Mountains',
      'Linh Ung Pagoda',
      'My Khe Beach',
      'Da Nang Cathedral',
      'Han Market',
      'Dragon Bridge',
      'Vincom Plaza Da Nang',
    ],
    itinerary: [
      {
        time: '08:00',
        titleEn: 'Hotel Pickup & Marble Mountains',
        titleVi: 'Đón khách & tham quan Ngũ Hành Sơn',
        detailEn: 'Meet your local driver/guide and explore limestone caves, stone carvings, and panoramic viewpoints at Ngu Hanh Son.',
        detailVi: 'Tài xế/HDV đón tại khách sạn, khám phá hang động đá vôi, làng đá mỹ nghệ và góc nhìn toàn cảnh từ Ngũ Hành Sơn.',
      },
      {
        time: '09:45',
        titleEn: 'My Khe Beach & Linh Ung Pagoda',
        titleVi: 'Biển Mỹ Khê & Chùa Linh Ứng',
        detailEn: 'Drive along the oceanfront past My Khe Beach to Son Tra Peninsula to visit the towering Lady Buddha statue overlooking the bay.',
        detailVi: 'Di chuyển dọc biển Mỹ Khê lên bán đảo Sơn Trà chiêm bái tượng Phật Bà tại chùa Linh Ứng với tầm nhìn ra toàn vịnh Đà Nẵng.',
      },
      {
        time: '11:15',
        titleEn: 'Da Nang Cathedral & Han Market',
        titleVi: 'Nhà thờ Chính tòa & Chợ Hàn',
        detailEn: 'Stop by the iconic pink Da Nang Cathedral and experience local daily life, coffee, and souvenirs inside Han Market.',
        detailVi: 'Ghé thăm Nhà thờ Con Gà màu hồng biểu tượng và trải nghiệm nhịp sống địa phương, cà phê và đặc sản tại Chợ Hàn.',
      },
      {
        time: '12:15',
        titleEn: 'Dragon Bridge & Vincom Plaza Da Nang',
        titleVi: 'Cầu Rồng & Vincom Plaza Đà Nẵng',
        detailEn: 'Wrap up with riverfront photos at Dragon Bridge and optional drop-off at Vincom Plaza Da Nang or your hotel.',
        detailVi: 'Chụp ảnh ven sông tại Cầu Rồng và trả khách tại Vincom Plaza Đà Nẵng hoặc khách sạn.',
      },
    ],
    included: [
      'Private air-conditioned car (4, 7, 9, or 16 seats)',
      'Experienced local driver',
      'Fuel, parking fees, and road tolls',
      'Bottled drinking water',
    ],
    includedVi: [
      'Xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ)',
      'Tài xế địa phương giàu kinh nghiệm',
      'Xăng xe, phí gửi xe và cầu đường',
      'Nước suối đóng chai',
    ],
    excluded: [
      'Entrance tickets (e.g., Marble Mountains elevator/cave fee)',
      'English-speaking tour guide (optional add-on)',
      'Meals, coffee, and personal shopping',
      'Travel insurance and optional gratuities',
    ],
    excludedVi: [
      'Vé tham quan (VD: vé hang động / thang máy Ngũ Hành Sơn)',
      'Hướng dẫn viên tiếng Anh (có thể chọn thêm)',
      'Ăn uống, cà phê và chi tiêu cá nhân',
      'Bảo hiểm du lịch và tiền tip tùy tâm',
    ],
    optionalServices: [
      {
        id: 'en-guide',
        nameEn: 'English-speaking local guide',
        nameVi: 'Hướng dẫn viên tiếng Anh bản địa',
        price: { mode: 'contact', unit: 'package' },
      },
      {
        id: 'halal-stop',
        nameEn: 'Halal / vegetarian local meal stop recommendation',
        nameVi: 'Gợi ý & dừng ăn món Halal / chay địa phương',
        price: { mode: 'contact', unit: 'package' },
      },
    ],
    faqs: [
      {
        qEn: 'Can we start in the afternoon to catch Dragon Bridge lights?',
        qVi: 'Có thể đi buổi chiều để ngắm Cầu Rồng lên đèn không?',
        aEn: 'Yes. Because this is a private tour, we can start around 14:00 or 15:00 and finish at Dragon Bridge in the evening.',
        aVi: 'Có. Vì là tour xe riêng, bạn có thể xuất phát lúc 14:00-15:00 và kết thúc tại Cầu Rồng vào buổi tối.',
      },
    ],
    cancellationPolicyEn: 'Flexible schedule adjustments; notify us at least 24 hours before departure for changes or cancellations.',
    cancellationPolicyVi: 'Linh hoạt điều chỉnh lịch trình; vui lòng thông báo trước ít nhất 24 giờ khi thay đổi hoặc hủy chuyến.',
    seo: {
      title: 'Da Nang City Tour (From $20/pax) | DAD Explore',
      description: 'Private Da Nang City Tour visiting Marble Mountains, Linh Ung Pagoda, My Khe Beach, Da Nang Cathedral, Han Market, Dragon Bridge, and Vincom Plaza.',
    },
    featured: true,
    active: true,
  },
  {
    id: 'bana-hills',
    slug: 'ba-na-hills-day-tour',
    name: 'Ba Na Hills Day Tour',
    nameVi: 'Tour Bà Nà Hills trọn ngày',
    category: 'Ba Na Hills',
    pricing: {
      mode: 'fixed',
      unit: 'per_person',
      amountUsd: 50,
      needsConfirmation: true,
      noteEn: 'Cable car ticket included. Exact total depends on group size, vehicle choice, and optional buffet lunch.',
      noteVi: 'Đã gồm vé cáp treo. Giá cuối cùng tùy số khách, loại xe và nhu cầu buffet trưa.',
    },
    duration: 'Full day (8-9 hours)',
    durationVi: 'Cả ngày (8-9 giờ)',
    departureTime: '07:30-08:00 (recommended)',
    departureTimeVi: '07:30-08:00 (khuyến nghị)',
    groupSize: '1-16 guests (private)',
    groupSizeVi: '1-16 khách (xe riêng)',
    vehicle: 'Private 4, 7, 9, or 16-seat car',
    vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
    pickup: 'Hotel pickup in Da Nang or Hoi An with flexible morning departure.',
    pickupVi: 'Đón tại khách sạn ở Đà Nẵng hoặc Hội An, giờ khởi hành linh hoạt.',
    summary: 'Cable car, Golden Bridge and the French Village, with tickets already sorted before you arrive.',
    summaryVi: 'Cáp treo, Cầu Vàng và Làng Pháp với vé đã được chuẩn bị sẵn trước khi đến nơi.',
    description:
      'Skip the ticket-counter confusion and enjoy a cool mountain escape above Da Nang. We arrange private round-trip transport and Sun World Ba Na Hills cable car tickets so you can focus on the Golden Bridge, Le Jardin Flower Garden, Debay Wine Cellar, Linh Ung Pagoda Ba Na, French Village, Fantasy Park, and Luna Castle.',
    descriptionVi:
      'Tận hưởng không khí mát lành trên đỉnh Bà Nà mà không mất thời gian chờ mua vé. Xe riêng đưa đón khứ hồi cùng vé cáp treo Sun World giúp bạn thoải mái khám phá Cầu Vàng, Vườn hoa Le Jardin, Hầm rượu Debay, Chùa Linh Ứng Bà Nà, Làng Pháp, Fantasy Park và Lâu đài Mặt Trăng.',
    image: '/images/bana-hills.webp',
    imageAlt: 'Golden Bridge held by giant stone hands at Ba Na Hills in misty morning light',
    imageAltVi: 'Cầu Vàng với bàn tay đá khổng lồ trên Bà Nà Hills giữa màn sương sớm',
    gallery: [
      {
        src: '/images/bana-hills.webp',
        alt: 'Golden Bridge at Sun World Ba Na Hills',
        altVi: 'Cầu Vàng tại Sun World Ba Na Hills',
      },
      {
        src: '/images/french-village.webp',
        alt: 'Misty stone square at French Village Ba Na Hills',
        altVi: 'Quảng trường đá mù sương tại Làng Pháp Bà Nà Hills',
      },
    ],
    destinations: ['Da Nang', 'Ba Na Hills'],
    stops: [
      'Sun World Ba Na Hills',
      'Golden Bridge',
      'Le Jardin Flower Garden',
      'Debay Wine Cellar',
      'Linh Ung Pagoda Ba Na',
      'French Village',
      'Fantasy Park',
      'Luna Castle',
    ],
    itinerary: [
      {
        time: '07:45',
        titleEn: 'Private Pickup & Mountain Drive',
        titleVi: 'Đón tận nơi & di chuyển lên Bà Nà',
        detailEn: 'Beat the midday tour buses with an early private transfer from your Da Nang or Hoi An hotel.',
        detailVi: 'Khởi hành sớm bằng xe riêng từ khách sạn Đà Nẵng hoặc Hội An để tránh giờ cao điểm.',
      },
      {
        time: '09:00',
        titleEn: 'Cable Car & Golden Bridge',
        titleVi: 'Cáp treo & Cầu Vàng',
        detailEn: 'Ride the world-famous cable car above the rainforest to walk across the Golden Bridge, Le Jardin Flower Garden, Debay Wine Cellar, and Linh Ung Pagoda Ba Na.',
        detailVi: 'Đi cáp treo xuyên mây lên Cầu Vàng, dạo vườn hoa Le Jardin, hầm rượu Debay và chùa Linh Ứng Bà Nà.',
      },
      {
        time: '12:00',
        titleEn: 'French Village & Lunch Break',
        titleVi: 'Làng Pháp & Nghỉ trưa',
        detailEn: 'Explore the European hilltop square and enjoy optional buffet lunch or cafés inside the village.',
        detailVi: 'Khám phá quảng trường kiến trúc châu Âu và dùng buffet trưa (tùy chọn) hoặc cà phê tại Làng Pháp.',
      },
      {
        time: '13:30',
        titleEn: 'Fantasy Park & Luna Castle',
        titleVi: 'Fantasy Park & Lâu đài Mặt Trăng',
        detailEn: 'Enjoy indoor games at Fantasy Park and visit Luna Castle before descending by cable car and returning to your hotel.',
        detailVi: 'Vui chơi tại Fantasy Park, tham quan Lâu đài Mặt Trăng trước khi xuống cáp treo và xe đón về khách sạn.',
      },
    ],
    included: [
      'Round-trip private car transfer (4, 7, 9, or 16 seats)',
      'Sun World Ba Na Hills entrance & cable car ticket',
      'Fuel, tolls, parking fees, and bottled water',
      'Flexible return pickup timing',
    ],
    includedVi: [
      'Xe riêng đưa đón khứ hồi (4, 7, 9 hoặc 16 chỗ)',
      'Vé cổng & cáp treo Sun World Ba Na Hills',
      'Xăng xe, phí cầu đường, đỗ xe và nước suối',
      'Linh hoạt giờ đón về',
    ],
    excluded: [
      'Lunch buffet (can be added on request)',
      'Debay Wine Cellar tasting fee, wax museum, and alpine coaster',
      'English-speaking guide inside the park (optional)',
      'Personal expenses and optional gratuities',
    ],
    excludedVi: [
      'Buffet trưa (có thể đặt kèm theo yêu cầu)',
      'Phí nếm rượu hầm Debay, bảo tàng sáp và máng trượt',
      'Hướng dẫn viên tiếng Anh đi cùng trong khu du lịch (tùy chọn)',
      'Chi tiêu cá nhân và tiền tip tùy tâm',
    ],
    optionalServices: [
      {
        id: 'bana-buffet',
        nameEn: 'Sun World Buffet Lunch',
        nameVi: 'Buffet trưa Sun World Bà Nà Hills',
        price: { mode: 'contact', unit: 'per_person' },
      },
      {
        id: 'bana-guide',
        nameEn: 'English-speaking local guide',
        nameVi: 'Hướng dẫn viên tiếng Anh',
        price: { mode: 'contact', unit: 'package' },
      },
    ],
    faqs: [
      {
        qEn: 'Are Ba Na Hills tickets refundable after purchase?',
        qVi: 'Vé Bà Nà Hills đã xuất có hoàn hủy được không?',
        aEn: 'Prepaid attraction tickets follow Sun World’s official policy. Contact us before tickets are issued if your schedule may shift.',
        aVi: 'Vé tham quan đã xuất tuân theo chính sách của Sun World. Vui lòng báo sớm trước khi xuất vé nếu bạn cần đổi ngày.',
      },
    ],
    cancellationPolicyEn: 'Flexible car schedule changes up to 24 hours prior. Issued Sun World tickets follow the operator’s terms.',
    cancellationPolicyVi: 'Đổi giờ xe linh hoạt trước 24 giờ. Vé Sun World đã xuất áp dụng theo chính sách của khu du lịch.',
    seo: {
      title: 'Ba Na Hills Day Tour - Ticket Included (From $50/pax) | DAD Explore',
      description: 'Private Ba Na Hills transfer with Sun World cable car ticket included. Visit Golden Bridge, French Village, Le Jardin, Debay Cellar, Fantasy Park & Luna Castle.',
    },
    featured: true,
    active: true,
  },
  {
    id: 'hue-haivan',
    slug: 'da-nang-hue-hai-van-pass',
    name: 'Da Nang - Hue via Hai Van Pass',
    nameVi: 'Đà Nẵng - Huế qua đèo Hải Vân',
    category: 'Da Nang - Hue',
    pricing: {
      mode: 'fixed',
      unit: 'per_person',
      amountUsd: 30,
      needsConfirmation: true,
      noteEn: 'Starting price for private scenic route. Imperial City and tomb tickets can be bundled or paid on site.',
      noteVi: 'Giá khởi điểm cho xe riêng theo cung đường biển. Vé Đại Nội và lăng tẩm có thể gộp hoặc thanh toán tại cổng.',
    },
    duration: 'Full day (10-11 hours)',
    durationVi: 'Cả ngày (10-11 giờ)',
    departureTime: '07:30-08:00 (flexible)',
    departureTimeVi: '07:30-08:00 (linh hoạt)',
    groupSize: '1-16 guests (private)',
    groupSizeVi: '1-16 khách (xe riêng)',
    vehicle: 'Private 4, 7, 9, or 16-seat car',
    vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
    pickup: 'Door-to-door pickup in Da Nang or Hoi An; one-way drop-off in Hue is also available.',
    pickupVi: 'Đón tận nơi tại Đà Nẵng hoặc Hội An; hỗ trợ trả khách một chiều tại Huế.',
    summary: 'The dramatic coastal pass, a calm lagoon stop, and the imperial capital in one unforgettable day.',
    summaryVi: 'Cung đèo ven biển ngoạn mục, đầm Lập An yên bình và cố đô Huế trong một ngày đáng nhớ.',
    description:
      'Drive over the mist-wrapped Hai Van Pass instead of taking the tunnel, pause for coffee overlooking Lap An Lagoon and a Pearl Shop stop, then step into Vietnam’s royal past at Hue Imperial City, Thien Mu Pagoda, Thuy Xuan Incense Village, and Khai Dinh Tomb.',
    descriptionVi:
      'Chinh phục cung đèo Hải Vân hùng vĩ thay vì đi hầm, dừng nghỉ bên đầm Lập An phẳng lặng và cửa hàng ngọc trai trước khi về cố đô khám phá Đại Nội Huế, Chùa Thiên Mụ, Làng hương Thủy Xuân và Lăng Khải Định.',
    image: '/images/hue-haivan.webp',
    imageAlt: 'Winding Hai Van Pass coastal road overlooking turquoise sea and Lap An Lagoon',
    imageAltVi: 'Cung đường đèo Hải Vân uốn lượn bên bờ biển xanh và đầm Lập An',
    gallery: [
      {
        src: '/images/hue-haivan.webp',
        alt: 'Hai Van Pass coastal viewpoint between Da Nang and Hue',
        altVi: 'Toàn cảnh đèo Hải Vân giữa Đà Nẵng và Huế',
      },
      {
        src: '/images/central-hue.webp',
        alt: 'Hue Imperial City gate reflected in lotus moat',
        altVi: 'Cổng Đại Nội Huế soi bóng bên hồ sen',
      },
      {
        src: '/images/incense-village.webp',
        alt: 'Colorful incense bouquets at Thuy Xuan Incense Village Hue',
        altVi: 'Những bó hương rực rỡ tại Làng hương Thủy Xuân Huế',
      },
    ],
    destinations: ['Da Nang', 'Hai Van Pass', 'Hue'],
    stops: [
      'Lap An Lagoon',
      'Pearl Shop',
      'Hue Imperial City',
      'Thien Mu Pagoda',
      'Thuy Xuan Incense Village',
      'Khai Dinh Tomb',
    ],
    itinerary: [
      {
        time: '08:00',
        titleEn: 'Hai Van Pass Scenic Drive',
        titleVi: 'Vượt đèo Hải Vân',
        detailEn: 'Take the winding coastal mountain road with photo stops overlooking Da Nang Bay and Lang Co Beach.',
        detailVi: 'Đi cung đường đèo ven biển, dừng chụp ảnh toàn cảnh vịnh Đà Nẵng và bãi biển Lăng Cô.',
      },
      {
        time: '09:30',
        titleEn: 'Lap An Lagoon & Pearl Shop',
        titleVi: 'Đầm Lập An & Cửa hàng Ngọc trai',
        detailEn: 'Enjoy calm lagoon views with optional local coffee and a short visit to a coastal Pearl Shop.',
        detailVi: 'Thư giãn bên đầm Lập An với ly cà phê sáng và ghé tham quan cửa hàng ngọc trai địa phương.',
      },
      {
        time: '11:30',
        titleEn: 'Hue Imperial City & Lunch',
        titleVi: 'Đại Nội Huế & Bữa trưa địa phương',
        detailEn: 'Walk through the Nguyen Dynasty Citadel and enjoy authentic Hue dishes at a trusted local spot.',
        detailVi: 'Khám phá Hoàng thành triều Nguyễn và thưởng thức ẩm thực cố đô tại quán địa phương uy tín.',
      },
      {
        time: '14:00',
        titleEn: 'Thien Mu Pagoda, Incense Village & Khai Dinh Tomb',
        titleVi: 'Chùa Thiên Mụ, Làng hương Thủy Xuân & Lăng Khải Định',
        detailEn: 'Visit the riverside pagoda, vibrant Thuy Xuan Incense Village, and the dramatic architecture of Khai Dinh Tomb before returning.',
        detailVi: 'Tham quan chùa Thiên Mụ bên sông Hương, chụp ảnh làng hương Thủy Xuân và lăng Khải Định trước khi về lại Đà Nẵng.',
      },
    ],
    included: [
      'Private air-conditioned car (4, 7, 9, or 16 seats)',
      'Scenic Hai Van Pass routing with photo stops',
      'Fuel, tolls, parking fees, and bottled water',
      'Local driver support throughout the day',
    ],
    includedVi: [
      'Xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ)',
      'Đi cung đường đèo Hải Vân, dừng chụp ảnh thoải mái',
      'Xăng xe, phí cầu đường, đỗ xe và nước suối',
      'Tài xế địa phương đồng hành suốt ngày',
    ],
    excluded: [
      'Entrance tickets (Hue Imperial City, Khai Dinh Tomb)',
      'English-speaking tour guide (optional)',
      'Lunch, coffee, and optional Perfume River dragon boat',
    ],
    excludedVi: [
      'Vé tham quan (Đại Nội Huế, Lăng Khải Định)',
      'Hướng dẫn viên tiếng Anh (tùy chọn)',
      'Ăn trưa, đồ uống và thuyền rồng sông Hương (tùy chọn)',
    ],
    optionalServices: [
      {
        id: 'hue-guide',
        nameEn: 'English-speaking Hue heritage guide',
        nameVi: 'Hướng dẫn viên tiếng Anh chuyên tuyến Huế',
        price: { mode: 'contact', unit: 'package' },
      },
      {
        id: 'hue-oneway',
        nameEn: 'One-way luggage transfer ending in Hue',
        nameVi: 'Hành trình một chiều kết thúc & trả khách tại Huế',
        price: { mode: 'contact', unit: 'per_vehicle' },
      },
    ],
    faqs: [
      {
        qEn: 'Can we carry luggage and finish the tour at our Hue hotel?',
        qVi: 'Có thể mang hành lý và kết thúc tour tại khách sạn ở Huế không?',
        aEn: 'Yes! Many guests book this as a sightseeing transfer from Da Nang or Hoi An to Hue. We’ll size the car to fit both passengers and suitcases.',
        aVi: 'Có! Rất nhiều khách kết hợp tham quan và chuyển khách sạn từ Đà Nẵng/Hội An ra Huế. Chúng tôi sẽ bố trí xe đủ chỗ cho hành lý.',
      },
    ],
    cancellationPolicyEn: 'Notify us at least 24 hours before departure for schedule changes or cancellations.',
    cancellationPolicyVi: 'Vui lòng báo trước ít nhất 24 giờ nếu cần thay đổi hoặc hủy chuyến.',
    seo: {
      title: 'Da Nang to Hue via Hai Van Pass (From $30/pax) | DAD Explore',
      description: 'Private sightseeing tour from Da Nang to Hue over Hai Van Pass, visiting Lap An Lagoon, Pearl Shop, Hue Imperial City, Thien Mu Pagoda, Thuy Xuan Incense Village & Khai Dinh Tomb.',
    },
    featured: true,
    active: true,
  },
  {
    id: 'hoian',
    slug: 'hoi-an-ancient-town-tour',
    name: 'Hoi An Ancient Town',
    nameVi: 'Phố cổ Hội An',
    category: 'Hoi An',
    pricing: {
      mode: 'fixed',
      unit: 'per_person',
      amountUsd: 20,
      needsConfirmation: true,
      noteEn: 'Starting price for private round-trip transport and flexible timing. Basket boat & lantern boat tickets optional.',
      noteVi: 'Giá khởi điểm cho xe riêng khứ hồi và giờ giấc linh hoạt. Vé thuyền thúng & thuyền hoa đăng tùy chọn.',
    },
    duration: 'Half day or evening (5-6 hours)',
    durationVi: 'Nửa ngày hoặc buổi tối (5-6 giờ)',
    departureTime: '14:00-15:00 (best for sunset & lanterns)',
    departureTimeVi: '14:00-15:00 (đẹp nhất để ngắm hoàng hôn & đèn lồng)',
    groupSize: '1-16 guests (private)',
    groupSizeVi: '1-16 khách (xe riêng)',
    vehicle: 'Private 4, 7, 9, or 16-seat car',
    vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
    pickup: 'Pickup from Da Nang hotels, My Khe Beach, or directly in Hoi An.',
    pickupVi: 'Đón từ khách sạn Đà Nẵng, biển Mỹ Khê hoặc ngay tại Hội An.',
    summary: 'Coconut basket boats and coastal breeze by day, glowing silk lanterns on the river by night.',
    summaryVi: 'Thuyền thúng rừng dừa ban ngày, dạo phố đèn lồng soi bóng sông Hoài khi lên đèn.',
    description:
      'Glide through palm canals in a traditional round basket boat at Cam Thanh Coconut Village, pause at An Bang Beach, then wander Hoi An’s lantern-lit heritage lanes: Fujian Assembly Hall, Tan Ky Old House, Japanese Covered Bridge, Ba Mu Temple Gate, Hoi An Night Market, and Hoi An Lantern River.',
    descriptionVi:
      'Trải nghiệm thuyền thúng tại rừng dừa Cẩm Thanh, đón gió tại bãi biển An Bàng, rồi thong dong dạo phố cổ rực rỡ đèn lồng: Hội quán Phúc Kiến, Nhà cổ Tấn Ký, Chùa Cầu, Cổng chùa Bà Mụ, Chợ đêm Hội An và sông Hoài.',
    image: '/images/hoian-town.webp',
    imageAlt: 'Glowing silk lanterns reflecting on Thu Bon river in Hoi An Ancient Town at blue hour',
    imageAltVi: 'Phố cổ Hội An rực rỡ đèn lồng soi bóng trên sông Hoài lúc chạng vạng',
    gallery: [
      {
        src: '/images/hoian-town.webp',
        alt: 'Hoi An Ancient Town and lantern boats on the river',
        altVi: 'Phố cổ Hội An và thuyền đèn lồng trên sông',
      },
      {
        src: '/images/cam-thanh.webp',
        alt: 'Round bamboo basket boats in Cam Thanh Coconut Village',
        altVi: 'Thuyền thúng truyền thống tại rừng dừa Cẩm Thanh',
      },
    ],
    destinations: ['Hoi An'],
    stops: [
      'Cam Thanh Coconut Village',
      'An Bang Beach',
      'Hoi An Ancient Town',
      'Fujian Assembly Hall',
      'Tan Ky Old House',
      'Japanese Covered Bridge',
      'Ba Mu Temple Gate',
      'Hoi An Night Market',
      'Hoi An Lantern River',
    ],
    itinerary: [
      {
        time: '14:00',
        titleEn: 'Cam Thanh Coconut Village',
        titleVi: 'Rừng dừa bảy mẫu Cẩm Thanh',
        detailEn: 'Paddle through shady nipa-palm canals in a traditional round bamboo basket boat.',
        detailVi: 'Ngồi thuyền thúng lướt qua những rạch dừa nước xanh mát cùng người dân địa phương.',
      },
      {
        time: '15:30',
        titleEn: 'An Bang Beach',
        titleVi: 'Biển An Bàng',
        detailEn: 'A breezy seaside pause for photos or a fresh coconut before entering the Old Town.',
        detailVi: 'Dừng chân đón gió biển, chụp ảnh và thưởng thức nước dừa tươi trước khi vào phố cổ.',
      },
      {
        time: '16:30',
        titleEn: 'Hoi An Heritage Walk',
        titleVi: 'Khám phá di sản Phố cổ Hội An',
        detailEn: 'See Fujian Assembly Hall, Tan Ky Old House, Japanese Covered Bridge, and Ba Mu Temple Gate.',
        detailVi: 'Tham quan Hội quán Phúc Kiến, Nhà cổ Tấn Ký, Chùa Cầu và Cổng chùa Bà Mụ.',
      },
      {
        time: '18:30',
        titleEn: 'Night Market & Lantern River',
        titleVi: 'Chợ đêm & Phố đèn lồng sông Hoài',
        detailEn: 'Browse street food and silk lanterns at Hoi An Night Market and watch the glowing boats along Hoi An Lantern River before returning comfortably to your hotel.',
        detailVi: 'Thưởng thức ẩm thực đường phố, dạo chợ đêm và ngắm hoa đăng lung linh trên sông Hoài trước khi xe đưa về khách sạn.',
      },
    ],
    included: [
      'Private round-trip car (4, 7, 9, or 16 seats)',
      'Dedicated waiting driver while you explore the Ancient Town',
      'Fuel, parking fees, tolls, and bottled water',
      'Local food & lantern-hour recommendations',
    ],
    includedVi: [
      'Xe riêng khứ hồi (4, 7, 9 hoặc 16 chỗ)',
      'Tài xế chờ trong suốt thời gian bạn dạo phố cổ',
      'Xăng xe, phí đỗ xe, cầu đường và nước suối',
      'Gợi ý quán ăn ngon và giờ ngắm đèn lồng đẹp',
    ],
    excluded: [
      'Cam Thanh basket boat ticket & Hoi An Old Town heritage pass',
      'Lantern boat ride & dinner',
      'English-speaking tour guide (optional)',
    ],
    excludedVi: [
      'Vé thuyền thúng Cẩm Thanh & vé tham quan phố cổ Hội An',
      'Thuyền thả hoa đăng và bữa tối',
      'Hướng dẫn viên tiếng Anh (tùy chọn)',
    ],
    optionalServices: [
      {
        id: 'hoian-guide',
        nameEn: 'English-speaking local guide',
        nameVi: 'Hướng dẫn viên tiếng Anh bản địa',
        price: { mode: 'contact', unit: 'package' },
      },
    ],
    faqs: [
      {
        qEn: 'What time do the lanterns turn on in Hoi An?',
        qVi: 'Mấy giờ đèn lồng ở Hội An bắt đầu sáng?',
        aEn: 'Lanterns usually start glowing around 17:30-18:00, making an afternoon departure ideal for seeing both daylight architecture and evening atmosphere.',
        aVi: 'Đèn lồng thường thắp sáng từ khoảng 17:30-18:00, rất thích hợp cho chuyến đi buổi chiều để ngắm cả kiến trúc ban ngày lẫn phố đêm.',
      },
    ],
    cancellationPolicyEn: 'Notify us at least 24 hours before departure for changes or cancellations.',
    cancellationPolicyVi: 'Vui lòng báo trước ít nhất 24 giờ khi thay đổi hoặc hủy chuyến.',
    seo: {
      title: 'Hoi An Ancient Town Tour (From $20/pax) | DAD Explore',
      description: 'Private Hoi An trip covering Cam Thanh Coconut Village, An Bang Beach, Fujian Assembly Hall, Tan Ky Old House, Japanese Covered Bridge, Ba Mu Temple Gate, Night Market & Lantern River.',
    },
    featured: true,
    active: true,
  },
  {
    id: 'combo',
    slug: 'central-vietnam-combo-tour',
    name: 'Da Nang - Hoi An - Hue Combo',
    nameVi: 'Combo Đà Nẵng - Hội An - Huế',
    category: 'Central Regions',
    pricing: {
      mode: 'contact',
      unit: 'package',
      noteEn: 'Tailored quote based on travel days, hotels, vehicle (4-7-9-16 seats), and optional guide.',
      noteVi: 'Báo giá riêng theo số ngày đi, khách sạn, loại xe (4-7-9-16 chỗ) và hướng dẫn viên tùy chọn.',
    },
    duration: '3-5 days',
    durationVi: '3-5 ngày',
    departureTime: 'Synced to your flight arrival',
    departureTimeVi: 'Theo giờ hạ cánh chuyến bay của bạn',
    groupSize: '1-16 guests (private)',
    groupSizeVi: '1-16 khách (xe riêng)',
    vehicle: 'Private 4, 7, 9, or 16-seat car',
    vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
    pickup: 'Airport greeting in Da Nang or Hue plus all hotel transfers across the route.',
    pickupVi: 'Đón tại sân bay Đà Nẵng hoặc Huế và trung chuyển khách sạn suốt hành trình.',
    summary: 'A multi-day private route across Central Vietnam with the same trusted car and local team.',
    summaryVi: 'Hành trình miền Trung nhiều ngày cùng một đội xe riêng và hướng dẫn viên địa phương đồng hành.',
    description:
      'Discover the heart of Central Vietnam effortlessly over 3 to 5 days. We connect airport transfers, Da Nang City & Ba Na Hills, Hoi An Ancient Town, Hai Van Pass, Hue Imperial City, and optional My Son Sanctuary into one seamless private itinerary built around your pace.',
    descriptionVi:
      'Trải nghiệm trọn vẹn miền Trung Việt Nam trong 3-5 ngày mà không phải lo lắng khâu di chuyển. Hành trình kết nối đưa đón sân bay, Đà Nẵng, Bà Nà Hills, Phố cổ Hội An, Đèo Hải Vân, Cố đô Huế và Thánh địa Mỹ Sơn (tùy chọn).',
    image: '/images/central-hue.webp',
    imageAlt: 'Hue Imperial City heritage gate reflected in peaceful lotus moat in Central Vietnam',
    imageAltVi: 'Di sản Đại Nội Huế bên hồ sen yên bình miền Trung Việt Nam',
    gallery: [
      {
        src: '/images/central-hue.webp',
        alt: 'Hue Imperial City lotus moat',
        altVi: 'Đại Nội Huế và hồ sen',
      },
      {
        src: '/images/hoian-town.webp',
        alt: 'Hoi An lanterns at evening',
        altVi: 'Đèn lồng Hội An buổi tối',
      },
      {
        src: '/images/bana-hills.webp',
        alt: 'Golden Bridge Ba Na Hills',
        altVi: 'Cầu Vàng Bà Nà Hills',
      },
    ],
    destinations: ['Da Nang', 'Ba Na Hills', 'Hoi An', 'Hai Van Pass', 'Hue', 'My Son Sanctuary'],
    stops: [
      'Da Nang',
      'Ba Na Hills',
      'Hoi An Ancient Town',
      'Hai Van Pass',
      'Hue Imperial City',
      'My Son Sanctuary (optional)',
    ],
    itinerary: [
      {
        time: 'Day 1',
        titleEn: 'Da Nang Arrival & City Highlights',
        titleVi: 'Đón sân bay & khám phá Đà Nẵng',
        detailEn: 'Airport pickup, Marble Mountains, Linh Ung Pagoda, My Khe Beach, and Dragon Bridge.',
        detailVi: 'Đón sân bay, tham quan Ngũ Hành Sơn, chùa Linh Ứng, biển Mỹ Khê và Cầu Rồng.',
      },
      {
        time: 'Day 2',
        titleEn: 'Ba Na Hills & Golden Bridge',
        titleVi: 'Bà Nà Hills & Cầu Vàng',
        detailEn: 'Full day at Sun World Ba Na Hills with tickets arranged in advance.',
        detailVi: 'Trọn ngày tại Sun World Ba Na Hills với vé cáp treo chuẩn bị sẵn.',
      },
      {
        time: 'Day 3',
        titleEn: 'Hoi An Ancient Town & Cam Thanh',
        titleVi: 'Rừng dừa Cẩm Thanh & Phố cổ Hội An',
        detailEn: 'Basket boats, An Bang Beach, heritage architecture, and evening lanterns.',
        detailVi: 'Thuyền thúng, biển An Bàng, dạo di sản và ngắm đèn lồng sông Hoài.',
      },
      {
        time: 'Day 4',
        titleEn: 'Hai Van Pass & Hue Imperial Capital',
        titleVi: 'Đèo Hải Vân & Cố đô Huế',
        detailEn: 'Scenic pass drive, Lap An Lagoon, Imperial City, Thien Mu Pagoda, incense village, and Khai Dinh Tomb.',
        detailVi: 'Đèo Hải Vân, đầm Lập An, Đại Nội, chùa Thiên Mụ, làng hương và lăng Khải Định.',
      },
    ],
    included: [
      'Dedicated private car (4, 7, 9, or 16 seats) for the entire route',
      'Airport pickup and drop-off',
      'Tailored itinerary planning directly with Hoang Ngo’s team',
      'Daily bottled water, fuel, tolls, and parking',
    ],
    includedVi: [
      'Xe riêng (4, 7, 9 hoặc 16 chỗ) đồng hành xuyên suốt hành trình',
      'Đưa đón sân bay chiều đến và chiều về',
      'Thiết kế lịch trình riêng cùng đội ngũ Hoang Ngo',
      'Nước suối hằng ngày, xăng xe, cầu đường và đỗ xe',
    ],
    excluded: [
      'Hotels and flights (happy to recommend neighborhoods)',
      'Entrance tickets unless requested as a bundled package',
      'Meals and personal travel insurance',
    ],
    excludedVi: [
      'Khách sạn và vé máy bay (sẵn sàng gợi ý khu vực phù hợp)',
      'Vé tham quan trừ khi yêu cầu gói trọn gói',
      'Ăn uống và bảo hiểm du lịch cá nhân',
    ],
    optionalServices: [
      {
        id: 'combo-guide',
        nameEn: 'Full-trip English-speaking guide',
        nameVi: 'Hướng dẫn viên tiếng Anh xuyên suốt',
        price: { mode: 'contact', unit: 'package' },
      },
      {
        id: 'myson-addon',
        nameEn: 'Add My Son Sanctuary half-day',
        nameVi: 'Thêm nửa ngày Thánh địa Mỹ Sơn',
        price: { mode: 'contact', unit: 'package' },
      },
    ],
    faqs: [
      {
        qEn: 'How do we receive a quote for a 3-5 day combo?',
        qVi: 'Làm thế nào để nhận báo giá combo 3-5 ngày?',
        aEn: 'Send your travel dates, number of guests, and preferred pace using the booking form. We send a transparent written breakdown before anything is confirmed.',
        aVi: 'Gửi ngày đi, số khách và nhịp đi mong muốn qua biểu mẫu đặt tour. Chúng tôi gửi bảng báo giá chi tiết minh bạch trước khi bạn xác nhận.',
      },
    ],
    cancellationPolicyEn: 'Flexible terms agreed in your written custom quotation prior to confirmation.',
    cancellationPolicyVi: 'Điều khoản linh hoạt được thống nhất rõ trong báo giá bằng văn bản trước khi xác nhận.',
    seo: {
      title: 'Da Nang - Hoi An - Hue Combo Tour | DAD Explore',
      description: 'Multi-day private Central Vietnam itinerary covering Da Nang, Ba Na Hills, Hoi An, Hai Van Pass, Hue, and optional My Son Sanctuary.',
    },
    featured: true,
    active: true,
  },
  {
    id: 'custom',
    slug: 'customized-central-vietnam-tour',
    name: 'Customized Central Vietnam Tour',
    nameVi: 'Tour miền Trung thiết kế riêng',
    category: 'Customized',
    pricing: {
      mode: 'contact',
      unit: 'package',
      noteEn: 'No preset price - every custom itinerary is quoted clearly based on your exact route, dates, and vehicle.',
      noteVi: 'Không áp giá cứng - mỗi lịch trình riêng đều được báo giá minh bạch theo cung đường, ngày đi và loại xe.',
    },
    duration: 'Flexible - you decide',
    durationVi: 'Linh hoạt theo bạn',
    departureTime: 'Your choice',
    departureTimeVi: 'Theo lựa chọn của bạn',
    groupSize: 'Solo, couples, families & groups up to 16+',
    groupSizeVi: 'Khách lẻ, cặp đôi, gia đình & đoàn đến 16+ khách',
    vehicle: 'Private 4, 7, 9, or 16-seat car',
    vehicleVi: 'Xe riêng 4, 7, 9 hoặc 16 chỗ',
    pickup: 'Anywhere in Da Nang, Hoi An, Hue, Chan May Port, or Lang Co.',
    pickupVi: 'Bất kỳ điểm nào tại Đà Nẵng, Hội An, Huế, cảng Chân Mây hoặc Lăng Cô.',
    summary: 'Tell us your dates, group size, and interests - we design a private itinerary that fits like a local friend’s plan.',
    summaryVi: 'Cho chúng tôi biết ngày đi, số khách và sở thích - chúng tôi thiết kế lịch trình riêng đúng ý bạn.',
    description:
      'Traveling with young kids, seniors, photographers, or food lovers? Want a sunrise drive along Son Tra Peninsula, My Son Sanctuary before the crowds, or Halal-friendly local dining? Tell Hoang Ngo’s team what matters most and we will build your route with upfront honesty.',
    descriptionVi:
      'Bạn đi cùng trẻ nhỏ, người lớn tuổi, đam mê nhiếp ảnh hay ẩm thực địa phương? Muốn đón bình minh trên bán đảo Sơn Trà, ghé Mỹ Sơn sớm vắng khách hay tìm quán ăn Halal uy tín? Hãy chia sẻ với đội ngũ Hoang Ngo để nhận lịch trình riêng minh bạch.',
    image: '/images/custom-sunrise.webp',
    imageAlt: 'Travelers enjoying sunrise along the quiet coastal road of Son Tra Peninsula Da Nang',
    imageAltVi: 'Du khách ngắm bình minh trên cung đường biển bán đảo Sơn Trà Đà Nẵng',
    gallery: [
      {
        src: '/images/custom-sunrise.webp',
        alt: 'Sunrise drive on Son Tra Peninsula',
        altVi: 'Ngắm bình minh trên bán đảo Sơn Trà',
      },
      {
        src: '/images/fleet-cars.webp',
        alt: 'Modern private tour van and SUV along My Khe Beach',
        altVi: 'Đội xe riêng hiện đại ven biển Mỹ Khê',
      },
    ],
    destinations: ['Da Nang', 'Hoi An', 'Hue', 'My Son Sanctuary', 'Hai Van Pass', 'Lang Co'],
    stops: [
      'Da Nang',
      'Hoi An',
      'Hue',
      'My Son Sanctuary',
      'Hai Van Pass',
      'Sunrise hikes & local food stops',
    ],
    itinerary: [
      {
        time: 'Step 1',
        titleEn: 'Share Your Dates & Interests',
        titleVi: 'Chia sẻ ngày đi & sở thích',
        detailEn: 'Tell us who is traveling, arrival/departure details, and what you love to see or eat.',
        detailVi: 'Cho chúng tôi biết số lượng người, giờ bay và những điểm đến hoặc món ăn bạn muốn thử.',
      },
      {
        time: 'Step 2',
        titleEn: 'Receive a Clear Private Plan',
        titleVi: 'Nhận lịch trình & báo giá minh bạch',
        detailEn: 'We reply with a route suggestion, vehicle recommendation, and honest itemized quote.',
        detailVi: 'Chúng tôi phản hồi lịch trình đề xuất, loại xe phù hợp và báo giá rõ ràng từng hạng mục.',
      },
      {
        time: 'Step 3',
        titleEn: 'Travel as a Local',
        titleVi: 'Trải nghiệm như người bản địa',
        detailEn: 'Adjust stops naturally on the day with your dedicated private car and local team.',
        detailVi: 'Linh hoạt dừng nghỉ theo nhịp đi riêng cùng xe riêng và tài xế/HDV bản địa.',
      },
    ],
    included: [
      'Direct consultation with Hoang Ngo’s local team',
      'Private vehicle (4, 7, 9, or 16 seats) sized for comfort & luggage',
      'Transparent written quote before confirmation',
    ],
    includedVi: [
      'Tư vấn trực tiếp cùng đội ngũ bản địa của Hoang Ngo',
      'Xe riêng (4, 7, 9 hoặc 16 chỗ) rộng rãi theo số khách & hành lý',
      'Báo giá rõ ràng bằng văn bản trước khi chốt',
    ],
    excluded: [
      'Any services not listed in your confirmed custom quote',
      'Meals, optional tickets, and personal travel insurance',
    ],
    excludedVi: [
      'Các hạng mục không có trong báo giá đã xác nhận',
      'Ăn uống, vé tùy chọn và bảo hiểm du lịch cá nhân',
    ],
    optionalServices: [
      {
        id: 'custom-guide',
        nameEn: 'English-speaking local guide',
        nameVi: 'Hướng dẫn viên tiếng Anh bản địa',
        price: { mode: 'contact', unit: 'package' },
      },
    ],
    faqs: [
      {
        qEn: 'Is there a fee to request a custom itinerary?',
        qVi: 'Tư vấn lên lịch trình riêng có mất phí không?',
        aEn: 'Never. Planning advice and custom quotes are free with zero obligation.',
        aVi: 'Không. Tư vấn lịch trình và báo giá riêng hoàn toàn miễn phí.',
      },
    ],
    cancellationPolicyEn: 'Flexible terms confirmed with your written custom itinerary.',
    cancellationPolicyVi: 'Điều khoản linh hoạt được thống nhất rõ theo lịch trình riêng.',
    seo: {
      title: 'Customized Central Vietnam Tours | DAD Explore',
      description: 'Design your own private itinerary across Da Nang, Hoi An, Hue, and My Son with local drivers and English-speaking guides.',
    },
    featured: true,
    active: true,
  },
  {
    id: 'my-son-sanctuary',
    slug: 'my-son-sanctuary-tour',
    name: 'My Son Sanctuary Half-Day Tour',
    nameVi: 'Tour Thánh địa Mỹ Sơn',
    category: 'My Son Sanctuary',
    pricing: {
      mode: 'fixed',
      unit: 'per_person',
      amountUsd: 25,
      needsConfirmation: true,
      noteEn: 'Starting price per guest based on private car (4-7-9-16 seats). Final quote confirmed for your exact group size and pickup point.',
      noteVi: 'Giá khởi điểm mỗi khách cho xe riêng (4-7-9-16 chỗ). Giá chốt được xác nhận theo đúng số khách và điểm đón.',
    },
    duration: 'Half day (4 - 5 hours)',
    durationVi: 'Nửa ngày (4 - 5 giờ)',
    departureTime: '06:30 or 13:30 (flexible)',
    departureTimeVi: '06:30 hoặc 13:30 (linh hoạt)',
    groupSize: 'Private group (1 - 16 guests)',
    groupSizeVi: 'Nhóm riêng (1 - 16 khách)',
    vehicle: 'Private AC car (4, 7, 9, or 16 seats)',
    vehicleVi: 'Xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ)',
    pickup: 'Hotel pickup & drop-off in Da Nang or Hoi An',
    pickupVi: 'Đón và trả tận nơi tại khách sạn Đà Nẵng hoặc Hội An',
    summary:
      'Explore the UNESCO-listed Champa brick temples of My Son Sanctuary in a peaceful green valley, with optional Hoi An or Marble Mountains combo.',
    summaryVi:
      'Khám phá quần thể đền tháp gạch đỏ Chăm Pa di sản UNESCO tại Thánh địa Mỹ Sơn giữa thung lũng xanh yên bình, có thể kết hợp Hội An hoặc Ngũ Hành Sơn.',
    description:
      'Built between the 4th and 13th centuries by the Champa Kingdom, My Son Sanctuary sits tucked inside a quiet valley surrounded by jungle-covered hills. An early morning private departure lets you walk among the ancient brick towers in cool light before tour buses arrive, watch a traditional Apsara dance performance, and easily combine the trip with lunch or an afternoon stroll in Hoi An Ancient Town.',
    descriptionVi:
      'Được xây dựng từ thế kỷ thứ 4 đến thế kỷ 13 dưới triều đại Chăm Pa, Thánh địa Mỹ Sơn nằm gọn trong thung lũng xanh mát bao quanh bởi núi đồi. Khởi hành sớm bằng xe riêng giúp bạn tham quan cụm đền tháp cổ trong không khí dịu mát, tránh đoàn xe lớn, thưởng thức tiết mục múa Apsara truyền thống và dễ dàng kết hợp ăn trưa hoặc dạo phố cổ Hội An buổi chiều.',
    image: '/images/marble-mountains.webp',
    imageAlt: 'Ancient heritage sanctuary valley in Central Vietnam',
    imageAltVi: 'Thánh địa Mỹ Sơn - di sản văn hóa Chăm Pa cổ kính tại miền Trung Việt Nam',
    gallery: [
      {
        src: '/images/marble-mountains.webp',
        alt: 'Central Vietnam ancient stone and brick heritage architecture',
        altVi: 'Kiến trúc di sản cổ kính miền Trung Việt Nam',
      },
      {
        src: '/images/hoian-town.webp',
        alt: 'Optional afternoon combine with Hoi An Ancient Town',
        altVi: 'Kết hợp tham quan phố cổ Hội An vào buổi chiều',
      },
    ],
    destinations: ['My Son Sanctuary', 'Thu Bon River', 'Hoi An'],
    stops: ['My Son Sanctuary', 'Thu Bon River', 'Hoi An Ancient Town'],
    stopsVi: ['Thánh địa Mỹ Sơn', 'Sông Thu Bồn', 'Phố cổ Hội An (tùy chọn)'],
    itinerary: [
      {
        time: '06:30',
        titleEn: 'Hotel Pickup in Da Nang or Hoi An',
        titleVi: 'Đón khách tại khách sạn Đà Nẵng hoặc Hội An',
        detailEn: 'Meet your private driver in a comfortable AC vehicle for a scenic countryside drive to the valley.',
        detailVi: 'Xe riêng máy lạnh đón tận nơi, di chuyển qua cung đường làng quê yên bình hướng về thung lũng Mỹ Sơn.',
      },
      {
        time: '07:45',
        titleEn: 'Explore My Son Sanctuary & Champa Towers',
        titleVi: 'Tham quan Thánh địa Mỹ Sơn & cụm tháp Chăm Pa',
        detailEn: 'Walk through tower groups B, C, and D with electric shuttle access, quiet photo time, and the traditional Apsara dance show.',
        detailVi: 'Khám phá cụm tháp B, C, D bằng xe điện nội khu, tự do chụp ảnh và xem biểu diễn múa Apsara truyền thống.',
      },
      {
        time: '10:30',
        titleEn: 'Local Coffee or Optional Hoi An Combo',
        titleVi: 'Thưởng thức cà phê địa phương hoặc kết hợp Hội An',
        detailEn: 'Return directly to your hotel around 11:30 AM, or continue to Hoi An for lunch and afternoon sightseeing.',
        detailVi: 'Trả khách về khách sạn khoảng 11:30, hoặc tiếp tục ghé Hội An ăn trưa và tham quan buổi chiều theo nhu cầu.',
      },
    ],
    included: [
      'Private AC vehicle (4, 7, 9, or 16 seats) with experienced local driver',
      'Fuel, road tolls, and parking fees',
      'Bottled drinking water in the car',
      'Flexible photo and coffee stops along the route',
    ],
    includedVi: [
      'Xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ) cùng tài xế địa phương giàu kinh nghiệm',
      'Xăng xe, phí cầu đường và bến bãi',
      'Nước suối miễn phí trên xe',
      'Linh hoạt dừng nghỉ, chụp ảnh và uống cà phê',
    ],
    excluded: [
      'My Son Sanctuary entrance ticket & internal shuttle fee',
      'English-speaking tour guide (optional add-on)',
      'Meals, personal expenses, and travel insurance',
    ],
    excludedVi: [
      'Vé tham quan Thánh địa Mỹ Sơn và xe điện nội khu',
      'Hướng dẫn viên tiếng Anh (tùy chọn thêm)',
      'Ăn uống, chi phí cá nhân và bảo hiểm du lịch',
    ],
    optionalServices: [
      {
        id: 'myson-guide',
        nameEn: 'English-speaking local guide',
        nameVi: 'Hướng dẫn viên tiếng Anh bản địa',
        price: { mode: 'contact', unit: 'package' },
      },
      {
        id: 'myson-hoian',
        nameEn: 'Extend to Hoi An Ancient Town afternoon visit',
        nameVi: 'Kết hợp tham quan phố cổ Hội An buổi chiều',
        price: { mode: 'contact', unit: 'package' },
      },
    ],
    faqs: [
      {
        qEn: 'What is the best time to visit My Son Sanctuary?',
        qVi: 'Nên đi Thánh địa Mỹ Sơn vào khung giờ nào đẹp nhất?',
        aEn: 'Starting around 06:30 AM gives you cooler temperatures, softer light on the red bricks, and far fewer crowds.',
        aVi: 'Khởi hành khoảng 06:30 sáng giúp bạn tham quan trong thời tiết mát mẻ, ánh sáng đẹp và tránh đông người.',
      },
      {
        qEn: 'Can we combine My Son with Hoi An on the same day?',
        qVi: 'Có thể kết hợp Thánh địa Mỹ Sơn và Hội An trong cùng một ngày không?',
        aEn: 'Yes. Morning at My Son followed by lunch and an afternoon or lantern evening in Hoi An is one of our most popular private routes.',
        aVi: 'Hoàn toàn được. Đi Mỹ Sơn buổi sáng rồi sang Hội An ăn trưa, dạo phố đèn lồng buổi chiều tối là lịch trình rất được khách ưa chuộng.',
      },
    ],
    cancellationPolicyEn: 'Free cancellation up to 24 hours before departure when no advance tickets are purchased.',
    cancellationPolicyVi: 'Miễn phí hủy trước 24 giờ so với giờ khởi hành khi chưa xuất vé trước.',
    seo: {
      title: 'My Son Sanctuary Private Tour | DAD Explore',
      description: 'Visit UNESCO-listed My Son Sanctuary by private car from Da Nang or Hoi An with flexible departure times and optional local guide.',
    },
    featured: true,
    active: true,
  },
]
