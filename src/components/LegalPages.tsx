import { FormEvent, useState } from 'react'
import { SITE } from '../config'
import { getAdAttribution } from '../lib/analytics'
import { createBooking } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { wa } from '../lib/share'

interface LegalPageProps {
  onBack: () => void
  settings?: Record<string, string>
}

export type PolicyKind = 'privacy' | 'terms' | 'cancellation' | 'payment' | 'refund' | 'booking'

const POLICY_ORDER: { kind: PolicyKind; path: string; labelEn: string; labelVi: string }[] = [
  { kind: 'booking', path: '/booking-policy', labelEn: 'Booking Policy', labelVi: 'Chính sách đặt dịch vụ' },
  { kind: 'payment', path: '/payment', labelEn: 'Payment Policy', labelVi: 'Chính sách thanh toán' },
  { kind: 'cancellation', path: '/cancellation', labelEn: 'Cancellation Policy', labelVi: 'Chính sách hủy chuyến' },
  { kind: 'refund', path: '/refund', labelEn: 'Refund Policy', labelVi: 'Chính sách hoàn tiền' },
  { kind: 'terms', path: '/terms', labelEn: 'Terms & Conditions', labelVi: 'Điều khoản & Điều kiện' },
  { kind: 'privacy', path: '/privacy', labelEn: 'Privacy Policy', labelVi: 'Chính sách bảo mật' },
]

const POLICY_CONTENT: Record<
  PolicyKind,
  {
    titleEn: string
    titleVi: string
    summaryEn: string
    summaryVi: string
    sectionsEn: { heading: string; body: string }[]
    sectionsVi: { heading: string; body: string }[]
  }
