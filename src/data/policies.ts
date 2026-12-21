import { SITE } from '../config'

export type PolicyKind = 'privacy' | 'terms' | 'cancellation' | 'payment' | 'refund' | 'booking'

export interface PolicySection {
  heading: string
  body: string
}

export interface PolicyDocument {
  titleEn: string
  titleVi: string
  summaryEn: string
  summaryVi: string
  updatedAt: string // ISO YYYY-MM-DD
  sectionsEn: PolicySection[]
  sectionsVi: PolicySection[]
}

export const POLICY_ORDER: { kind: PolicyKind; path: string; labelEn: string; labelVi: string }[] = [
  { kind: 'booking', path: '/booking-policy', labelEn: 'Booking Policy', labelVi: 'Chính sách đặt dịch vụ' },
  { kind: 'payment', path: '/payment', labelEn: 'Payment Policy', labelVi: 'Chính sách thanh toán' },
  { kind: 'cancellation', path: '/cancellation', labelEn: 'Cancellation Policy', labelVi: 'Chính sách hủy chuyến' },
  { kind: 'refund', path: '/refund', labelEn: 'Refund Policy', labelVi: 'Chính sách hoàn tiền' },
  { kind: 'terms', path: '/terms', labelEn: 'Terms & Conditions', labelVi: 'Điều khoản & Điều kiện' },
  { kind: 'privacy', path: '/privacy', labelEn: 'Privacy Policy', labelVi: 'Chính sách bảo mật' },
]

export const POLICY_SETTING_KEYS: Record<PolicyKind, string> = {
  booking: 'policy_booking_json',
  payment: 'policy_payment_json',
  cancellation: 'policy_cancellation_json',
  refund: 'policy_refund_json',
  terms: 'policy_terms_json',
  privacy: 'policy_privacy_json',
}

