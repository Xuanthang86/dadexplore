export interface FaqItem {
  id: string
  topic: string
  qEn: string
  qVi: string
  aEn: string
  aVi: string
}

export const faqs: FaqItem[] = [
  {
    id: 'faq-cancellation',
    topic: 'Cancellation',
    qEn: 'What is your cancellation and schedule change policy?',
    qVi: 'Chính sách hủy chuyến và thay đổi lịch trình như thế nào?',
    aEn: 'Because all trips are private, we handle adjustments flexibly. Please contact us at least 24 hours before departure for route changes or cancellations. Prepaid third-party tickets already issued (such as Ba Na Hills cable car tickets) follow the operator’s official refund terms.',
    aVi: 'Vì là tour xe riêng nên chúng tôi hỗ trợ thay đổi rất linh hoạt. Vui lòng báo trước ít nhất 24 giờ để đổi lịch hoặc hủy. Vé bên thứ ba đã xuất trước (như cáp treo Bà Nà Hills) tuân theo chính sách của khu du lịch.',
  },
  {
    id: 'faq-payment',
    topic: 'Payment',
    qEn: 'How do payment and deposits work?',
    qVi: 'Hình thức thanh toán và đặt cọc như thế nào?',
    aEn: 'Exact payment methods and whether a deposit is needed are confirmed in your written quote before booking. For trips requiring prepaid tickets (like Ba Na Hills) or peak holiday vehicles, a small deposit may be requested; standard private car rides are often settled on the day of service.',
    aVi: 'Phương thức thanh toán và việc đặt cọc sẽ được xác nhận rõ ràng trong báo giá trước khi chốt tour. Với chuyến cần mua trước vé (như Bà Nà Hills) hoặc mùa cao điểm, có thể cần đặt cọc một phần; các chuyến xe thông thường có thể thanh toán trực tiếp khi sử dụng dịch vụ.',
  },
  {
    id: 'faq-pricing',
    topic: 'Pricing',
    qEn: 'Why do some services show a starting price while others say "Contact"?',
    qVi: 'Vì sao một số dịch vụ có giá cụ thể (hoặc giá gốc/giá giảm) còn một số ghi "Liên hệ"?',
    aEn: 'Popular single-day routes show transparent starting prices (and promotional discounts whenever active). Multi-day combos, private car transfers across variable distances, and custom itineraries depend heavily on dates, vehicle size, and group preferences, so we mark them "Contact" and send an honest itemized quote.',
    aVi: 'Các tuyến phổ biến trong ngày có mức giá khởi điểm minh bạch (kèm giá gốc/giá giảm khi có ưu đãi). Các gói combo nhiều ngày, thuê xe theo quãng đường riêng và lịch trình tùy chỉnh phụ thuộc vào ngày đi, loại xe và nhu cầu đoàn nên được để "Liên hệ" để báo giá chính xác.',
  },
  {
    id: 'faq-children',
    topic: 'Children',
    qEn: 'Are tours suitable for young children or seniors?',
    qVi: 'Tour có phù hợp cho gia đình có trẻ nhỏ hoặc người lớn tuổi không?',
    aEn: 'Absolutely. As a family-run business, we adjust walking pace, restroom breaks, and pickup timing naturally. Child seats are available on request (please mention in your booking notes), and attraction child tickets depend on height rules set by each venue.',
    aVi: 'Rất phù hợp. Là đội ngũ gia đình, chúng tôi luôn điều chỉnh nhịp độ tham quan và giờ nghỉ hợp lý. Có thể bố trí ghế trẻ em khi báo trước, và vé trẻ em tại điểm tham quan tính theo quy định chiều cao từng nơi.',
  },
  {
    id: 'faq-included',
    topic: 'Included',
    qEn: 'What is normally included in a private tour or car booking?',
    qVi: 'Giá tour/xe riêng thường đã bao gồm những gì?',
    aEn: 'Every booking includes a private air-conditioned vehicle (4, 7, 9, or 16 seats), experienced local driver, fuel, road tolls, parking fees, and bottled water. Entrance tickets (included on Ba Na Hills) and English-speaking tour guides are clearly itemized in each tour and quotation.',
    aVi: 'Mỗi chuyến đi đều gồm xe riêng máy lạnh (4, 7, 9 hoặc 16 chỗ), tài xế địa phương, xăng xe, phí cầu đường, đỗ xe và nước suối. Vé tham quan (như đã bao gồm trên tuyến Bà Nà Hills) và HDV tiếng Anh được ghi rõ ràng trong từng báo giá.',
  },
  {
    id: 'faq-halal',
    topic: 'Halal Food',
    qEn: 'Can you help us find Halal or vegetarian meals along the route?',
    qVi: 'DAD Explore có hỗ trợ tìm quán ăn Halal hoặc đồ chay không?',
    aEn: 'Yes. Da Nang and Hoi An have reliable Halal-certified, Muslim-friendly, and vegetarian restaurants. Mention your dietary preferences in the booking notes and we will plan convenient lunch or dinner stops along your route.',
    aVi: 'Có. Đà Nẵng và Hội An có nhiều quán ăn đạt chuẩn Halal và nhà hàng chay uy tín. Bạn chỉ cần ghi chú yêu cầu ăn uống khi đặt tour để tài xế bố trí điểm dừng thuận tiện.',
  },
  {
    id: 'faq-pickup',
    topic: 'Pickup',
    qEn: 'Where do you pick up and drop off guests?',
    qVi: 'Điểm đón và trả khách ở những khu vực nào?',
    aEn: 'We offer door-to-door pickup and drop-off at hotels, resorts, private villas, Da Nang International Airport (DAD), train stations, and Chan May Port across Da Nang, Hoi An, and Hue.',
    aVi: 'Chúng tôi đón trả tận nơi tại khách sạn, resort, villa, sân bay quốc tế Đà Nẵng (DAD), ga tàu và cảng Chân Mây thuộc Đà Nẵng, Hội An và Huế.',
  },
  {
    id: 'faq-duration',
    topic: 'Duration',
    qEn: 'How flexible is the tour duration and departure time?',
    qVi: 'Thời lượng và giờ khởi hành có linh hoạt không?',
    aEn: 'Very flexible. Typical durations range from 4–5 hours (Da Nang City) and 5–6 hours (Hoi An) to full-day journeys (8–11 hours for Ba Na Hills or Hue). Because the car is private, we depart when it suits your group best.',
    aVi: 'Rất linh hoạt. Thời lượng tham khảo từ 4–5 giờ (Đà Nẵng), 5–6 giờ (Hội An) đến cả ngày (8–11 giờ cho Bà Nà Hills hoặc Huế). Do đi xe riêng nên bạn có thể chọn giờ xuất phát thuận tiện nhất.',
  },
  {
    id: 'faq-private-car',
    topic: 'Private Car',
    qEn: 'Are tours shared with strangers?',
    qVi: 'Có ghép đoàn với khách lạ không?',
    aEn: 'No. Every trip arranged by DAD Explore uses a private car reserved exclusively for your group — whether you are a solo traveler, couple, family, or group up to 16 passengers.',
    aVi: 'Không. Mọi chuyến đi của DAD Explore đều là xe riêng phục vụ riêng cho nhóm của bạn, dù là 1 khách, cặp đôi, gia đình hay đoàn đến 16 người.',
  },
  {
    id: 'faq-weather',
    topic: 'Weather',
    qEn: 'What happens in case of rain or severe weather?',
    qVi: 'Nếu gặp trời mưa hoặc thời tiết xấu thì xử lý ra sao?',
    aEn: 'Light rain is manageable with our private car right outside every stop. In heavy storms or official safety advisories affecting Hai Van Pass, Ba Na Hills cable cars, or Cam Thanh boats, we prioritize safety and work with you to reorder stops, reschedule, or adjust the itinerary.',
    aVi: 'Mưa nhỏ vẫn di chuyển dễ dàng nhờ xe riêng đón sát từng điểm. Nếu gặp bão hoặc cảnh báo an toàn tại đèo Hải Vân, cáp treo Bà Nà Hills hay thuyền thúng Cẩm Thanh, chúng tôi ưu tiên an toàn và phối hợp đổi thứ tự điểm đến, dời ngày hoặc điều chỉnh lịch trình.',
  },
]