> = {
  privacy: {
    titleEn: 'Privacy Policy',
    titleVi: 'Chính sách bảo mật',
    summaryEn: 'How DAD Explore collects, uses, protects, and deletes your personal inquiry and booking details.',
    summaryVi: 'Cách DAD Explore thu thập, sử dụng, bảo mật và hỗ trợ xóa thông tin cá nhân khi bạn hỏi tour hoặc đặt xe.',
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

export function PolicyPage({
  kind,
  onBack,
  onNavigate,
  settings,
}: {
  kind: PolicyKind
  onBack: () => void
  onNavigate?: (path: string, hash?: string) => void
  settings?: Record<string, string>
}) {
  const { t, lang } = useI18n()
  const doc = POLICY_CONTENT[kind]
  const sections = lang === 'vi' ? doc.sectionsVi : doc.sectionsEn
  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeEmail = settings?.contact_email || SITE.email

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <nav
        aria-label="Breadcrumb"
        className="mb-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-teal/25 bg-white px-4 py-1.5 text-xs shadow-sm"
      >
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 font-bold text-teal-dark transition hover:text-teal"
        >
          <span aria-hidden="true">←</span>
          <span>{t('backHome')}</span>
        </button>
        <span aria-hidden="true" className="text-ink/35">/</span>
        <span className="font-semibold text-ink">{lang === 'vi' ? doc.titleVi : doc.titleEn}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Convenient sticky Policy switcher sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="rounded-2xl border border-sand bg-white p-4 shadow-sm lg:sticky lg:top-24">
            <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-dark">
              {lang === 'vi' ? 'Tất cả chính sách' : 'All Policies'}
            </p>
            <nav aria-label={lang === 'vi' ? 'Danh mục chính sách' : 'Policy navigation'} className="mt-2.5 flex flex-col gap-1">
              {POLICY_ORDER.map(item => {
                const active = item.kind === kind
                return (
                  <a
                    key={item.kind}
                    href={item.path}
                    onClick={e => {
                      e.preventDefault()
                      if (onNavigate) onNavigate(item.path)
                    }}
                    className={`rounded-xl px-3 py-2 text-sm transition ${
                      active
                        ? 'bg-teal font-semibold text-white'
                        : 'text-ink/80 hover:bg-sand/60 hover:text-teal-dark'
                    }`}
                  >
                    {lang === 'vi' ? item.labelVi : item.labelEn}
                  </a>
                )
              })}
            </nav>

            <div className="mt-4 space-y-1 border-t border-sand pt-3 text-xs">
              <a
                href="/faq"
                onClick={e => {
                  e.preventDefault()
                  onNavigate?.('/faq')
                }}
                className="block rounded-lg px-3 py-1.5 font-medium text-ink/75 hover:bg-sand/60 hover:text-teal"
              >
                → {t('faq')}
              </a>
              <a
                href="/track-booking"
                onClick={e => {
                  e.preventDefault()
                  onNavigate?.('/track-booking')
                }}
                className="block rounded-lg px-3 py-1.5 font-medium text-ink/75 hover:bg-sand/60 hover:text-teal"
              >
                → {t('trackBooking')}
              </a>
              <a
                href="/contact"
                onClick={e => {
                  e.preventDefault()
                  onNavigate?.('/contact')
                }}
                className="block rounded-lg px-3 py-1.5 font-medium text-ink/75 hover:bg-sand/60 hover:text-teal"
              >
                → {t('contact')}
              </a>
            </div>
          </div>
        </aside>

        {/* Main Policy Content */}
        <div className="lg:col-span-8 xl:col-span-9">
          <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {t('legalUpdated')}: 2026-12-20
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-teal-dark md:text-4xl">
              {lang === 'vi' ? doc.titleVi : doc.titleEn}
            </h1>
            <p className="mt-3 text-justify text-sm leading-relaxed text-ink/80 md:text-base">
              {lang === 'vi' ? doc.summaryVi : doc.summaryEn}
            </p>

            <div className="mt-6 space-y-6 border-t border-sand pt-6 text-sm leading-relaxed text-ink/90">
              {sections.map(s => (
                <section key={s.heading}>
                  <h2 className="font-serif text-xl font-bold text-ink">{s.heading}</h2>
                  <p className="mt-2 text-justify">{s.body}</p>
                </section>
              ))}
            </div>

            <div className="mt-8 rounded-2xl border border-sand bg-sand/50 p-5">
              <p className="font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? 'Cần giải đáp thêm về chính sách này?' : 'Need clarification on this policy?'}
              </p>
              <p className="mt-1 text-xs text-ink/75">
                {lang === 'vi'
                  ? `Liên hệ trực tiếp đội ngũ DAD Explore qua WhatsApp hoặc email ${activeEmail}.`
                  : `Reach the DAD Explore team directly on WhatsApp or email ${activeEmail}.`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={wa(
                    lang === 'vi'
                      ? `Xin chào DAD Explore, tôi muốn hỏi về ${doc.titleVi}.`
                      : `Hi DAD Explore, I have a question about your ${doc.titleEn}.`,
                    activeWa
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-amber px-4 py-2 text-xs font-bold text-ink hover:brightness-95"
                >
                  WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/contact')}
                  className="rounded-full border border-teal bg-white px-4 py-2 text-xs font-semibold text-teal hover:bg-teal hover:text-white"
                >
                  {t('contact')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('/', '#booking')}
                  className="rounded-full bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal-dark"
                >
                  {t('bookNow')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  )
}

export function ContactPage({
  onBack,
  onNavigate,
  settings,
}: LegalPageProps & { onNavigate?: (path: string, hash?: string) => void }) {
  const { t, lang, currency } = useI18n()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeWaDisplay = settings?.whatsapp_display || SITE.whatsappDisplay
  const activeEmail = settings?.contact_email || SITE.email
  const activeHours = lang === 'vi' ? settings?.hours_vi || SITE.hours.vi : settings?.hours_en || SITE.hours.en
  const activeSocial = {
    Facebook: settings?.social_facebook || SITE.social.Facebook,
    Instagram: settings?.social_instagram || SITE.social.Instagram,
    TikTok: settings?.social_tiktok || SITE.social.TikTok,
  }
  const activeLocation = lang === 'vi' ? 'Đà Nẵng, Việt Nam' : SITE.location
  const fleetLabel = lang === 'vi' ? '4 chỗ - 7 chỗ - 9 chỗ - 16 chỗ' : SITE.fleet.join(' - ')
  const areaLabel = lang === 'vi' ? 'Đà Nẵng - Hội An - Huế - Miền Trung Việt Nam' : SITE.areaServed.join(' - ')

  const composed =
    lang === 'vi'
      ? [
          'Xin chào DAD Explore,',
          `Họ tên: ${name || '-'}`,
          phone ? `Điện thoại / WhatsApp: ${phone}` : '',
          email ? `Email: ${email}` : '',
          message ? `Nội dung: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          'Hi DAD Explore,',
          `Name: ${name || '-'}`,
          phone ? `Phone / WhatsApp: ${phone}` : '',
          email ? `Email: ${email}` : '',
          message ? `Message: ${message}` : '',
        ]
          .filter(Boolean)
          .join('\n')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    const idempotencyKey = `cnt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const res = await createBooking({
      serviceType: 'custom',
      tourName: lang === 'vi' ? 'Liên hệ tư vấn chung' : 'General Contact Inquiry',
      adults: 1,
      children: 0,
      vehicleType: lang === 'vi' ? '4 chỗ' : SITE.fleet[0],
      optionalServices: [],
      customerName: name.trim(),
      customerEmail: email.trim() || undefined,
      customerPhone: phone.trim() || email.trim() || '-',
      notes: message.trim(),
      currency,
      priceMode: 'contact',
      lang,
      attribution: getAdAttribution(),
      idempotencyKey,
    })
    setSubmitting(false)
    if (res.ok && res.data) {
      setStatus(
        lang === 'vi'
          ? `Đã lưu yêu cầu (${res.data.bookingCode}). Chúng tôi sẽ liên hệ sớm!`
          : `Saved inquiry (${res.data.bookingCode}). Our team will reply soon!`
      )
      setName('')
      setPhone('')
      setEmail('')
      setMessage('')
      return
    }
    setStatus(
      lang === 'vi'
        ? 'Máy chủ đặt tour chưa kết nối ở bản xem trước - hãy dùng nút WhatsApp hoặc Email bên cạnh để gửi trực tiếp.'
        : 'API backend is not attached in this static preview - please use the WhatsApp or Email buttons below to reach us directly.'
    )
  }

  const inputCls = 'mt-1 w-full rounded-lg border border-sand bg-white px-3 py-2 text-sm'

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 md:py-10">
      <nav
        aria-label="Breadcrumb"
        className="mb-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-teal/25 bg-white px-4 py-1.5 text-xs shadow-sm"
      >
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 font-bold text-teal-dark transition hover:text-teal"
        >
          <span aria-hidden="true">←</span>
          <span>{t('backHome')}</span>
        </button>
        <span aria-hidden="true" className="text-ink/35">/</span>
        <span className="font-semibold text-ink">{t('contact')}</span>
      </nav>

      <h1 className="text-4xl font-bold text-teal-dark">{t('contact')}</h1>
      <p className="mt-3 max-w-2xl text-justify text-ink/80">
        {lang === 'vi'
          ? 'Đội ngũ gia đình DAD Explore tại Đà Nẵng sẵn sàng tư vấn lịch trình và báo giá xe riêng (4-7-9-16 chỗ).'
          : 'Our family-run team in Da Nang replies quickly with honest starting prices and private itinerary advice.'}
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-6 rounded-2xl border border-sand bg-white p-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">{t('directChannels')}</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <span className="font-semibold">WhatsApp: </span>
                <a
                  className="text-teal underline"
                  href={wa(lang === 'vi' ? 'Xin chào DAD Explore, tôi có câu hỏi.' : 'Hi DAD Explore, I have a question.', activeWa)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {activeWaDisplay}
                </a>
              </li>
              <li>
                <span className="font-semibold">Email: </span>
                <a className="text-teal underline" href={`mailto:${activeEmail}`}>
                  {activeEmail}
                </a>
              </li>
              <li>
                <span className="font-semibold">{t('locationLabel')}: </span>
                {activeLocation}
              </li>
              <li>
                <span className="font-semibold">{t('hoursLabel')}: </span>
                {activeHours}
              </li>
            </ul>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('fleetLabel')}</h3>
            <p className="mt-1 text-sm text-ink/85">{fleetLabel}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('serviceAreaLabel')}</h3>
            <p className="mt-1 text-sm text-ink/85">{areaLabel}</p>
          </div>

          <div className="border-t border-sand pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-ink/70">{t('socialLabel')}</h3>
            <div className="mt-2 flex flex-wrap gap-3 text-sm font-medium">
              {Object.entries(activeSocial).map(([platform, href]) => (
                <a
                  key={platform}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-sand px-3.5 py-1.5 hover:border-teal hover:text-teal"
                >
                  {platform}
                </a>
              ))}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl border border-sand bg-sand/60 p-6">
          <h2 className="font-serif text-xl font-bold text-ink">{t('quickMessage')}</h2>
          <div className="mt-4 space-y-4">
            <label className="block text-sm font-medium">
              {t('yourName')} <span className="text-red-600">*</span>
              <input required className={inputCls} value={name} placeholder={t('namePlaceholder')} onChange={e => setName(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('phoneLabel')}
              <input className={inputCls} value={phone} placeholder="+84 ..." onChange={e => setPhone(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('contactEmail')}
              <input type="email" className={inputCls} value={email} placeholder={t('emailPlaceholder')} onChange={e => setEmail(e.target.value)} />
            </label>
            <label className="block text-sm font-medium">
              {t('messageLabel')} <span className="text-red-600">*</span>
              <textarea required rows={4} className={inputCls} value={message} placeholder={t('messagePlaceholder')} onChange={e => setMessage(e.target.value)} />
            </label>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark disabled:opacity-60"
            >
              {submitting ? t('sending') : t('sendMessage')}
            </button>
            <a
              href={wa(composed, activeWa)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-amber px-5 py-2.5 text-sm font-bold text-ink hover:brightness-95"
            >
              {t('send')}
            </a>
            <a
              href={`mailto:${activeEmail}?subject=${encodeURIComponent(lang === 'vi' ? 'Liên hệ từ DAD Explore' : 'DAD Explore Inquiry')}&body=${encodeURIComponent(composed)}`}
              className="rounded-full border border-teal bg-white px-5 py-2.5 text-sm font-semibold text-teal hover:bg-teal hover:text-white"
            >
              {t('email')}
            </a>
          </div>
          {status && <p role="status" className="mt-3 text-sm text-teal-dark">{status}</p>}
        </form>
      </div>

      {onNavigate && (
        <div className="mt-8 rounded-2xl border border-sand bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-dark">
            {lang === 'vi' ? 'Truy cập nhanh' : 'Quick Links'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { path: '/tours', label: t('tours') },
              { path: '/cars', label: t('privateCars') },
              { path: '/faq', label: t('faq') },
              { path: '/track-booking', label: t('trackBooking') },
              { path: '/booking-policy', label: t('bookingPolicy') },
              { path: '/cancellation', label: t('cancellationPolicy') },
            ].map(item => (
              <button
                key={item.path}
                type="button"
                onClick={() => onNavigate(item.path)}
                className="rounded-full border border-sand px-3.5 py-1.5 text-xs font-medium text-ink/85 hover:border-teal hover:text-teal"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
