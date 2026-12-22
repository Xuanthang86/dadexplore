-- Migration 0009: Remove placeholder sample reviews & legacy duplicate Kosmo row, and seed the 18 real homepage reviews.
-- Idempotent: uses INSERT OR IGNORE so existing customized reviews with the same ID are preserved.

DELETE FROM reviews
WHERE is_sample = 1
   OR id LIKE 'sample-%';

DELETE FROM reviews
WHERE id NOT LIKE 'press-kosmo%'
  AND (
    image_url LIKE '%ccd0fbc7%'
    OR image_url LIKE '%b_o_malaysia%'
    OR (
      is_highlight = 1
      AND (LOWER(name) = 'gia đình' OR LOWER(name) = 'gia dinh')
      AND LOWER(country) LIKE '%malaysia%'
      AND category = 'City Tours'
    )
  );

INSERT OR IGNORE INTO reviews (id, name, country, category, text_en, text_vi, is_sample, published, rating, image_url, is_highlight, channel, source_lang) VALUES
  (
    'press-kosmo-2025',
    'Kosmo! (Malaysia) - "5 hari di Da Nang, Vietnam"',
    'Malaysia',
    'Central Regions',
    'Sunday, 21 September 2025 - Percutianku Travel Section
The writer compared several car rental companies and chose DAD Explore for its cost-effective package and well-planned route.
A brand-new, comfortable 7-seater for the whole family.
Pay only after the trip - no deposit required.
Smooth communication even without fluent English, and the driver became a kind friend.',
    'Chủ nhật, ngày 21 tháng 9 năm 2025 - Chuyên mục du lịch của Percutianku
Người viết đã so sánh nhiều công ty cho thuê xe và chọn DAD Explore vì gói dịch vụ tiết kiệm chi phí với lộ trình được lên kế hoạch kỹ lưỡng.
Một chiếc xe 7 chỗ ngồi tiện nghi, hoàn toàn mới dành cho cả gia đình.
Chỉ thanh toán sau chuyến đi - không cần đặt cọc.
Giao tiếp suôn sẻ ngay cả khi không nói tiếng Anh trôi chảy, và người lái xe đã trở thành một người bạn tốt bụng.',
    0, 1, 5,
    '/assets/aistudio/b_o_malaysia_b04f872b.jfif',
    1, 'Kosmo! Press', NULL
  ),
  (
    'photo-poland-family',
    'Anka, Jakub & Bartek',
    'Poland',
    'Ba Na Hills',
    'Thank you so much to the driver for taking us safely today! It was really fun and wonderful. (translated)',
    'Cảm ơn bác tài xế rất nhiều vì đã đưa chúng tôi đi an toàn hôm nay! Thật sự rất vui và tuyệt vời. (dịch)',
    0, 1, 5,
    '/assets/aistudio/image_35d252fd.png',
    0, 'Messenger', 'vi'
  ),
  (
    'photo-spain-fb',
    'Diana Gomez & Samuel Torres',
    'Spanish-speaking guests',
    'Ba Na Hills',
    'Happy, safe and super fun trip... an amazing guide for your travels to Da Nang and all across Vietnam. (translated)',
    'Chúc bạn có một chuyến đi vui vẻ, an toàn và cực kỳ thú vị... một hướng dẫn viên tuyệt vời cho các chuyến đi đến Đà Nẵng và khắp Việt Nam. (đã dịch)',
    0, 1, 5,
    '/assets/aistudio/image_cf23798b.png',
    0, 'Facebook', 'es'
  ),
  (
    'photo-chinese-line',
    'Private 4-Day Family Group',
    'Chinese-speaking family',
    'Central Regions',
    'We had a great time and are already planning to come back. We are very satisfied with your advice and service. (translated)',
    'Chúng tôi đã có khoảng thời gian rất vui vẻ và đã lên kế hoạch quay lại. Chúng tôi rất hài lòng với sự tư vấn và dịch vụ của các bạn. (dịch)',
    0, 1, 5,
    '/assets/aistudio/image_3f0a6fa1.png',
    0, 'LINE', 'zh'
  ),
  (
    'photo-japan-note',
    'After-trip Message',
    'Japan',
    'Customized',
    'Thank you for your flexibility even when our schedule changed suddenly. The trip became a wonderful memory! (translated)',
    'Cảm ơn vì sự linh hoạt của bạn ngay cả khi lịch trình thay đổi đột ngột. Chuyến đi đã trở thành một kỷ niệm tuyệt vời! (dịch)',
    0, 1, 5,
    '/assets/aistudio/image_928a9f9c.png',
    0, 'Message', 'ja'
  ),
  (
    'photo-poland-marcin',
    'Marcin (Group of 4)',
    'Poland',
    'Central Regions',
    'Thank you very much for the great three days. We liked it very much.',
    'Cảm ơn rất nhiều vì ba ngày tuyệt vời. Chúng tôi rất thích.',
    0, 1, 5,
    '/assets/aistudio/image_d1c1d64d.png',
    0, 'WhatsApp', NULL
  ),
  (
    'photo-malaysia-joe',
    'Joe',
    'Malaysia',
    'City Tours',
    'Hopefully will see you again in the near future... I will recommend you to all my friends.',
    'Hy vọng sẽ sớm gặp lại bạn... Tôi sẽ giới thiệu dịch vụ của bạn cho tất cả bạn bè của tôi.',
    0, 1, 5,
    '/assets/aistudio/image_cbc18fbc.png',
    0, 'WhatsApp', NULL
  ),
  (
    'photo-couple-hoang',
    'Couple (2 Guests)',
    'After-tour Message',
    'Hoi An',
    'Thank you so much, Hoang! We will not forget you.',
    'Cảm ơn bạn rất nhiều, Hoang! Chúng tôi sẽ không quên bạn.',
    0, 1, 5,
    '/assets/aistudio/image_bb53a85e.png',
    0, 'WhatsApp', NULL
  ),
  (
    'rev-melbourne-bana',
    'Sarah & David Mitchell',
    'Australia',
    'Ba Na Hills',
    'Hoang picked our family of five up at 7:00 AM sharp from our hotel near My Khe Beach so we could beat the midday crowds at the Golden Bridge. Our 7-seater was spotless, cold water was waiting, and he helped us sort cable car tickets without queuing long. Having a relaxed driver wait in the car park all afternoon made the trip back so easy with two tired kids.',
    'Hoang đón gia đình 5 người chúng tôi đúng 7 giờ sáng tại khách sạn gần biển Mỹ Khê để lên Cầu Vàng sớm, tránh đông người. Xe 7 chỗ rất sạch, có sẵn nước mát và anh hỗ trợ lấy vé cáp treo nhanh gọn. Có tài xế kiên nhẫn chờ suốt buổi chiều giúp hai bé nhà mình về lại khách sạn rất thoải mái.',
    0, 1, 5, NULL, 0, 'Google', NULL
  ),
  (
    'rev-singapore-hue',
    'Jason Tan',
    'Singapore',
    'Da Nang - Hue',
    'We booked a one-way transfer from Da Nang to Hue over the Hai Van Pass. The stops at Lap An Lagoon for morning coffee and the bunker viewpoint on top of the pass were worth every minute. Clear pricing upfront on WhatsApp, smooth driving on the mountain bends, and no forced souvenir detours.',
    'Chúng tôi đặt xe riêng một chiều từ Đà Nẵng đi Huế qua đèo Hải Vân. Dừng chân uống cà phê ở đầm Lập An và ngắm cảnh tại đỉnh đèo thật sự rất đáng nhớ. Giá báo rõ ràng trên WhatsApp từ đầu, lái xe êm ái trên cung đường đèo và không hề ghé ép mua đồ lưu niệm.',
    0, 1, 5, NULL, 0, 'TripAdvisor', NULL
  ),
  (
    'rev-uk-hoian',
    'Claire & Peter Hughes',
    'United Kingdom',
    'Hoi An',
    'Our afternoon started at the Cam Thanh coconut village where our driver introduced a friendly boatman away from the loudest karaoke boats. Later we had three hours in Hoi An Ancient Town after sunset to see the lanterns and eat cao lau. He waited near the parking edge and dropped us straight back to Da Nang by 9 PM.',
    'Buổi chiều bắt đầu ở rừng dừa Cẩm Thanh, tài xế dẫn chúng tôi tới khu thuyền thúng yên tĩnh hơn, ít ồn ào. Sau đó chúng tôi có khoảng 3 tiếng dạo phố cổ Hội An ngắm đèn lồng và ăn cao lầu. Anh đứng đợi ngay bãi xe gần đó và đưa cả hai về tận khách sạn Đà Nẵng lúc 9 giờ tối.',
    0, 1, 5, NULL, 0, 'Google', NULL
  ),
  (
    'rev-korea-city',
    'Min-ji Park',
    'South Korea',
    'City Tours',
    'Used DAD Explore for a half-day Da Nang city tour before our late-night flight. We visited Marble Mountains, Linh Ung Pagoda on Son Tra Peninsula, and Han Market while keeping all four suitcases safely locked in the van. Really convenient and the driver even took great family photos for us.',
    'Nhóm mình dùng dịch vụ của DAD Explore cho city tour Đà Nẵng nửa ngày trước chuyến bay tối. Tụi mình đi Ngũ Hành Sơn, chùa Linh Ứng bán đảo Sơn Trà và chợ Hàn trong khi 4 vali vẫn cất gọn và an toàn trên xe. Rất tiện lợi, anh tài xế còn chụp giúp gia đình nhiều tấm ảnh đẹp.',
    0, 1, 5, NULL, 0, 'WhatsApp', NULL
  ),
  (
    'rev-canada-custom',
    'Thomas & Nadia Tremblay',
    'Canada',
    'Customized',
    'We spent five days across Central Vietnam and asked Hoang to customize a slower pace for our parents. Every day started when we were ready, we discovered a tiny bun cha ca stall locals actually eat at, and the final bill matched the WhatsApp quote exactly.',
    'Gia đình tôi có 5 ngày ở miền Trung và nhờ Hoang thiết kế lịch trình chậm rãi cho bố mẹ lớn tuổi. Mỗi ngày đều khởi hành theo giờ cả nhà thoải mái, được ghé quán bún chả cá nhỏ rất ngon toàn khách địa phương ăn, và chi phí cuối cùng khớp đúng báo giá trên WhatsApp.',
    0, 1, 5, NULL, 0, 'TripAdvisor', NULL
  ),
  (
    'rev-france-myson',
    'Camille Laurent',
    'France',
    'Hoi An',
    'Left at 6:30 AM for My Son Sanctuary and arrived while the valley was still misty and quiet. Driving back toward Hoi An took a bit longer because of a sudden tropical downpour, yet our driver handled the traffic calmly and gave us umbrellas at every stop. Glad we chose a private car instead of a big bus.',
    'Xuất phát từ 6h30 sáng đi Thánh địa Mỹ Sơn nên lúc tới nơi trời còn dịu mát và rất vắng. Đường quay về Hội An hơi kẹt vì mưa rào bất chợt nhưng anh tài xế xử lý điềm tĩnh và chuẩn bị sẵn ô cho hai vợ chồng ở mỗi điểm dừng. Rất hài lòng khi chọn xe riêng thay vì đi xe buýt lớn.',
    0, 1, 4, NULL, 0, 'Google', NULL
  ),
  (
    'rev-usa-central',
    'Kevin & Rachel Brooks',
    'United States',
    'Central Regions',
    'Hoang handled our airport pickup, a Ba Na Hills day trip, and a full day splitting Hoi An and Marble Mountains. What stood out most was communication: quick WhatsApp replies, honest advice on which days to swap because of rain, and zero pressure to pay anything until the service was done.',
    'Hoang lo trọn gói đón sân bay, một ngày Bà Nà Hills và một ngày kết hợp Ngũ Hành Sơn - Hội An cho nhà tôi. Điều ấn tượng nhất là cách trao đổi: trả lời WhatsApp nhanh, tư vấn thật lòng nên đổi ngày nào để tránh mưa, và hoàn toàn không yêu cầu trả trước cho tới khi kết thúc chuyến đi.',
    0, 1, 5, NULL, 0, 'Google', NULL
  ),
  (
    'rev-malaysia-airport',
    'Aisyah Rahman',
    'Malaysia',
    'City Tours',
    'Our flight into Da Nang was delayed almost two hours past midnight, and I was worried about the transfer. When we walked out of arrivals our driver was smiling right there with a name sign and no extra fuss. We booked him again the next morning for Hoi An.',
    'Chuyến bay tới Đà Nẵng của nhóm mình bị trễ gần 2 tiếng đến tận nửa đêm nên mình khá lo. Lúc vừa bước ra sảnh đến đã thấy anh tài xế đứng chờ cầm bảng tên rất thân thiện và không hề phàn nàn. Sáng hôm sau nhóm mình đặt luôn anh đưa đi Hội An.',
    0, 1, 5, NULL, 0, 'Facebook', NULL
  ),
  (
    'rev-germany-hue',
    'Lukas & Hannah Weber',
    'Germany',
    'Da Nang - Hue',
    'Great full-day loop to Hue Imperial City, Thien Mu Pagoda, and the incense village. English is conversational rather than textbook guide level, which worked fine for us since we wanted a private driver plus local tips. Would recommend bringing comfortable walking shoes for the citadel grounds.',
    'Chuyến đi trọn ngày qua Đại Nội Huế, chùa Thiên Mụ và làng hương rất thú vị. Tiếng Anh của bác tài ở mức giao tiếp tự nhiên chứ không phải hướng dẫn viên chuyên sâu, nhưng hoàn toàn phù hợp vì chúng tôi chỉ cần xe riêng kèm gợi ý quán ăn địa phương. Nên mang giày đi bộ thoải mái khi tham quan Đại Nội.',
    0, 1, 4, NULL, 0, 'TripAdvisor', NULL
  ),
  (
    'rev-vietnam-family',
    'Nguyễn Minh Thảo',
    'Vietnam',
    'Central Regions',
    'Nhà mình bay từ Hà Nội vào 8 người gồm cả ông bà và hai bé nhỏ nên đặt xe 16 chỗ riêng của DAD Explore trong 3 ngày đi Đà Nẵng - Hội An - Bà Nà. Xe đời mới rộng rãi, điều hòa mát, tài xế lái chắc tay và rất nhiệt tình hỗ trợ lên xuống xe cho người lớn tuổi.',
    'Nhà mình bay từ Hà Nội vào 8 người gồm cả ông bà và hai bé nhỏ nên đặt xe 16 chỗ riêng của DAD Explore trong 3 ngày đi Đà Nẵng - Hội An - Bà Nà. Xe đời mới rộng rãi, điều hòa mát, tài xế lái chắc tay và rất nhiệt tình hỗ trợ lên xuống xe cho người lớn tuổi.',
    0, 1, 5, NULL, 0, 'Facebook', 'vi'
  );
