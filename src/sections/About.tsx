import { useI18n } from '../lib/i18n'

export default function About() {
  const { t, lang } = useI18n()
  return (
    <section id="about" className="w-full overflow-x-clip bg-sand py-8 md:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-12 md:items-center">
          <div className="min-w-0 md:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
              {lang === 'vi' ? 'Câu chuyện thương hiệu' : 'Our Story'}
            </p>
            <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">
              {lang === 'vi' ? 'Về DAD Explore & Hoang Ngo' : 'About DAD Explore & Founder Story'}
            </h2>
            <p className="mt-3 text-justify leading-relaxed text-ink/90">
              {lang === 'vi'
                ? '“DAD” mang hai ý nghĩa đặc biệt gắn liền với chúng tôi: đó là mã sân bay quốc tế của quê hương Đà Nẵng (DAD) - nơi người sáng lập Hoang Ngo sinh ra và lớn lên - và cũng chính là tiếng gọi thân thương “DAD” của hai người con dành cho anh mỗi ngày.'
                : '“DAD” carries two personal meanings at the heart of our company: it is the airport code for Da Nang (DAD), where founder Hoang Ngo was born and raised, and it is what his two children call him every day.'}
            </p>
            <p className="mt-3 text-justify leading-relaxed text-ink/85">
              {lang === 'vi'
                ? 'DAD Explore được xây dựng từ mong muốn giản dị: đón tiếp mỗi du khách như một người bạn đến thăm nhà. Không có lịch trình rập khuôn hay điểm dừng ép mua sắm - chỉ có xe riêng thoải mái (4-7-9-16 chỗ), người bản địa hiểu sâu từng ngõ ngách Đà Nẵng, Hội An, Huế và mức giá công khai rõ ràng trước khi khởi hành.'
                : 'Founded as a family-run team in Da Nang, DAD Explore exists to welcome visitors like friends coming home. No scripted bus stops or rushed shopping traps - just comfortable private cars (4, 7, 9, or 16 seats), locals who genuinely know Da Nang, Hoi An, and Hue, flexible pacing, and transparent pricing confirmed before you travel.'}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-ink/10 bg-ivory/80 p-4">
                <p className="font-serif text-lg font-bold text-teal-dark">DAD</p>
                <p className="mt-1 text-justify text-xs leading-relaxed text-ink/80">
                  {lang === 'vi'
                    ? 'Mã sân bay quốc tế Đà Nẵng - cửa ngõ kết nối Đà Nẵng, Hội An và Huế.'
                    : 'Da Nang International Airport code - gateway to Da Nang, Hoi An, and Hue.'}
                </p>
              </div>
              <div className="rounded-xl border border-ink/10 bg-ivory/80 p-4">
                <p className="font-serif text-lg font-bold text-teal-dark">
                  {lang === 'vi' ? 'Gia đình bản địa' : 'Family-Run Care'}
                </p>
                <p className="mt-1 text-justify text-xs leading-relaxed text-ink/80">
                  {lang === 'vi'
                    ? 'Sự tận tâm xuất phát từ niềm tự hào về quê hương và trách nhiệm của một người cha.'
                    : 'Hospitality built on pride in our hometown and a father’s promise to do things right.'}
                </p>
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-5 md:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
              <img
                src="/images/custom-sunrise.webp"
                alt={
                  lang === 'vi'
                    ? 'Du khách ngắm bình minh trên bán đảo Sơn Trà Đà Nẵng cùng hướng dẫn viên địa phương'
                    : 'Travelers enjoying sunrise along the quiet coastal road in Da Nang'
                }
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <figure className="border-l-4 border-amber pl-5">
              <blockquote className="text-justify font-serif text-xl leading-snug text-ink">
                {t('founderQuote')}
              </blockquote>
              <figcaption className="mt-2.5 text-sm font-semibold text-teal-dark">
                {t('founderAttribution')}
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  )
}
