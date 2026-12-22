import { useI18n } from '../lib/i18n'

const PILLARS = [
  {
    titleEn: 'Private Cars Only',
    titleVi: 'Chỉ phục vụ xe riêng',
    descEn: 'Never shared with strangers. Clean 4, 7, 9, and 16-seat vehicles sized to fit your family and luggage comfortably.',
    descVi: 'Không ghép đoàn khách lạ. Xe riêng 4, 7, 9 và 16 chỗ sạch sẽ, rộng rãi cho cả gia đình và hành lý.',
  },
  {
    titleEn: 'Transparent Pricing',
    titleVi: 'Giá cả minh bạch',
    descEn: 'Upfront starting prices (including discounts when active) or clear custom written quotes - zero hidden shopping traps.',
    descVi: 'Công khai giá khởi điểm (kèm ưu đãi nếu có) hoặc báo giá riêng bằng văn bản - không phụ phí ẩn hay ép mua sắm.',
  },
  {
    titleEn: 'Local English-Speaking Guides',
    titleVi: 'Người bản địa nói tiếng Anh',
    descEn: 'People who actually live in Da Nang, Hoi An, and Hue sharing honest stories, quiet cafés, and real food recommendations.',
    descVi: 'Đội ngũ sống tại Đà Nẵng, Hội An, Huế chia sẻ câu chuyện thật, quán ngon địa phương và góc check-in vắng khách.',
  },
  {
    titleEn: 'Flexible Family-First Pacing',
    titleVi: 'Lịch trình linh hoạt',
    descEn: 'Start early to beat crowds, pause longer at viewpoints, add a Halal/vegetarian lunch stop, or adapt smoothly for kids and seniors.',
    descVi: 'Linh hoạt giờ đi, dừng nghỉ tùy thích, hỗ trợ điểm ăn Halal/chay và điều chỉnh phù hợp với trẻ nhỏ hay người lớn tuổi.',
  },
]

export default function WhyChooseUs() {
  const { lang } = useI18n()

  return (
    <section className="mx-auto w-full max-w-[1440px] overflow-x-clip px-4 sm:px-6 lg:px-8 py-8 md:py-10">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
          {lang === 'vi' ? 'Cam kết phục vụ' : 'Our Promise'}
        </p>
        <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">
          {lang === 'vi' ? 'Vì sao chọn DAD Explore' : 'Why Choose DAD Explore'}
        </h2>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 md:gap-5 lg:grid-cols-4">
        {PILLARS.map((item, idx) => (
          <div key={item.titleEn} className="rounded-2xl border border-sand bg-white p-5 shadow-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-soft font-serif text-sm font-bold text-teal-dark">
              0{idx + 1}
            </span>
            <h3 className="mt-3 font-serif text-lg font-bold text-ink">
              {lang === 'vi' ? item.titleVi : item.titleEn}
            </h3>
            <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
              {lang === 'vi' ? item.descVi : item.descEn}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
