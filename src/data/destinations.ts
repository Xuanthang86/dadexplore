export interface DestinationRegion {
  id: string
  slug: string
  nameEn: string
  nameVi: string
  subtitleEn: string
  subtitleVi: string
  descriptionEn: string
  descriptionVi: string
  highlights: string[]
  image: string
  imageAlt: string
  imageAltVi: string
  relatedTourSlug: string
}

export const destinations: DestinationRegion[] = [
  {
    id: 'da-nang',
    slug: 'da-nang',
    nameEn: 'Da Nang',
    nameVi: 'Đà Nẵng',
    subtitleEn: 'Our hometown of beaches, bridges & marble peaks',
    subtitleVi: 'Quê hương biển xanh, những cây cầu và Ngũ Hành Sơn',
    descriptionEn:
      'Known internationally by airport code DAD, Da Nang is where Hoang Ngo grew up - blending calm sandy mornings at My Khe Beach, limestone caves at Marble Mountains, Han Market life, and riverfront evenings.',
    descriptionVi:
      'Mang mã sân bay quốc tế DAD, Đà Nẵng là nơi Hoang Ngo lớn lên - nơi giao hòa giữa bãi biển Mỹ Khê, hang động Ngũ Hành Sơn, nét mộc mạc của Chợ Hàn và những buổi tối ven sông Hàn.',
    highlights: ['Marble Mountains', 'Linh Ung Pagoda', 'My Khe Beach', 'Dragon Bridge', 'Han Market', 'Da Nang Cathedral'],
    image: '/images/danang-city.webp',
    imageAlt: 'Dragon Bridge and Han River in Da Nang at sunset',
    imageAltVi: 'Cầu Rồng và sông Hàn Đà Nẵng lúc hoàng hôn',
    relatedTourSlug: 'da-nang-city-tour',
  },
  {
    id: 'ba-na-hills',
    slug: 'ba-na-hills',
    nameEn: 'Ba Na Hills',
    nameVi: 'Bà Nà Hills',
    subtitleEn: 'Golden Bridge & cool mountain air above the clouds',
    subtitleVi: 'Cầu Vàng và khí hậu mát lành trên tầng mây',
    descriptionEn:
      'Perched high in the Truong Son mountains west of Da Nang, Ba Na Hills pairs the iconic Golden Bridge with flower gardens, Debay Wine Cellar, French Village cobblestones, Fantasy Park, and Luna Castle.',
    descriptionVi:
      'Nằm trên đỉnh núi phía tây Đà Nẵng, Bà Nà Hills quy tụ Cầu Vàng nổi tiếng, vườn hoa Le Jardin, hầm rượu Debay, Làng Pháp, Fantasy Park và Lâu đài Mặt Trăng.',
    highlights: ['Golden Bridge', 'Le Jardin Flower Garden', 'Debay Wine Cellar', 'French Village', 'Fantasy Park', 'Luna Castle'],
    image: '/images/bana-hills.webp',
    imageAlt: 'Golden Bridge at Ba Na Hills in misty light',
    imageAltVi: 'Cầu Vàng tại Bà Nà Hills trong màn sương',
    relatedTourSlug: 'ba-na-hills-day-tour',
  },
  {
    id: 'hoi-an',
    slug: 'hoi-an',
    nameEn: 'Hoi An',
    nameVi: 'Hội An',
    subtitleEn: 'Ancient heritage houses, coconut boats & silk lanterns',
    subtitleVi: 'Phố cổ di sản, thuyền thúng và đèn lồng rực rỡ',
    descriptionEn:
      'Just 45 minutes south of Da Nang, Hoi An slows time down with basket boat rides through Cam Thanh Coconut Village, An Bang Beach breezes, yellow-walled shophouses, and lantern-lit nights along the river.',
    descriptionVi:
      'Chỉ cách Đà Nẵng 45 phút, Hội An chậm rãi hơn với rừng dừa Cẩm Thanh, biển An Bàng, dãy nhà cổ tường vàng, Chùa Cầu và phố đèn lồng soi bóng sông Hoài.',
    highlights: ['Cam Thanh Coconut Village', 'An Bang Beach', 'Japanese Covered Bridge', 'Fujian Assembly Hall', 'Tan Ky Old House', 'Hoi An Lantern River'],
    image: '/images/hoian-town.webp',
    imageAlt: 'Hoi An Ancient Town glowing with lanterns at dusk',
    imageAltVi: 'Phố cổ Hội An rực rỡ đèn lồng lúc chạng vạng',
    relatedTourSlug: 'hoi-an-ancient-town-tour',
  },
  {
    id: 'hue',
    slug: 'hue',
    nameEn: 'Hue & Hai Van Pass',
    nameVi: 'Huế & Đèo Hải Vân',
    subtitleEn: 'Coastal mountain road leading to Vietnam’s royal past',
    subtitleVi: 'Cung đèo ven biển dẫn về cố đô trầm mặc',
    descriptionEn:
      'Cross the legendary Hai Van Pass overlooking Lap An Lagoon to reach Hue’s Imperial City, riverside Thien Mu Pagoda, vibrant Thuy Xuan Incense Village, and the ornate Khai Dinh Tomb.',
    descriptionVi:
      'Vượt đèo Hải Vân ngắm đầm Lập An thơ mộng để đến với Đại Nội Huế, chùa Thiên Mụ bên sông Hương, làng hương Thủy Xuân rực rỡ và lăng Khải Định uy nghi.',
    highlights: ['Hai Van Pass', 'Lap An Lagoon', 'Hue Imperial City', 'Thien Mu Pagoda', 'Thuy Xuan Incense Village', 'Khai Dinh Tomb'],
    image: '/images/hue-haivan.webp',
    imageAlt: 'Hai Van Pass coastal road overlooking sea and Lap An Lagoon',
    imageAltVi: 'Cung đường đèo Hải Vân nhìn xuống biển và đầm Lập An',
    relatedTourSlug: 'da-nang-hue-hai-van-pass',
  },
]

