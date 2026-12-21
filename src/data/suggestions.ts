import type { ComboboxOption } from '../components/SearchableCombobox'

export const LOCATION_DATA: { vi: string; en: string; subVi: string; subEn: string; kw: string }[] = [
  { vi: 'Sân bay Quốc tế Đà Nẵng (DAD)', en: 'Da Nang International Airport (DAD)', subVi: 'Sân bay Đà Nẵng • Đón/tiễn tận sảnh', subEn: 'Arrival/Departure gate pickup', kw: 'san bay dad airport flight' },
  { vi: 'Khu vực biển Mỹ Khê, Đà Nẵng', en: 'My Khe Beach Area, Da Nang', subVi: 'Khách sạn & resort ven biển Mỹ Khê', subEn: 'Beachfront hotels & resorts', kw: 'my khe beach bien khach san' },
  { vi: 'Khu phố du lịch An Thượng, Đà Nẵng', en: 'An Thuong Tourist Area, Da Nang', subVi: 'Gần biển Mỹ Khê, nhiều khách sạn & nhà hàng', subEn: 'Popular expat & hotel zone', kw: 'an thuong my khe' },
  { vi: 'Trung tâm TP. Đà Nẵng (Sông Hàn / Cầu Rồng)', en: 'Da Nang City Center (Han River / Dragon Bridge)', subVi: 'Quận Hải Châu, gần chợ Hàn', subEn: 'Hai Chau District, near Han Market', kw: 'trung tam song han cau rong hai chau cho han' },
  { vi: 'Phố cổ Hội An', en: 'Hoi An Ancient Town', subVi: 'Quảng Nam • Đón trả tận khách sạn', subEn: 'Quang Nam • Hotel pickup/drop-off', kw: 'hoi an ancient town pho co' },
  { vi: 'Biển An Bàng, Hội An', en: 'An Bang Beach, Hoi An', subVi: 'Khu resort & villa ven biển Hội An', subEn: 'Beach resorts & villas near Hoi An', kw: 'an bang hoi an beach' },
  { vi: 'Bãi biển Cửa Đại, Hội An', en: 'Cua Dai Beach, Hoi An', subVi: 'Gần bến tàu đi Cù Lao Chàm', subEn: 'Near Cham Islands pier', kw: 'cua dai ben tau cu lao cham' },
  { vi: 'Sun World Bà Nà Hills', en: 'Sun World Ba Na Hills', subVi: 'Cổng cáp treo • Cầu Vàng', subEn: 'Cable car station • Golden Bridge', kw: 'ba na hills cau vang golden bridge' },
  { vi: 'Ngũ Hành Sơn (Marble Mountains)', en: 'Marble Mountains', subVi: 'Quận Ngũ Hành Sơn, Đà Nẵng', subEn: 'Da Nang • Scenic caves & pagodas', kw: 'ngu hanh son marble mountains' },
  { vi: 'Bán đảo Sơn Trà / Chùa Linh Ứng', en: 'Son Tra Peninsula / Linh Ung Pagoda', subVi: 'Đường Hoàng Sa, Đà Nẵng', subEn: 'Hoang Sa road, Da Nang', kw: 'son tra linh ung intercontinental' },
  { vi: 'InterContinental Danang Sun Peninsula', en: 'InterContinental Danang Sun Peninsula', subVi: 'Resort 5 sao • Bán đảo Sơn Trà', subEn: '5-star resort • Son Tra Peninsula', kw: 'intercontinental son tra resort' },
  { vi: 'Furama Resort Đà Nẵng', en: 'Furama Resort Da Nang', subVi: 'Đường Võ Nguyên Giáp, Mỹ Khê', subEn: 'Vo Nguyen Giap, My Khe Beach', kw: 'furama resort vo nguyen giap' },
  { vi: 'Hyatt Regency Danang Resort & Spa', en: 'Hyatt Regency Danang Resort & Spa', subVi: 'Biển Non Nước, Ngũ Hành Sơn', subEn: 'Non Nuoc Beach, Da Nang', kw: 'hyatt regency non nuoc resort' },
  { vi: 'Pullman Danang Beach Resort', en: 'Pullman Danang Beach Resort', subVi: 'Đường Võ Nguyên Giáp, Đà Nẵng', subEn: 'Vo Nguyen Giap, Da Nang', kw: 'pullman beach resort' },
  { vi: 'Vinpearl Resort & Golf Nam Hội An', en: 'Vinpearl Resort & Golf Nam Hoi An', subVi: 'Bình Minh, Thăng Bình, Quảng Nam', subEn: 'Nam Hoi An area, Quang Nam', kw: 'vinpearl vinwonders nam hoi an' },
  { vi: 'Ga Đà Nẵng', en: 'Da Nang Railway Station', subVi: '791 Hải Phòng, Thanh Khê', subEn: '791 Hai Phong, Thanh Khe', kw: 'ga da nang tau hoa train station' },
  { vi: 'Trung tâm TP. Huế / Đại Nội', en: 'Hue City Center / Imperial City', subVi: 'Thừa Thiên Huế', subEn: 'Thua Thien Hue', kw: 'hue dai noi imperial city' },
  { vi: 'Sân bay Phú Bài (HUI), Huế', en: 'Phu Bai Airport (HUI), Hue', subVi: 'Sân bay Quốc tế Phú Bài', subEn: 'Hue International Airport', kw: 'phu bai hui airport hue' },
  { vi: 'Vịnh Lăng Cô / Đầm Lập An', en: 'Lang Co Bay / Lap An Lagoon', subVi: 'Chân đèo Hải Vân, Huế', subEn: 'Foot of Hai Van Pass, Hue', kw: 'lang co lap an hai van' },
  { vi: 'Thánh địa Mỹ Sơn', en: 'My Son Sanctuary', subVi: 'Duy Xuyên, Quảng Nam', subEn: 'Duy Xuyen, Quang Nam', kw: 'my son sanctuary' },
  { vi: 'Cảng Tiên Sa (Tàu du lịch biển)', en: 'Tien Sa Cruise Port, Da Nang', subVi: 'Đón khách tàu biển quốc tế', subEn: 'Cruise ship terminal pickup', kw: 'tien sa port cruise cang' },
  { vi: 'Cảng Chân Mây (Huế)', en: 'Chan May Cruise Port, Hue', subVi: 'Đón khách tàu biển quốc tế', subEn: 'Hue cruise terminal pickup', kw: 'chan may port cruise cang hue' },
]