export const DEFAULT_POLICY_CONTENT: Record<PolicyKind, PolicyDocument> = {
  privacy: {
    titleEn: 'Privacy Policy',
    titleVi: 'Chính sách bảo mật',
    summaryEn: 'How DAD Explore collects, uses, protects, and deletes your personal inquiry and booking details.',
    summaryVi: 'Cách DAD Explore thu thập, sử dụng, bảo mật và hỗ trợ xóa thông tin cá nhân khi bạn hỏi tour hoặc đặt xe.',
    updatedAt: '2026-12-20',
    sectionsEn: [
      {
        heading: '1. Who we are',
        body: `${SITE.name} (“DAD Explore”), founded by ${SITE.founder} in ${SITE.location}, provides private tours, airport transfers, and car services across ${SITE.areaServed.join(', ')}.`,
      },
      {
        heading: '2. Information we collect',
        body: 'We collect only details you voluntarily submit when requesting a tour quote, booking a car, or joining our travel newsletter: full name, email, phone/WhatsApp number, country, travel date, flight details (for airport transfers), pickup/drop-off address, luggage count, and itinerary notes.',
      },
      {
        heading: '3. How we use your information',
        body: 'Your details are used strictly to prepare accurate written quotations, assign drivers and local guides, coordinate airport pickups, send booking status updates, and respond to support requests. We never sell or rent customer data to third parties.',
      },
      {
        heading: '4. Clean links, cookies & analytics',
        body: 'We strip click-tracking parameters (such as fbclid, aem_*, gclid, and utm_*) from canonical links and shared URLs. Optional advertising analytics (GA4 / Meta Pixel / GTM) load only when configured by the site owner and after you give consent in the banner.',
      },
      {
        heading: '5. Data protection & access control',
        body: 'Booking records stored in our backend are protected behind role-based staff authentication and encrypted transit (HTTPS). Public booking lookup requires both your booking code and matching email or phone number, and hides internal staff notes.',
      },
      {
        heading: '6. Your rights',
        body: `Request correction, export, or deletion of your inquiry data or newsletter subscription anytime by emailing ${SITE.email} or messaging us on WhatsApp.`,
      },
    ],
    sectionsVi: [
      {
        heading: '1. Đơn vị vận hành',
        body: `${SITE.name} (“DAD Explore”), sáng lập bởi ${SITE.founder} tại Đà Nẵng, Việt Nam, cung cấp tour riêng, đón tiễn sân bay và xe du lịch tại Đà Nẵng, Hội An, Huế và miền Trung Việt Nam.`,
      },
      {
        heading: '2. Thông tin thu thập',
        body: 'Chúng tôi chỉ thu thập thông tin bạn chủ động gửi khi hỏi tour, đặt xe hoặc đăng ký bản tin: họ tên, email, số điện thoại/WhatsApp, quốc gia, ngày đi, thông tin chuyến bay (nếu đón sân bay), điểm đón/trả, số hành lý và ghi chú lịch trình.',
      },
      {
        heading: '3. Mục đích sử dụng',
        body: 'Thông tin chỉ được dùng để lập báo giá chi tiết, điều phối xe và hướng dẫn viên, theo dõi chuyến bay đón khách, cập nhật trạng thái booking và hỗ trợ khách hàng. Chúng tôi tuyệt đối không bán hoặc chia sẻ dữ liệu khách hàng cho bên thứ ba vì mục đích quảng cáo.',
      },
      {
        heading: '4. Link sạch, cookie & đo lường',
        body: 'Website tự động loại bỏ tham số theo dõi (như fbclid, aem_*, gclid, utm_*) khỏi thẻ canonical và liên kết chia sẻ. Công cụ thống kê (GA4 / Meta Pixel / GTM) chỉ kích hoạt khi có mã thật và có sự đồng ý của bạn.',
      },
      {
        heading: '5. Bảo mật lưu trữ',
        body: 'Dữ liệu đặt dịch vụ được truyền qua kết nối mã hóa HTTPS và phân quyền truy cập nội bộ chặt chẽ. Trang tra cứu đặt chỗ công khai yêu cầu khớp cả mã booking lẫn email/số điện thoại, và không hiển thị ghi chú nội bộ.',
      },
      {
        heading: '6. Quyền của bạn',
        body: `Bạn có thể yêu cầu chỉnh sửa, xuất hoặc xóa thông tin đặt dịch vụ hay hủy đăng ký bản tin bất kỳ lúc nào qua email ${SITE.email} hoặc WhatsApp.`,
      },
    ],
  },
  terms: {
    titleEn: 'Terms & Conditions',
    titleVi: 'Điều khoản & Điều kiện',
    summaryEn: 'General rules covering transparent pricing, written confirmations, itinerary flexibility, and traveler safety.',
    summaryVi: 'Các nguyên tắc chung về giá công khai, xác nhận bằng văn bản, điều chỉnh lịch trình và an toàn chuyến đi.',
    updatedAt: '2026-12-20',
    sectionsEn: [
      {
        heading: '1. Starting prices & Contact quotes',
        body: 'Some services display transparent starting prices (with original and promotional rates when active). Multi-day combos, point-to-point cars, and custom routes are marked “Contact” because totals depend on dates, distance, vehicle size, and group preferences. Final confirmed totals are always agreed in writing before service begins.',
      },
      {
        heading: '2. Booking confirmation',
        body: 'Submitting an inquiry form does not automatically lock in a vehicle or third-party ticket. A reservation becomes confirmed once both sides agree on the itinerary, travel date, pickup location, vehicle size (4/7/9/16 seats), and final written quote.',
      },
      {
        heading: '3. Itinerary flexibility & overtime',
        body: 'Private tours follow a flexible local pace. Reasonable rest breaks and meal stops are welcome. Extra hours or major detours outside the agreed route may incur a fair additional driver fee confirmed directly with you beforehand.',
      },
      {
        heading: '4. Third-party attractions & tickets',
        body: 'Entrance tickets, cable cars (such as Sun World Ba Na Hills), boat rides, and restaurant meals operated by third parties follow their own opening hours, height-based child pricing, and maintenance schedules.',
      },
      {
        heading: '5. Safety, weather & travel insurance',
        body: 'Guests are strongly encouraged to carry personal travel insurance covering medical care and schedule disruptions. During severe storms, flooding, or official safety advisories (e.g., Hai Van Pass or Ba Na Hills cable cars), we may adjust the route or reschedule for passenger safety.',
      },
    ],
    sectionsVi: [
      {
        heading: '1. Giá khởi điểm & Báo giá liên hệ',
        body: 'Một số tuyến phổ biến hiển thị giá khởi điểm minh bạch (có thể kèm giá gốc và giá ưu đãi). Các gói combo nhiều ngày, thuê xe theo cung đường riêng và lịch trình tùy chỉnh hiển thị “Liên hệ” do phụ thuộc vào ngày đi, quãng đường, loại xe và yêu cầu đoàn. Chi phí chốt luôn được xác nhận bằng văn bản trước khi khởi hành.',
      },
      {
        heading: '2. Xác nhận đặt dịch vụ',
        body: 'Việc gửi biểu mẫu chỉ tạo yêu cầu tham chiếu và chưa tự động giữ xe hay xuất vé. Dịch vụ trở thành booking chính thức sau khi hai bên thống nhất lịch trình, ngày đi, điểm đón, loại xe (4/7/9/16 chỗ) và báo giá chốt.',
      },
      {
        heading: '3. Linh hoạt lịch trình & phát sinh ngoài tuyến',
        body: 'Do là xe riêng nên bạn hoàn toàn thoải mái dừng nghỉ, chụp ảnh và chọn giờ ăn trưa. Nếu phát sinh thêm giờ phục vụ hoặc đi chệch nhiều so với cung đường đã chốt, tài xế/đội ngũ sẽ thông báo rõ mức phụ thu trước khi thực hiện.',
      },
      {
        heading: '4. Vé tham quan & đơn vị thứ ba',
        body: 'Vé vào cổng, cáp treo (như Sun World Bà Nà Hills), thuyền thúng và nhà hàng của đối tác thứ ba tuân theo giờ mở cửa, quy định chiều cao trẻ em và lịch bảo trì của từng khu du lịch.',
      },
      {
        heading: '5. An toàn, thời tiết & bảo hiểm du lịch',
        body: 'Du khách nên chủ động trang bị bảo hiểm du lịch cá nhân. Trong trường hợp mưa bão lớn, ngập lụt hoặc có cảnh báo an toàn (tại đèo Hải Vân, cáp treo Bà Nà Hills...), chúng tôi có thể đổi tuyến đường hoặc dời ngày để ưu tiên an toàn tuyệt đối.',
      },
    ],
  },
  cancellation: {
    titleEn: 'Cancellation Policy',
    titleVi: 'Chính sách hủy chuyến',
    summaryEn: 'Clear, fair guidelines for schedule changes, rescheduling, weather disruptions, and third-party tickets.',
    summaryVi: 'Hướng dẫn rõ ràng về đổi ngày, hủy lịch, ảnh hưởng thời tiết và vé tham quan đã xuất trước.',
    updatedAt: '2026-12-20',
    sectionsEn: [
      {
        heading: '1. Private car & sightseeing transfers',
        body: 'Because trips are organized privately, we keep changes as flexible as possible. Please notify us at least 24 hours before your scheduled pickup time to cancel or reschedule without penalty whenever no prepaid tickets have been issued.',
      },
      {
        heading: '2. Last-minute changes & no-shows',
        body: 'For cancellations made within 24 hours of departure - or if a vehicle is already dispatched to the airport/hotel - a reasonable standby fee may apply depending on distance and peak-season demand. Exact terms are confirmed in your written quotation.',
      },
      {
        heading: '3. Prepaid third-party tickets',
        body: 'Tickets issued in advance (such as Sun World Ba Na Hills cable car tickets, show tickets, or partner boat charters) follow the cancellation and refund rules of the respective attraction operator.',
      },
      {
        heading: '4. Weather & flight delays',
        body: 'If your inbound flight to Da Nang (DAD) is delayed, share the updated flight number and we will adjust pickup timing whenever feasible. In severe weather forcing official closures, we work with you to reorder stops, reschedule to another day, or cancel unused private car portions fairly.',
      },
      {
        heading: '5. How to request a change or cancellation',
        body: 'Message us on WhatsApp or use the Track Booking page with your booking code and contact detail to submit a change or cancellation request directly to our team.',
      },
    ],
    sectionsVi: [
      {
        heading: '1. Xe riêng & chuyến tham quan trong ngày',
        body: 'Vì phục vụ theo hình thức xe riêng nên chúng tôi luôn hỗ trợ đổi lịch linh hoạt. Vui lòng thông báo trước ít nhất 24 giờ so với giờ đón dự kiến để đổi ngày hoặc hủy miễn phí (nếu chưa xuất vé trả trước).',
      },
      {
        heading: '2. Thay đổi sát giờ & không có mặt',
        body: 'Với các yêu cầu hủy trong vòng 24 giờ trước giờ khởi hành hoặc khi xe đã điều động đến sân bay/khách sạn, một khoản phí chờ xe hợp lý có thể được áp dụng tùy cự ly và mùa cao điểm. Điều kiện cụ thể luôn ghi rõ trong báo giá chốt.',
      },
      {
        heading: '3. Vé tham quan bên thứ ba đã xuất',
        body: 'Các loại vé cần mua trước (như cáp treo Sun World Bà Nà Hills, vé show diễn, vé tàu/thuyền đối tác) tuân theo quy định hoàn/hủy riêng của đơn vị vận hành khu du lịch đó.',
      },
      {
        heading: '4. Trễ chuyến bay & thời tiết xấu',
        body: 'Nếu chuyến bay đến Đà Nẵng (DAD) bị trễ, bạn chỉ cần gửi mã chuyến bay mới để đội ngũ điều chỉnh giờ đón phù hợp. Khi gặp thời tiết xấu có cảnh báo đóng cửa điểm tham quan, chúng tôi ưu tiên hỗ trợ đổi thứ tự điểm đến, dời ngày hoặc hủy phần xe chưa sử dụng một cách công bằng.',
      },
      {
        heading: '5. Cách gửi yêu cầu đổi / hủy',
        body: 'Bạn có thể nhắn trực tiếp qua WhatsApp hoặc vào trang Tra cứu đặt chỗ bằng mã booking và email/SĐT để gửi yêu cầu thay đổi hoặc hủy chuyến.',
      },
    ],
  },
  payment: {
    titleEn: 'Payment Policy',
    titleVi: 'Chính sách thanh toán',
    summaryEn: 'No automatic online card charges. Every payment method, currency, and deposit is confirmed in writing.',
    summaryVi: 'Website không tự động trừ thẻ trực tuyến. Phương thức thanh toán, tiền tệ và đặt cọc đều chốt rõ qua báo giá.',
    updatedAt: '2026-12-20',
    sectionsEn: [
      {
        heading: '1. No automatic online card charging',
        body: 'DAD Explore does not store credit card numbers or automatically charge payments through this website. You review your itemized quotation first and confirm before paying anything.',
      },
      {
        heading: '2. Accepted payment methods',
        body: 'Depending on the service, accepted methods may include cash (VND or USD), domestic/international bank transfer, or other agreed digital methods listed explicitly in your written quotation.',
      },
      {
        heading: '3. Deposits & prepaid items',
        body: 'Standard private car rides and airport transfers are frequently settled on the day of service. A partial deposit may be requested for peak holiday dates (such as Tet or summer weekends), larger 16-seat vans, multi-day combos, or trips requiring prepaid tickets like Ba Na Hills.',
      },
      {
        heading: '4. Currency & exchange rate',
        body: 'Prices on the site can be displayed in VND (with Vietnamese) or USD (with English). The reference USD/VND rate is shown transparently and confirmed in your written quote before settlement.',
      },
      {
        heading: '5. Zero hidden shopping stops',
        body: 'Our quotes clearly itemize what is included (car, driver, fuel, tolls, parking, bottled water) and excluded (entrance tickets unless stated, meals, guide tips). We never add surprise surcharges after the trip.',
      },
    ],
    sectionsVi: [
      {
        heading: '1. Không tự động trừ thẻ trực tuyến',
        body: 'Website DAD Explore không lưu thông tin thẻ ngân hàng và không tự động thu tiền trực tuyến. Bạn luôn xem kỹ báo giá chi tiết và xác nhận đồng ý trước khi thanh toán.',
      },
      {
        heading: '2. Phương thức thanh toán',
        body: 'Tùy theo từng dịch vụ, bạn có thể thanh toán bằng tiền mặt (VND hoặc USD), chuyển khoản ngân hàng hoặc hình thức khác được hai bên thống nhất rõ trong báo giá bằng văn bản.',
      },
      {
        heading: '3. Đặt cọc cho chuyến đặc biệt',
        body: 'Các chuyến xe riêng và đón tiễn sân bay thông thường thường thanh toán trực tiếp trong ngày sử dụng dịch vụ. Khoản đặt cọc một phần chỉ áp dụng khi cần mua trước vé (như Bà Nà Hills), thuê xe 16 chỗ, combo nhiều ngày hoặc giai đoạn lễ Tết cao điểm.',
      },
      {
        heading: '4. Tiền tệ & tỷ giá quy đổi',
        body: 'Website hỗ trợ hiển thị giá VND (tiếng Việt) và USD (tiếng Anh) dựa trên tỷ giá tham chiếu minh bạch. Tỷ giá thanh toán thực tế luôn được xác nhận rõ trong báo giá trước khi chốt.',
      },
      {
        heading: '5. Không phụ phí ẩn',
        body: 'Mọi báo giá đều liệt kê rõ phần bao gồm (xe riêng, tài xế, xăng, phí cầu đường, đỗ xe, nước suối) và không bao gồm (vé tham quan nếu chưa ghi rõ, ăn uống, tiền tip tùy tâm).',
      },
    ],
  },
  refund: {
    titleEn: 'Refund Policy',
    titleVi: 'Chính sách hoàn tiền',
    summaryEn: 'How refund eligibility, timelines, and non-refundable third-party tickets are reviewed fairly.',
    summaryVi: 'Nguyên tắc xét duyệt hoàn tiền, thời gian xử lý và quy định đối với vé bên thứ ba.',
    updatedAt: '2026-12-20',
    sectionsEn: [
      {
        heading: '1. Fair review of every case',
        body: 'Refund eligibility for deposits or prepaid services depends on the written terms confirmed for your booking, how far in advance you notified us, and whether third-party expenses have already been committed.',
      },
      {
        heading: '2. Eligible refund situations',
        body: 'If you cancel within the free-cancellation window stated in your quotation, or if a service cannot be operated safely due to DAD Explore availability issues or official weather closures (for unused car portions), we review and return the eligible balance.',
      },
      {
        heading: '3. Non-refundable third-party costs',
        body: 'Attraction tickets, cable car passes, or partner reservations already issued in your name are governed strictly by the third-party operator’s refund policy and may not be refundable.',
      },
      {
        heading: '4. Refund method & processing timeline',
        body: 'Approved refunds are returned via the same payment method whenever possible (cash or bank transfer). Please allow bank processing time depending on domestic or international transfer channels; any external bank/platform transfer fees will be communicated transparently upfront.',
      },
      {
        heading: '5. How to request a refund',
        body: `Send your booking code and reason via WhatsApp or email ${SITE.email} so founder Hoang Ngo’s team can verify the payment record and follow up promptly.`,
      },
    ],
    sectionsVi: [
      {
        heading: '1. Xem xét minh bạch theo từng trường hợp',
        body: 'Điều kiện hoàn tiền cho khoản đặt cọc hoặc gói trả trước phụ thuộc vào điều khoản đã chốt bằng văn bản của từng booking, thời điểm thông báo hủy và việc có phát sinh chi phí bên thứ ba hay chưa.',
      },
      {
        heading: '2. Trường hợp được hoàn tiền',
        body: 'Khi bạn hủy đúng thời hạn miễn phí trong báo giá, hoặc chuyến đi không thể vận hành do lý do từ phía DAD Explore hay đóng cửa điểm tham quan vì thời tiết xấu (phần dịch vụ xe chưa sử dụng), chúng tôi sẽ xem xét hoàn lại khoản tiền tương ứng.',
      },
      {
        heading: '3. Chi phí bên thứ ba không hoàn lại',
        body: 'Các loại vé tham quan, vé cáp treo hoặc dịch vụ đối tác đã xuất theo thông tin đoàn sẽ tuân thủ quy định hoàn/đổi của đơn vị vận hành đó và có thể không được hoàn tiền.',
      },
      {
        heading: '4. Hình thức & thời gian hoàn tiền',
        body: 'Khoản hoàn được ưu tiên chuyển lại đúng phương thức thanh toán ban đầu (tiền mặt hoặc chuyển khoản). Thời gian tiền về tài khoản phụ thuộc vào ngân hàng xử lý (trong nước hoặc quốc tế), và mọi phí chuyển khoản phát sinh (nếu có) đều được báo trước rõ ràng.',
      },
      {
        heading: '5. Cách gửi yêu cầu hoàn tiền',
        body: `Gửi mã booking kèm nội dung qua WhatsApp hoặc email ${SITE.email} để đội ngũ kiểm tra đối soát và phản hồi sớm nhất.`,
      },
    ],
  },
  booking: {
    titleEn: 'Booking Policy',
    titleVi: 'Chính sách đặt dịch vụ',
    summaryEn: 'Step-by-step overview of how inquiries, written quotes, vehicle assignments, and confirmations work.',
    summaryVi: 'Quy trình rõ ràng từ lúc gửi yêu cầu, nhận báo giá chốt, xác nhận xe/tài xế đến khi hoàn thành chuyến đi.',
    updatedAt: '2026-12-20',
    sectionsEn: [
      {
        heading: '1. Step 1 - Submit your inquiry',
        body: 'Use the booking form on our website, WhatsApp, or email to tell us your preferred tour or route, travel date, number of adults/children, vehicle size (4/7/9/16 seats), pickup address, and any special notes (flight number, Halal/vegetarian meals, child seat).',
      },
      {
        heading: '2. Step 2 - Receive your reference code & written quote',
        body: 'When connected to our backend, every submission creates a unique booking code (e.g., DAD-XXXXXX) so you can track status online. Our team checks vehicle and guide availability and sends a clear, itemized quotation with no obligation to pay yet.',
      },
      {
        heading: '3. Step 3 - Confirm online or via WhatsApp',
        body: 'Once you review and accept the quotation (online via Track Booking or directly on WhatsApp), your reservation moves to Confirmed status and we schedule your driver, vehicle, and optional English-speaking guide.',
      },
      {
        heading: '4. Step 4 - Pickup details before travel day',
        body: 'Before departure, we share pickup timing, vehicle details, and direct driver contact information so you can easily coordinate at your hotel lobby or Da Nang Airport (DAD) arrivals gate.',
      },
      {
        heading: '5. Accuracy of travel details',
        body: 'Please double-check travel dates, passenger counts, oversized luggage (golf bags, strollers, large suitcases), and flight numbers so we assign the most comfortable vehicle size for your group.',
      },
    ],
    sectionsVi: [
      {
        heading: '1. Bước 1 - Gửi yêu cầu đặt dịch vụ',
        body: 'Điền biểu mẫu trên website, nhắn WhatsApp hoặc gửi email thông tin chuyến đi: tuyến tour/xe, ngày khởi hành, số người lớn/trẻ em, loại xe (4/7/9/16 chỗ), điểm đón và ghi chú riêng (mã chuyến bay, ăn Halal/chay, ghế trẻ em).',
      },
      {
        heading: '2. Bước 2 - Nhận mã tham chiếu & báo giá chi tiết',
        body: 'Mỗi yêu cầu được cấp mã tra cứu riêng (VD: DAD-XXXXXX) khi kết nối máy chủ. Đội ngũ kiểm tra xe trống, lịch hướng dẫn viên và gửi báo giá chi tiết rõ ràng - bạn chưa cần thanh toán ngay ở bước này.',
      },
      {
        heading: '3. Bước 3 - Xác nhận lịch trình',
        body: 'Sau khi bạn xem kỹ và đồng ý báo giá (xác nhận trực tiếp trên trang Tra cứu đặt chỗ hoặc qua WhatsApp), booking sẽ chuyển sang trạng thái Đã xác nhận và đội ngũ sắp xếp xe, tài xế cùng hướng dẫn viên.',
      },
      {
        heading: '4. Bước 4 - Gửi thông tin đón trước giờ đi',
        body: 'Trước ngày khởi hành, chúng tôi gửi lại giờ đón, loại xe và thông tin liên hệ tài xế để bạn dễ dàng gặp gỡ tại sảnh khách sạn hoặc cổng ra sân bay Đà Nẵng (DAD).',
      },
      {
        heading: '5. Lưu ý cung cấp chính xác thông tin',
        body: 'Vui lòng kiểm tra kỹ ngày đi, số lượng khách, hành lý cồng kềnh (vali lớn, xe đẩy em bé, túi golf) và mã chuyến bay để chúng tôi bố trí loại xe phù hợp và thoải mái nhất.',
      },
    ],
  },
}

