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
  {
    id: 'my-son',
    slug: 'my-son-sanctuary',
    nameEn: 'My Son Sanctuary',
    nameVi: 'Thánh địa Mỹ Sơn',
    subtitleEn: 'Ancient Champa brick temples nestled in a misty jungle valley',
    subtitleVi: 'Quần thể đền tháp Chăm Pa cổ kính giữa thung lũng xanh',
    descriptionEn:
      'A UNESCO World Heritage valley about one hour southwest of Da Nang and Hoi An, My Son Sanctuary preserves centuries-old red-brick Hindu temples built by the Champa Kingdom, framed by quiet mountain ridges and traditional Apsara performances.',
    descriptionVi:
      'Di sản Văn hóa Thế giới UNESCO cách Đà Nẵng và Hội An khoảng 1 giờ di chuyển, Thánh địa Mỹ Sơn lưu giữ quần thể đền tháp gạch đỏ cổ kính của vương quốc Chăm Pa giữa thung lũng núi non yên bình cùng tiết mục múa Apsara truyền thống.',
    highlights: ['UNESCO Champa Towers', 'Morning Mist Valley', 'Apsara Dance Show', 'Ancient Brick Carvings', 'Thu Bon River Countryside'],
    image: '/images/marble-mountains.webp',
    imageAlt: 'Ancient stone and brick heritage sanctuary in Central Vietnam',
    imageAltVi: 'Thánh địa Mỹ Sơn - di sản văn hóa cổ kính tại miền Trung Việt Nam',
    relatedTourSlug: 'my-son-sanctuary-tour',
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
  // Real guest moments (Images 16 - 27)
  { id: 'guest-1', src: '/assets/aistudio/image_4f5e2a63.png', altEn: 'Couple smiling with Hoang at Golden Bridge, Ba Na Hills', altVi: 'Cặp đôi chụp ảnh kỷ niệm cùng Hoang tại Cầu Vàng, Bà Nà Hills', captionEn: 'Golden Bridge, Ba Na Hills', captionVi: 'Cầu Vàng, Bà Nà Hills', region: 'Ba Na Hills' },
  { id: 'guest-2', src: '/assets/aistudio/image_3cd7285e.png', altEn: 'Group of friends with Hoang at Sun World Ba Na Hills gate', altVi: 'Nhóm bạn chụp ảnh cùng Hoang tại cổng Sun World Bà Nà Hills', captionEn: 'Sun World Ba Na Hills Gate', captionVi: 'Cổng Sun World Bà Nà Hills', region: 'Ba Na Hills' },
  { id: 'guest-3', src: '/assets/aistudio/image_fe636959.png', altEn: 'Family enjoying the panoramic view at Linh Ung Pagoda, Son Tra', altVi: 'Gia đình ngắm toàn cảnh vịnh Đà Nẵng từ chùa Linh Ứng Sơn Trà', captionEn: 'Linh Ung Pagoda & Son Tra Bay', captionVi: 'Chùa Linh Ứng & Vịnh Đà Nẵng', region: 'Da Nang' },
  { id: 'guest-4', src: '/assets/aistudio/image_31eb2d76.png', altEn: 'Family posing together at Sun World Ba Na Hills courtyard', altVi: 'Gia đình chụp ảnh kỷ niệm tại Sun World Bà Nà Hills', captionEn: 'Family Day at Ba Na Hills', captionVi: 'Ngày vui gia đình tại Bà Nà Hills', region: 'Ba Na Hills' },
  { id: 'guest-5', src: '/assets/aistudio/image_1728e703.png', altEn: 'Large family group at Sun World Ba Na Hills Festival Square', altVi: 'Gia đình đông người tại quảng trường Sun World Bà Nà Hills', captionEn: 'Ba Na Hills Festival Square', captionVi: 'Quảng trường lễ hội Bà Nà Hills', region: 'Ba Na Hills' },
  { id: 'guest-6', src: '/assets/aistudio/image_54fd45f8.png', altEn: 'Family airport pickup and drop-off at Da Nang Airport (DAD)', altVi: 'Gia đình sử dụng dịch vụ đưa đón sân bay Đà Nẵng (DAD)', captionEn: 'Da Nang Airport (DAD) Pickup & Drop-off', captionVi: 'Đưa đón sân bay Đà Nẵng (DAD)', region: 'Fleet' },
  { id: 'guest-7', src: '/assets/aistudio/image_ffc2c4a8.png', altEn: 'Couple with Hoang inside a colorful Hoi An lantern shop', altVi: 'Cặp đôi cùng Hoang tại tiệm đèn lồng rực rỡ ở Hội An', captionEn: 'Lantern Corner, Hoi An Ancient Town', captionVi: 'Góc đèn lồng phố cổ Hội An', region: 'Hoi An' },
  { id: 'guest-8', src: '/assets/aistudio/image_5a83a44d.png', altEn: 'Guests riding basket boats in Cam Thanh Coconut Village, Hoi An', altVi: 'Du khách trải nghiệm thuyền thúng tại rừng dừa Cẩm Thanh, Hội An', captionEn: 'Basket Boat Ride, Cam Thanh Coconut Village', captionVi: 'Thuyền thúng rừng dừa Cẩm Thanh', region: 'Hoi An' },
  { id: 'guest-9', src: '/assets/aistudio/image_d0c39346.png', altEn: 'Group of five friends waving at Golden Bridge, Ba Na Hills', altVi: 'Nhóm bạn 5 người rạng rỡ tại Cầu Vàng, Bà Nà Hills', captionEn: 'Friends at Golden Bridge, Ba Na Hills', captionVi: 'Nhóm bạn tại Cầu Vàng, Bà Nà Hills', region: 'Ba Na Hills' },
  { id: 'guest-10', src: '/assets/aistudio/image_5bd40df9.png', altEn: 'Family with Hoang at the scenic Hai Van Pass viewpoint', altVi: 'Gia đình chụp ảnh cùng Hoang tại điểm ngắm cảnh đèo Hải Vân', captionEn: 'Hai Van Pass Viewpoint, Da Nang - Hue', captionVi: 'Đỉnh đèo Hải Vân, Đà Nẵng - Huế', region: 'Hue' },
  { id: 'guest-11', src: '/assets/aistudio/image_bd4d3f7e.png', altEn: 'Two smiling guests wearing conical hats on a Cam Thanh basket boat', altVi: 'Hai du khách đội nón lá trên thuyền thúng tại rừng dừa Cẩm Thanh', captionEn: 'Cam Thanh Coconut Forest Memories', captionVi: 'Kỷ niệm tại rừng dừa Cẩm Thanh', region: 'Hoi An' },
  { id: 'guest-12', src: '/assets/aistudio/image_2edee474.png', altEn: 'Guest and Hoang in Hoi An Ancient Town beneath glowing lanterns', altVi: 'Du khách và Hoang dạo phố cổ Hội An dưới ánh đèn lồng', captionEn: 'Evening Stroll in Hoi An Ancient Town', captionVi: 'Dạo tối phố cổ Hội An', region: 'Hoi An' },

  // Destination highlights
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
