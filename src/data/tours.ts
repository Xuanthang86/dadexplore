export type Category =
  | 'City Tours'
  | 'Ba Na Hills'
  | 'Da Nang – Hue'
  | 'Hoi An'
  | 'Central Regions'
  | 'Customized'

export const categories: Category[] = [
  'City Tours',
  'Ba Na Hills',
  'Da Nang – Hue',
  'Hoi An',
  'Central Regions',
  'Customized',
]

export const categoryLabelsVi: Record<Category, string> = {
  'City Tours': 'City Tours',
  'Ba Na Hills': 'Bà Nà Hills',
  'Da Nang – Hue': 'Đà Nẵng – Huế',
  'Hoi An': 'Hội An',
  'Central Regions': 'Miền Trung',
  Customized: 'Tùy chỉnh',
}

export interface Tour {
  id: string
  name: string
  nameVi: string
  category: Category
  price?: string
  priceNumeric?: number
  priceNote: string
  priceNoteVi: string
  duration: string
  durationVi: string
  pickup: string
  pickupVi: string
  summary: string
  summaryVi: string
  stops: string[]
  included: string[]
  includedVi: string[]
  excluded: string[]
  excludedVi: string[]
  hue: string
}

export const tours: Tour[] = [
  {
    id: 'danang-city',
    name: 'Da Nang City Tour',
    nameVi: 'City Tour Đà Nẵng',
    category: 'City Tours',
    price: 'From $20/pax',
    priceNumeric: 20,
    priceNote: 'Starting price per guest depending on group size & vehicle (4–7–9–16 seats). Entrance tickets optional.',
    priceNoteVi: 'Giá khởi điểm mỗi khách tùy số lượng & loại xe (4–7–9–16 chỗ). Vé tham quan tùy chọn.',
    duration: '4–5 hours',
    durationVi: '4–5 giờ',
    pickup: 'Any hotel in Da Nang city center, My Khe Beach, or Da Nang Airport (Hoi An pickup available on request).',
    pickupVi: 'Đón tận nơi tại khách sạn trung tâm Đà Nẵng, biển Mỹ Khê hoặc sân bay Đà Nẵng (hỗ trợ đón từ Hội An theo yêu cầu).',
    summary: 'Pagodas, marble cliffs and the best of the riverfront, at a relaxed local pace.',
    summaryVi: 'Khám phá Ngũ Hành Sơn, chùa Linh Ứng và nhịp sống ven sông Hàn theo tốc độ thư thái.',
    stops: [
      'Marble Mountains',
      'Linh Ung Pagoda',
      'My Khe Beach',
      'Da Nang Cathedral',
      'Han Market',
      'Dragon Bridge',
      'Vincom Plaza Da Nang',
    ],
    included: [
      'Private air-conditioned car (4, 7, 9, or 16 seats)',
      'Experienced local driver (English-speaking guide option)',
      'Fuel, parking fees, and road tolls',
      'Bottled drinking water',
    ],
    includedVi: [
      'Xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ)',
      'Tài xế địa phương giàu kinh nghiệm (tùy chọn HDV tiếng Anh)',
      'Xăng xe, phí gửi xe và cầu đường',
      'Nước suối đóng chai',
    ],
    excluded: [
      'Entrance tickets (e.g., Marble Mountains elevator/cave ticket)',
      'Meals, coffee, and personal shopping',
      'Travel insurance and optional gratuities',
    ],
    excludedVi: [
      'Vé tham quan (VD: vé hang động / thang máy Ngũ Hành Sơn)',
      'Ăn uống, cà phê và chi tiêu cá nhân',
      'Bảo hiểm du lịch và tiền tip tùy tâm',
    ],
    hue: 'from-teal to-teal-dark',
  },
  {
    id: 'bana-hills',
    name: 'Ba Na Hills Day Tour',
    nameVi: 'Tour Bà Nà Hills trọn ngày',
    category: 'Ba Na Hills',
    price: 'From $50/pax',
    priceNumeric: 50,
    priceNote: 'Cable car ticket included. Exact price depends on group size, vehicle type, and buffet lunch preference.',
    priceNoteVi: 'Đã gồm vé cáp treo. Giá chính xác tùy số lượng khách, loại xe và lựa chọn buffet trưa.',
    duration: 'Full day (8–9 hours)',
    durationVi: 'Cả ngày (8–9 giờ)',
    pickup: 'Hotel pickup in Da Nang or Hoi An with flexible morning departure (recommended 07:30–08:00).',
    pickupVi: 'Đón tại khách sạn ở Đà Nẵng hoặc Hội An, giờ khởi hành linh hoạt (khuyến nghị 07:30–08:00).',
    summary: 'Cable car, Golden Bridge and the French Village, with tickets already sorted before you arrive.',
    summaryVi: 'Cáp treo, Cầu Vàng và Làng Pháp với vé đã được chuẩn bị sẵn trước khi đến nơi.',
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
    included: [
      'Round-trip private car transfer (4, 7, 9, or 16 seats)',
      'Sun World Ba Na Hills entrance & cable car ticket',
      'Fuel, tolls, parking, and bottled water',
      'Local driver support & flexible return time',
    ],
    includedVi: [
      'Xe riêng đưa đón khứ hồi (4, 7, 9 hoặc 16 chỗ)',
      'Vé cổng và cáp treo Sun World Ba Na Hills',
      'Xăng xe, phí cầu đường, đỗ xe và nước suối',
      'Tài xế địa phương hỗ trợ & linh hoạt giờ về',
    ],
    excluded: [
      'Lunch buffet (can be added on request)',
      'Debay Wine Cellar tasting fees & wax museum / alpine coaster',
      'Personal expenses and optional gratuities',
    ],
    excludedVi: [
      'Buffet trưa (có thể đặt kèm theo yêu cầu)',
      'Phí nếm rượu hầm Debay, bảo tàng sáp / máng trượt',
      'Chi tiêu cá nhân và tiền tip tùy tâm',
    ],
    hue: 'from-amber to-teal',
  },
  {
    id: 'hue-haivan',
    name: 'Da Nang – Hue via Hai Van Pass',
    nameVi: 'Đà Nẵng – Huế qua đèo Hải Vân',
    category: 'Da Nang – Hue',
    price: 'From $30/pax',
    priceNumeric: 30,
    priceNote: 'Starting price for private car & route. Imperial City and tomb tickets can be bundled or paid directly.',
    priceNoteVi: 'Giá khởi điểm cho xe riêng theo cung đường. Vé Đại Nội và lăng tẩm có thể gộp hoặc thanh toán tại cổng.',
    duration: 'Full day (10–11 hours)',
    durationVi: 'Cả ngày (10–11 giờ)',
    pickup: 'Door-to-door pickup in Da Nang or Hoi An; one-way drop-off in Hue is also available.',
    pickupVi: 'Đón tận nơi tại Đà Nẵng hoặc Hội An; hỗ trợ trả khách một chiều tại Huế.',
    summary: 'The dramatic coastal pass, a calm lagoon stop, and the imperial capital in one unforgettable day.',
    summaryVi: 'Cung đèo ven biển ngoạn mục, đầm Lập An yên bình và cố đô Huế trong một ngày đáng nhớ.',
    stops: [
      'Lap An Lagoon',
      'Pearl Shop',
      'Hue Imperial City',
      'Thien Mu Pagoda',
      'Thuy Xuan Incense Village',
      'Khai Dinh Tomb',
    ],
    included: [
      'Private air-conditioned car (4, 7, 9, or 16 seats)',
      'Scenic route over Hai Van Pass with photo stops',
      'Local driver (English-speaking guide available on request)',
      'Fuel, tolls, parking fees, and bottled water',
    ],
    includedVi: [
      'Xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ)',
      'Đi cung đường đèo Hải Vân, dừng chụp ảnh linh hoạt',
      'Tài xế địa phương (tùy chọn HDV tiếng Anh)',
      'Xăng xe, phí cầu đường, đỗ xe và nước suối',
    ],
    excluded: [
      'Entrance tickets (Hue Imperial City, Khai Dinh Tomb)',
      'Lunch & refreshments (local recommendations provided)',
      'Dragon boat ride on Perfume River (optional)',
    ],
    excludedVi: [
      'Vé tham quan (Đại Nội Huế, Lăng Khải Định)',
      'Bữa trưa & đồ uống (tài xế gợi ý quán địa phương uy tín)',
      'Đi thuyền rồng sông Hương (tùy chọn)',
    ],
    hue: 'from-teal-dark to-ink',
  },
  {
    id: 'hoian',
    name: 'Hoi An Ancient Town',
    nameVi: 'Phố cổ Hội An',
    category: 'Hoi An',
    price: 'From $20/pax',
    priceNumeric: 20,
    priceNote: 'Starting price per guest for private transport & flexible schedule. Basket boat & old town tickets optional.',
    priceNoteVi: 'Giá khởi điểm mỗi khách cho xe riêng và lịch trình linh hoạt. Vé thuyền thúng & phố cổ tùy chọn.',
    duration: 'Half day or evening (5–6 hours)',
    durationVi: 'Nửa ngày hoặc buổi tối (5–6 giờ)',
    pickup: 'Pickup from Da Nang hotels, My Khe Beach, or directly in Hoi An.',
    pickupVi: 'Đón từ khách sạn Đà Nẵng, biển Mỹ Khê hoặc ngay tại Hội An.',
    summary: 'Coconut basket boats and coastal breeze by day, glowing silk lanterns on the river by night.',
    summaryVi: 'Thuyền thúng rừng dừa ban ngày, dạo phố đèn lồng soi bóng sông Hoài khi lên đèn.',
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
    included: [
      'Private round-trip car (4, 7, 9, or 16 seats)',
      'Driver waiting while you explore the Ancient Town at dusk',
      'Fuel, parking fees, tolls, and bottled water',
      'Local street-food and sunset timing tips',
    ],
    includedVi: [
      'Xe riêng khứ hồi (4, 7, 9 hoặc 16 chỗ)',
      'Tài xế chờ trong lúc bạn tham quan phố cổ buổi tối',
      'Xăng xe, phí gửi xe, cầu đường và nước suối',
      'Gợi ý quán ăn địa phương và giờ ngắm hoàng hôn đẹp',
    ],
    excluded: [
      'Cam Thanh basket boat ticket & Hoi An Ancient Town pass',
      'Lantern boat ride & dinner expenses',
      'Personal shopping and optional gratuities',
    ],
    excludedVi: [
      'Vé thuyền thúng Cẩm Thanh & vé tham quan phố cổ Hội An',
      'Thuyền thả hoa đăng và chi phí ăn tối',
      'Mua sắm cá nhân và tiền tip tùy tâm',
    ],
    hue: 'from-amber to-amber-soft',
  },
  {
    id: 'combo',
    name: 'Da Nang – Hoi An – Hue Combo',
    nameVi: 'Combo Đà Nẵng – Hội An – Huế',
    category: 'Central Regions',
    priceNote: 'Custom quote based on number of days, hotel tier, vehicle (4–7–9–16 seats), and English-speaking guide.',
    priceNoteVi: 'Báo giá riêng theo số ngày, loại khách sạn, loại xe (4–7–9–16 chỗ) và nhu cầu HDV tiếng Anh.',
    duration: '3–5 days',
    durationVi: '3–5 ngày',
    pickup: 'Airport greeting on arrival in Da Nang or Hue, plus hotel transfers throughout the journey.',
    pickupVi: 'Đón tại sân bay Đà Nẵng hoặc Huế và trung chuyển khách sạn xuyên suốt hành trình.',
    summary: 'A multi-day private route across Central Vietnam with the same trusted car and local driver-guide.',
    summaryVi: 'Hành trình miền Trung nhiều ngày cùng một đội xe riêng và hướng dẫn viên địa phương đồng hành.',
    stops: [
      'Da Nang',
      'Ba Na Hills',
      'Hoi An Ancient Town',
      'Hai Van Pass',
      'Hue Imperial City',
      'My Son Sanctuary (optional)',
    ],
    included: [
      'Dedicated private car (4, 7, 9, or 16 seats) for the full route',
      'Airport pickup and drop-off transfers',
      'Route planning tuned to your pace and weather',
      'Daily bottled water, fuel, tolls, and parking',
    ],
    includedVi: [
      'Xe riêng (4, 7, 9 hoặc 16 chỗ) đồng hành xuyên suốt hành trình',
      'Đưa đón sân bay chiều đến và chiều về',
      'Lên lịch trình linh hoạt theo nhịp đi và thời tiết',
      'Nước suối hằng ngày, xăng xe, cầu đường và đỗ xe',
    ],
    excluded: [
      'Accommodation (happy to recommend neighborhoods)',
      'Entrance tickets unless requested as a bundled package',
      'Meals, flights, and personal expenses',
    ],
    excludedVi: [
      'Khách sạn lưu trú (sẵn sàng gợi ý khu vực phù hợp)',
      'Vé tham quan trừ khi yêu cầu gói trọn gói',
      'Ăn uống, vé máy bay và chi tiêu cá nhân',
    ],
    hue: 'from-teal to-amber',
  },
  {
    id: 'custom',
    name: 'Customized Central Vietnam Tour',
    nameVi: 'Tour miền Trung thiết kế riêng',
    category: 'Customized',
    priceNote: 'Built to order — share your travel dates, group size, vehicle preference, and budget for a clear quote.',
    priceNoteVi: 'Thiết kế theo yêu cầu — gửi ngày đi, số khách, loại xe và ngân sách để nhận báo giá rõ ràng.',
    duration: 'Flexible — you decide',
    durationVi: 'Linh hoạt theo bạn',
    pickup: 'Anywhere in Da Nang, Hoi An, Hue, Chan May Port, or Lang Co.',
    pickupVi: 'Bất kỳ điểm nào tại Đà Nẵng, Hội An, Huế, cảng Chân Mây hoặc Lăng Cô.',
    summary: 'Tell us your dates, group size, and interests — we design a private itinerary that fits like a local friend’s plan.',
    summaryVi: 'Cho chúng tôi biết ngày đi, số khách và sở thích — chúng tôi thiết kế lịch trình riêng đúng ý bạn.',
    stops: [
      'Da Nang',
      'Hoi An',
      'Hue',
      'My Son Sanctuary',
      'Hai Van Pass',
      'Sunrise hikes & hidden food stops',
    ],
    included: [
      'Custom itinerary consultation directly with Hoang Ngo’s team',
      'Private vehicle (4, 7, 9, or 16 seats) sized for your group & luggage',
      'Optional licensed English-speaking guide',
      'Transparent written quote before you confirm',
    ],
    includedVi: [
      'Tư vấn lịch trình trực tiếp cùng đội ngũ của Hoang Ngo',
      'Xe riêng (4, 7, 9 hoặc 16 chỗ) phù hợp số khách và hành lý',
      'Tùy chọn hướng dẫn viên tiếng Anh có thẻ',
      'Báo giá bằng văn bản minh bạch trước khi chốt',
    ],
    excluded: [
      'Items not listed in your confirmed custom quote',
      'Optional activities, meals, and travel insurance',
    ],
    excludedVi: [
      'Các hạng mục không nằm trong báo giá đã xác nhận',
      'Hoạt động tùy chọn, ăn uống và bảo hiểm du lịch',
    ],
    hue: 'from-ink to-teal',
  },
]
