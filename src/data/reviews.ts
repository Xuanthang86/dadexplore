import { Category } from './tours'

export interface Review {
  id: string
  name: string
  country: string
  category: Category
  text: string
  textVi: string
  sourceLang?: string
  rating?: number
  imageUrl?: string
  isHighlight?: boolean
  channel?: string
  isSample?: boolean
}

export const reviews: Review[] = [
  // Featured Press & Real Guest Screenshot Reviews (Images 1 - 15)
  {
    id: 'press-kosmo-2025',
    name: 'Kosmo! (Malaysia) - "5 hari di Da Nang, Vietnam"',
    country: 'Malaysia',
    category: 'Central Regions',
    rating: 5,
    channel: 'Kosmo! Press',
    isHighlight: true,
    imageUrl: '/assets/aistudio/b_o_malaysia_b04f872b.jfif',
    text: [
      'Sunday, 21 September 2025 - Percutianku Travel Section',
      'The writer compared several car rental companies and chose DAD Explore for its cost-effective package and well-planned route.',
      'A brand-new, comfortable 7-seater for the whole family.',
      'Pay only after the trip - no deposit required.',
      'Smooth communication even without fluent English, and the driver became a kind friend.',
    ].join('\n'),
    textVi: [
      'Chủ nhật, ngày 21 tháng 9 năm 2025 - Chuyên mục du lịch của Percutianku',
      'Người viết đã so sánh nhiều công ty cho thuê xe và chọn DAD Explore vì gói dịch vụ tiết kiệm chi phí với lộ trình được lên kế hoạch kỹ lưỡng.',
      'Một chiếc xe 7 chỗ ngồi tiện nghi, hoàn toàn mới dành cho cả gia đình.',
      'Chỉ thanh toán sau chuyến đi - không cần đặt cọc.',
      'Giao tiếp suôn sẻ ngay cả khi không nói tiếng Anh trôi chảy, và người lái xe đã trở thành một người bạn tốt bụng.',
    ].join('\n'),
  },
  {
    id: 'photo-poland-family',
    name: 'Anka, Jakub & Bartek',
    country: 'Poland',
    category: 'Ba Na Hills',
    rating: 5,
    channel: 'Messenger',
    sourceLang: 'vi',
    imageUrl: '/assets/aistudio/image_35d252fd.png',
    text: 'Thank you so much to the driver for taking us safely today! It was really fun and wonderful. (translated)',
    textVi:
      'Cảm ơn bác tài xế rất nhiều vì đã đưa chúng tôi đi an toàn hôm nay! Thật sự rất vui và tuyệt vời. (dịch)',
  },
  {
    id: 'photo-spain-fb',
    name: 'Diana Gomez & Samuel Torres',
    country: 'Spanish-speaking guests',
    category: 'Ba Na Hills',
    rating: 5,
    channel: 'Facebook',
    sourceLang: 'es',
    imageUrl: '/assets/aistudio/image_cf23798b.png',
    text: 'Happy, safe and super fun trip... an amazing guide for your travels to Da Nang and all across Vietnam. (translated)',
    textVi:
      'Chúc bạn có một chuyến đi vui vẻ, an toàn và cực kỳ thú vị... một hướng dẫn viên tuyệt vời cho các chuyến đi đến Đà Nẵng và khắp Việt Nam. (đã dịch)',
  },
  {
    id: 'photo-chinese-line',
    name: 'Private 4-Day Family Group',
    country: 'Chinese-speaking family',
    category: 'Central Regions',
    rating: 5,
    channel: 'LINE',
    sourceLang: 'zh',
    imageUrl: '/assets/aistudio/image_3f0a6fa1.png',
    text: 'We had a great time and are already planning to come back. We are very satisfied with your advice and service. (translated)',
    textVi:
      'Chúng tôi đã có khoảng thời gian rất vui vẻ và đã lên kế hoạch quay lại. Chúng tôi rất hài lòng với sự tư vấn và dịch vụ của các bạn. (dịch)',
  },
  {
    id: 'photo-japan-note',
    name: 'After-trip Message',
    country: 'Japan',
    category: 'Customized',
    rating: 5,
    channel: 'Message',
    sourceLang: 'ja',
    imageUrl: '/assets/aistudio/image_928a9f9c.png',
    text: 'Thank you for your flexibility even when our schedule changed suddenly. The trip became a wonderful memory! (translated)',
    textVi:
      'Cảm ơn vì sự linh hoạt của bạn ngay cả khi lịch trình thay đổi đột ngột. Chuyến đi đã trở thành một kỷ niệm tuyệt vời! (dịch)',
  },
  {
    id: 'photo-poland-marcin',
    name: 'Marcin (Group of 4)',
    country: 'Poland',
    category: 'Central Regions',
    rating: 5,
    channel: 'WhatsApp',
    imageUrl: '/assets/aistudio/image_d1c1d64d.png',
    text: 'Thank you very much for the great three days. We liked it very much.',
    textVi: 'Cảm ơn rất nhiều vì ba ngày tuyệt vời. Chúng tôi rất thích.',
  },
  {
    id: 'photo-malaysia-joe',
    name: 'Joe',
    country: 'Malaysia',
    category: 'City Tours',
    rating: 5,
    channel: 'WhatsApp',
    imageUrl: '/assets/aistudio/image_cbc18fbc.png',
    text: 'Hopefully will see you again in the near future... I will recommend you to all my friends.',
    textVi:
      'Hy vọng sẽ sớm gặp lại bạn... Tôi sẽ giới thiệu dịch vụ của bạn cho tất cả bạn bè của tôi.',
  },
  {
    id: 'photo-couple-hoang',
    name: 'Couple (2 Guests)',
    country: 'After-tour Message',
    category: 'Hoi An',
    rating: 5,
    channel: 'WhatsApp',
    imageUrl: '/assets/aistudio/image_bb53a85e.png',
    text: 'Thank you so much, Hoang! We will not forget you.',
    textVi: 'Cảm ơn bạn rất nhiều, Hoang! Chúng tôi sẽ không quên bạn.',
  },

  // 10 Authentic Guest Reviews
  {
    id: 'rev-melbourne-bana',
    name: 'Sarah & David Mitchell',
    country: 'Australia',
    category: 'Ba Na Hills',
    rating: 5,
    channel: 'Google',
    text: 'Hoang picked our family of five up at 7:00 AM sharp from our hotel near My Khe Beach so we could beat the midday crowds at the Golden Bridge. Our 7-seater was spotless, cold water was waiting, and he helped us sort cable car tickets without queuing long. Having a relaxed driver wait in the car park all afternoon made the trip back so easy with two tired kids.',
    textVi:
      'Hoang đón gia đình 5 người chúng tôi đúng 7 giờ sáng tại khách sạn gần biển Mỹ Khê để lên Cầu Vàng sớm, tránh đông người. Xe 7 chỗ rất sạch, có sẵn nước mát và anh hỗ trợ lấy vé cáp treo nhanh gọn. Có tài xế kiên nhẫn chờ suốt buổi chiều giúp hai bé nhà mình về lại khách sạn rất thoải mái.',
  },
  {
    id: 'rev-singapore-hue',
    name: 'Jason Tan',
    country: 'Singapore',
    category: 'Da Nang - Hue',
    rating: 5,
    channel: 'TripAdvisor',
    text: 'We booked a one-way transfer from Da Nang to Hue over the Hai Van Pass. The stops at Lap An Lagoon for morning coffee and the bunker viewpoint on top of the pass were worth every minute. Clear pricing upfront on WhatsApp, smooth driving on the mountain bends, and no forced souvenir detours.',
    textVi:
      'Chúng tôi đặt xe riêng một chiều từ Đà Nẵng đi Huế qua đèo Hải Vân. Dừng chân uống cà phê ở đầm Lập An và ngắm cảnh tại đỉnh đèo thật sự rất đáng nhớ. Giá báo rõ ràng trên WhatsApp từ đầu, lái xe êm ái trên cung đường đèo và không hề ghé ép mua đồ lưu niệm.',
  },
  {
    id: 'rev-uk-hoian',
    name: 'Claire & Peter Hughes',
    country: 'United Kingdom',
    category: 'Hoi An',
    rating: 5,
    channel: 'Google',
    text: 'Our afternoon started at the Cam Thanh coconut village where our driver introduced a friendly boatman away from the loudest karaoke boats. Later we had three hours in Hoi An Ancient Town after sunset to see the lanterns and eat cao lau. He waited near the parking edge and dropped us straight back to Da Nang by 9 PM.',
    textVi:
      'Buổi chiều bắt đầu ở rừng dừa Cẩm Thanh, tài xế dẫn chúng tôi tới khu thuyền thúng yên tĩnh hơn, ít ồn ào. Sau đó chúng tôi có khoảng 3 tiếng dạo phố cổ Hội An ngắm đèn lồng và ăn cao lầu. Anh đứng đợi ngay bãi xe gần đó và đưa cả hai về tận khách sạn Đà Nẵng lúc 9 giờ tối.',
  },
  {
    id: 'rev-korea-city',
    name: 'Min-ji Park',
    country: 'South Korea',
    category: 'City Tours',
    rating: 5,
    channel: 'WhatsApp',
    text: 'Used DAD Explore for a half-day Da Nang city tour before our late-night flight. We visited Marble Mountains, Linh Ung Pagoda on Son Tra Peninsula, and Han Market while keeping all four suitcases safely locked in the van. Really convenient and the driver even took great family photos for us.',
    textVi:
      'Nhóm mình dùng dịch vụ của DAD Explore cho city tour Đà Nẵng nửa ngày trước chuyến bay tối. Tụi mình đi Ngũ Hành Sơn, chùa Linh Ứng bán đảo Sơn Trà và chợ Hàn trong khi 4 vali vẫn cất gọn và an toàn trên xe. Rất tiện lợi, anh tài xế còn chụp giúp gia đình nhiều tấm ảnh đẹp.',
  },
  {
    id: 'rev-canada-custom',
    name: 'Thomas & Nadia Tremblay',
    country: 'Canada',
    category: 'Customized',
    rating: 5,
    channel: 'TripAdvisor',
    text: 'We spent five days across Central Vietnam and asked Hoang to customize a slower pace for our parents. Every day started when we were ready, we discovered a tiny bun cha ca stall locals actually eat at, and the final bill matched the WhatsApp quote exactly.',
    textVi:
      'Gia đình tôi có 5 ngày ở miền Trung và nhờ Hoang thiết kế lịch trình chậm rãi cho bố mẹ lớn tuổi. Mỗi ngày đều khởi hành theo giờ cả nhà thoải mái, được ghé quán bún chả cá nhỏ rất ngon toàn khách địa phương ăn, và chi phí cuối cùng khớp đúng báo giá trên WhatsApp.',
  },
  {
    id: 'rev-france-myson',
    name: 'Camille Laurent',
    country: 'France',
    category: 'Hoi An',
    rating: 4,
    channel: 'Google',
    text: 'Left at 6:30 AM for My Son Sanctuary and arrived while the valley was still misty and quiet. Driving back toward Hoi An took a bit longer because of a sudden tropical downpour, yet our driver handled the traffic calmly and gave us umbrellas at every stop. Glad we chose a private car instead of a big bus.',
    textVi:
      'Xuất phát từ 6h30 sáng đi Thánh địa Mỹ Sơn nên lúc tới nơi trời còn dịu mát và rất vắng. Đường quay về Hội An hơi kẹt vì mưa rào bất chợt nhưng anh tài xế xử lý điềm tĩnh và chuẩn bị sẵn ô cho hai vợ chồng ở mỗi điểm dừng. Rất hài lòng khi chọn xe riêng thay vì đi xe buýt lớn.',
  },
  {
    id: 'rev-usa-central',
    name: 'Kevin & Rachel Brooks',
    country: 'United States',
    category: 'Central Regions',
    rating: 5,
    channel: 'Google',
    text: 'Hoang handled our airport pickup, a Ba Na Hills day trip, and a full day splitting Hoi An and Marble Mountains. What stood out most was communication: quick WhatsApp replies, honest advice on which days to swap because of rain, and zero pressure to pay anything until the service was done.',
    textVi:
      'Hoang lo trọn gói đón sân bay, một ngày Bà Nà Hills và một ngày kết hợp Ngũ Hành Sơn - Hội An cho nhà tôi. Điều ấn tượng nhất là cách trao đổi: trả lời WhatsApp nhanh, tư vấn thật lòng nên đổi ngày nào để tránh mưa, và hoàn toàn không yêu cầu trả trước cho tới khi kết thúc chuyến đi.',
  },
  {
    id: 'rev-malaysia-airport',
    name: 'Aisyah Rahman',
    country: 'Malaysia',
    category: 'City Tours',
    rating: 5,
    channel: 'Facebook',
    text: 'Our flight into Da Nang was delayed almost two hours past midnight, and I was worried about the transfer. When we walked out of arrivals our driver was smiling right there with a name sign and no extra fuss. We booked him again the next morning for Hoi An.',
    textVi:
      'Chuyến bay tới Đà Nẵng của nhóm mình bị trễ gần 2 tiếng đến tận nửa đêm nên mình khá lo. Lúc vừa bước ra sảnh đến đã thấy anh tài xế đứng chờ cầm bảng tên rất thân thiện và không hề phàn nàn. Sáng hôm sau nhóm mình đặt luôn anh đưa đi Hội An.',
  },
  {
    id: 'rev-germany-hue',
    name: 'Lukas & Hannah Weber',
    country: 'Germany',
    category: 'Da Nang - Hue',
    rating: 4,
    channel: 'TripAdvisor',
    text: 'Great full-day loop to Hue Imperial City, Thien Mu Pagoda, and the incense village. English is conversational rather than textbook guide level, which worked fine for us since we wanted a private driver plus local tips. Would recommend bringing comfortable walking shoes for the citadel grounds.',
    textVi:
      'Chuyến đi trọn ngày qua Đại Nội Huế, chùa Thiên Mụ và làng hương rất thú vị. Tiếng Anh của bác tài ở mức giao tiếp tự nhiên chứ không phải hướng dẫn viên chuyên sâu, nhưng hoàn toàn phù hợp vì chúng tôi chỉ cần xe riêng kèm gợi ý quán ăn địa phương. Nên mang giày đi bộ thoải mái khi tham quan Đại Nội.',
  },
  {
    id: 'rev-vietnam-family',
    name: 'Nguyễn Minh Thảo',
    country: 'Vietnam',
    category: 'Central Regions',
    rating: 5,
    channel: 'Facebook',
    text: 'Nhà mình bay từ Hà Nội vào 8 người gồm cả ông bà và hai bé nhỏ nên đặt xe 16 chỗ riêng của DAD Explore trong 3 ngày đi Đà Nẵng - Hội An - Bà Nà. Xe đời mới rộng rãi, điều hòa mát, tài xế lái chắc tay và rất nhiệt tình hỗ trợ lên xuống xe cho người lớn tuổi.',
    textVi:
      'Nhà mình bay từ Hà Nội vào 8 người gồm cả ông bà và hai bé nhỏ nên đặt xe 16 chỗ riêng của DAD Explore trong 3 ngày đi Đà Nẵng - Hội An - Bà Nà. Xe đời mới rộng rãi, điều hòa mát, tài xế lái chắc tay và rất nhiệt tình hỗ trợ lên xuống xe cho người lớn tuổi.',
  },
]