function normalizeSections(raw: unknown, fallback: PolicySection[]): PolicySection[] {
  if (!Array.isArray(raw)) return fallback
  const cleaned = raw
    .map(item => {
      if (!item || typeof item !== 'object') return null
      const obj = item as Record<string, unknown>
      const heading = typeof obj.heading === 'string' ? obj.heading : ''
      const body = typeof obj.body === 'string' ? obj.body : ''
      return { heading, body }
    })
    .filter((x): x is PolicySection => x !== null)
  return cleaned.length > 0 ? cleaned : fallback
}

export function getResolvedPolicy(kind: PolicyKind, settings?: Record<string, string>): PolicyDocument {
  const fallback = DEFAULT_POLICY_CONTENT[kind]
  const raw = settings?.[POLICY_SETTING_KEYS[kind]]
  if (!raw || !raw.trim()) return fallback
  try {
    const parsed = JSON.parse(raw) as Partial<PolicyDocument>
    if (!parsed || typeof parsed !== 'object') return fallback
    return {
      titleEn: typeof parsed.titleEn === 'string' && parsed.titleEn.trim() ? parsed.titleEn : fallback.titleEn,
      titleVi: typeof parsed.titleVi === 'string' && parsed.titleVi.trim() ? parsed.titleVi : fallback.titleVi,
      summaryEn: typeof parsed.summaryEn === 'string' && parsed.summaryEn.trim() ? parsed.summaryEn : fallback.summaryEn,
      summaryVi: typeof parsed.summaryVi === 'string' && parsed.summaryVi.trim() ? parsed.summaryVi : fallback.summaryVi,
      updatedAt:
        typeof parsed.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.updatedAt)
          ? parsed.updatedAt
          : fallback.updatedAt,
      sectionsEn: normalizeSections(parsed.sectionsEn, fallback.sectionsEn),
      sectionsVi: normalizeSections(parsed.sectionsVi, fallback.sectionsVi),
    }
  } catch {
    return fallback
  }
}

export function isPolicyCustomized(kind: PolicyKind, settings?: Record<string, string>): boolean {
  const raw = settings?.[POLICY_SETTING_KEYS[kind]]
  return Boolean(raw && raw.trim())
}