export interface GalleryItem {
  id: string
  src: string
  altEn: string
  altVi: string
  captionEn: string
  captionVi: string
  region: 'Da Nang' | 'Ba Na Hills' | 'Hoi An' | 'Hue' | 'Fleet'
}

export const galleryItems: GalleryItem[] = [
  { id: 'g1', src: '/images/danang-city.webp', altEn: 'Dragon Bridge Da Nang at sunset', altVi: 'Cầu Rồng Đà Nẵng lúc hoàng hôn', captionEn: 'Dragon Bridge & Han River, Da Nang', captionVi: 'Cầu Rồng & Sông Hàn, Đà Nẵng', region: 'Da Nang' },
  { id: 'g2', src: '/images/marble-mountains.webp', altEn: 'Sunlight inside Marble Mountains cave pagoda', altVi: 'Ánh nắng trong hang động chùa Ngũ Hành Sơn', captionEn: 'Marble Mountains Cave Sanctuary', captionVi: 'Hang động chùa Ngũ Hành Sơn', region: 'Da Nang' },
  { id: 'g3', src: '/images/hero-danang.webp', altEn: 'My Khe Beach and Lady Buddha Linh Ung Pagoda', altVi: 'Biển Mỹ Khê và tượng Phật Bà chùa Linh Ứng', captionEn: 'My Khe Beach & Linh Ung Pagoda', captionVi: 'Biển Mỹ Khê & Chùa Linh Ứng', region: 'Da Nang' },
  { id: 'g4', src: '/images/bana-hills.webp', altEn: 'Golden Bridge at Ba Na Hills', altVi: 'Cầu Vàng tại Bà Nà Hills', captionEn: 'Golden Bridge, Ba Na Hills', captionVi: 'Cầu Vàng, Bà Nà Hills', region: 'Ba Na Hills' },
  { id: 'g5', src: '/images/french-village.webp', altEn: 'French Village square in mist', altVi: 'Quảng trường Làng Pháp trong sương', captionEn: 'French Village & Castle Spires', captionVi: 'Làng Pháp mù sương', region: 'Ba Na Hills' },
  { id: 'g6', src: '/images/hue-haivan.webp', altEn: 'Hai Van Pass winding road and Lap An Lagoon', altVi: 'Đèo Hải Vân uốn lượn và đầm Lập An', captionEn: 'Hai Van Pass & Lap An Lagoon', captionVi: 'Đèo Hải Vân & Đầm Lập An', region: 'Hue' },
  { id: 'g7', src: '/images/central-hue.webp', altEn: 'Hue Imperial City gate and lotus moat', altVi: 'Cổng Đại Nội Huế bên hồ sen', captionEn: 'Hue Imperial City', captionVi: 'Đại Nội Huế', region: 'Hue' },
  { id: 'g8', src: '/images/incense-village.webp', altEn: 'Thuy Xuan Incense Village colorful bundles', altVi: 'Làng hương Thủy Xuân rực rỡ sắc màu', captionEn: 'Thuy Xuan Incense Village', captionVi: 'Làng hương Thủy Xuân', region: 'Hue' },
  { id: 'g9', src: '/images/hoian-town.webp', altEn: 'Hoi An Lantern River at dusk', altVi: 'Sông Hoài rực rỡ đèn lồng Hội An', captionEn: 'Hoi An Lantern River', captionVi: 'Phố đèn lồng sông Hoài, Hội An', region: 'Hoi An' },
  { id: 'g10', src: '/images/cam-thanh.webp', altEn: 'Cam Thanh Coconut Village basket boats', altVi: 'Thuyền thúng rừng dừa Cẩm Thanh', captionEn: 'Cam Thanh Coconut Village', captionVi: 'Rừng dừa Cẩm Thanh', region: 'Hoi An' },
  { id: 'g11', src: '/images/custom-sunrise.webp', altEn: 'Sunrise coastal road on Son Tra Peninsula', altVi: 'Đường biển đón bình minh bán đảo Sơn Trà', captionEn: 'Sunrise on Son Tra Peninsula', captionVi: 'Bình minh bán đảo Sơn Trà', region: 'Da Nang' },
  { id: 'g12', src: '/images/fleet-cars.webp', altEn: 'Private white van and SUV by My Khe Beach', altVi: 'Xe du lịch riêng ven biển Mỹ Khê', captionEn: 'Private Fleet (4-7-9-16 seats)', captionVi: 'Đội xe riêng (4-7-9-16 chỗ)', region: 'Fleet' },
]