export const COUNTRY_DATA: { vi: string; en: string; kw: string }[] = [
  { vi: 'Việt Nam', en: 'Vietnam', kw: 'vn vietnam viet nam' },
  { vi: 'Úc', en: 'Australia', kw: 'au australia uc' },
  { vi: 'Singapore', en: 'Singapore', kw: 'sg singapore' },
  { vi: 'Malaysia', en: 'Malaysia', kw: 'my malaysia malay' },
  { vi: 'Hàn Quốc', en: 'South Korea', kw: 'kr korea han quoc' },
  { vi: 'Nhật Bản', en: 'Japan', kw: 'jp japan nhat ban' },
  { vi: 'Trung Quốc', en: 'China', kw: 'cn china trung quoc' },
  { vi: 'Đài Loan', en: 'Taiwan', kw: 'tw taiwan dai loan' },
  { vi: 'Hồng Kông', en: 'Hong Kong', kw: 'hk hong kong' },
  { vi: 'Thái Lan', en: 'Thailand', kw: 'th thailand thai lan' },
  { vi: 'Indonesia', en: 'Indonesia', kw: 'id indonesia indo' },
  { vi: 'Philippines', en: 'Philippines', kw: 'ph philippines pinoy' },
  { vi: 'Ấn Độ', en: 'India', kw: 'in india an do' },
  { vi: 'Anh', en: 'United Kingdom', kw: 'uk gb england britain anh' },
  { vi: 'Hoa Kỳ (Mỹ)', en: 'United States', kw: 'us usa america my hoa ky' },
  { vi: 'Canada', en: 'Canada', kw: 'ca canada' },
  { vi: 'New Zealand', en: 'New Zealand', kw: 'nz new zealand' },
  { vi: 'Pháp', en: 'France', kw: 'fr france phap' },
  { vi: 'Đức', en: 'Germany', kw: 'de germany duc' },
  { vi: 'Tây Ban Nha', en: 'Spain', kw: 'es spain tay ban nha' },
  { vi: 'Ý', en: 'Italy', kw: 'it italy y' },
  { vi: 'Hà Lan', en: 'Netherlands', kw: 'nl netherlands holland ha lan' },
  { vi: 'Ba Lan', en: 'Poland', kw: 'pl poland ba lan' },
  { vi: 'Thụy Sĩ', en: 'Switzerland', kw: 'ch switzerland thuy si' },
  { vi: 'Thụy Điển', en: 'Sweden', kw: 'se sweden thuy dien' },
  { vi: 'Na Uy', en: 'Norway', kw: 'no norway na uy' },
  { vi: 'Đan Mạch', en: 'Denmark', kw: 'dk denmark dan mach' },
  { vi: 'Bỉ', en: 'Belgium', kw: 'be belgium bi' },
  { vi: 'Áo', en: 'Austria', kw: 'at austria ao' },
  { vi: 'Ireland', en: 'Ireland', kw: 'ie ireland' },
  { vi: 'Nga', en: 'Russia', kw: 'ru russia nga' },
  { vi: 'UAE', en: 'United Arab Emirates', kw: 'ae uae dubai abu dhabi' },
  { vi: 'Ả Rập Xê Út', en: 'Saudi Arabia', kw: 'sa saudi arabia' },
  { vi: 'Brunei', en: 'Brunei', kw: 'bn brunei' },
  { vi: 'Campuchia', en: 'Cambodia', kw: 'kh cambodia campuchia' },
  { vi: 'Lào', en: 'Laos', kw: 'la laos lao' },
  { vi: 'Brazil', en: 'Brazil', kw: 'br brazil' },
  { vi: 'Mexico', en: 'Mexico', kw: 'mx mexico' },
  { vi: 'Nam Phi', en: 'South Africa', kw: 'za south africa nam phi' },
]

export function getLocationOptions(lang: 'vi' | 'en'): ComboboxOption[] {
  return LOCATION_DATA.map(loc => ({
    value: lang === 'vi' ? loc.vi : loc.en,
    label: lang === 'vi' ? loc.vi : loc.en,
    sublabel: lang === 'vi' ? loc.subVi : loc.subEn,
    keywords: `${loc.en} ${loc.vi} ${loc.kw}`,
  }))
}

export function getCountryOptions(lang: 'vi' | 'en'): ComboboxOption[] {
  return COUNTRY_DATA.map(c => ({
    value: lang === 'vi' ? c.vi : c.en,
    label: lang === 'vi' ? `${c.vi} (${c.en})` : c.en,
    keywords: `${c.en} ${c.vi} ${c.kw}`,
  }))
}
