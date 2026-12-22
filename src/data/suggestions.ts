import type { ComboboxOption } from '../components/SearchableCombobox'

export const LOCATION_DATA: { vi: string; en: string; subVi: string; subEn: string; kw: string }[] = [
  { vi: 'Sân bay Quốc tế Đà Nẵng (DAD)', en: 'Da Nang International Airport (DAD)', subVi: 'Phường Hòa Cường, TP. Đà Nẵng • Đón/tiễn tận sảnh', subEn: 'Hoa Cuong Ward, Da Nang • Arrival/Departure gate pickup', kw: 'san bay dad airport flight hoa cuong hai chau' },
  { vi: 'Khu vực biển Mỹ Khê, Đà Nẵng', en: 'My Khe Beach Area, Da Nang', subVi: 'Phường An Hải & Ngũ Hành Sơn, TP. Đà Nẵng', subEn: 'An Hai & Ngu Hanh Son Wards, Da Nang', kw: 'my khe beach bien khach san an hai ngu hanh son phuoc my my an' },
  { vi: 'Khu phố du lịch An Thượng, Đà Nẵng', en: 'An Thuong Tourist Area, Da Nang', subVi: 'Phường Ngũ Hành Sơn, TP. Đà Nẵng', subEn: 'Ngu Hanh Son Ward, Da Nang', kw: 'an thuong my khe my an ngu hanh son' },
  { vi: 'Trung tâm TP. Đà Nẵng (Sông Hàn / Cầu Rồng)', en: 'Da Nang City Center (Han River / Dragon Bridge)', subVi: 'Phường Hải Châu, TP. Đà Nẵng • Gần chợ Hàn', subEn: 'Hai Chau Ward, Da Nang • Near Han Market', kw: 'trung tam song han cau rong hai chau cho han' },
  { vi: 'Phố cổ Hội An', en: 'Hoi An Ancient Town', subVi: 'Phường Hội An, TP. Đà Nẵng • Đón trả tận khách sạn', subEn: 'Hoi An Ward, Da Nang • Hotel pickup/drop-off', kw: 'hoi an ancient town pho co minh an quang nam' },
  { vi: 'Biển An Bàng, Hội An', en: 'An Bang Beach, Hoi An', subVi: 'Phường Hội An Tây, TP. Đà Nẵng • Khu resort & villa', subEn: 'Hoi An Tay Ward, Da Nang • Beach resorts & villas', kw: 'an bang hoi an tay beach cam an quang nam' },
  { vi: 'Bãi biển Cửa Đại, Hội An', en: 'Cua Dai Beach, Hoi An', subVi: 'Phường Hội An Đông, TP. Đà Nẵng • Gần bến tàu Cù Lao Chàm', subEn: 'Hoi An Dong Ward, Da Nang • Near Cham Islands pier', kw: 'cua dai hoi an dong cam thanh ben tau cu lao cham quang nam' },
  { vi: 'Sun World Bà Nà Hills', en: 'Sun World Ba Na Hills', subVi: 'Xã Bà Nà, TP. Đà Nẵng • Cổng cáp treo & Cầu Vàng', subEn: 'Ba Na Commune, Da Nang • Cable car & Golden Bridge', kw: 'ba na hills cau vang golden bridge hoa ninh hoa vang' },
  { vi: 'Ngũ Hành Sơn (Marble Mountains)', en: 'Marble Mountains', subVi: 'Phường Ngũ Hành Sơn, TP. Đà Nẵng', subEn: 'Ngu Hanh Son Ward, Da Nang • Scenic caves & pagodas', kw: 'ngu hanh son marble mountains hoa hai' },
  { vi: 'Bán đảo Sơn Trà / Chùa Linh Ứng', en: 'Son Tra Peninsula / Linh Ung Pagoda', subVi: 'Đường Hoàng Sa, phường Sơn Trà, TP. Đà Nẵng', subEn: 'Hoang Sa Rd, Son Tra Ward, Da Nang', kw: 'son tra linh ung tho quang intercontinental' },
  { vi: 'InterContinental Danang Sun Peninsula', en: 'InterContinental Danang Sun Peninsula', subVi: 'Phường Sơn Trà, TP. Đà Nẵng • Resort 5 sao', subEn: 'Son Tra Ward, Da Nang • 5-star resort', kw: 'intercontinental son tra tho quang resort' },
  { vi: 'Furama Resort Đà Nẵng', en: 'Furama Resort Da Nang', subVi: 'Đường Võ Nguyên Giáp, phường Ngũ Hành Sơn, TP. Đà Nẵng', subEn: 'Vo Nguyen Giap, Ngu Hanh Son Ward, Da Nang', kw: 'furama resort vo nguyen giap khue my' },
  { vi: 'Hyatt Regency Danang Resort & Spa', en: 'Hyatt Regency Danang Resort & Spa', subVi: 'Biển Non Nước, phường Ngũ Hành Sơn, TP. Đà Nẵng', subEn: 'Non Nuoc Beach, Ngu Hanh Son Ward, Da Nang', kw: 'hyatt regency non nuoc hoa hai resort' },
  { vi: 'Pullman Danang Beach Resort', en: 'Pullman Danang Beach Resort', subVi: 'Đường Võ Nguyên Giáp, phường Ngũ Hành Sơn, TP. Đà Nẵng', subEn: 'Vo Nguyen Giap, Ngu Hanh Son Ward, Da Nang', kw: 'pullman beach resort khue my' },
  { vi: 'Vinpearl Resort & Golf Nam Hội An', en: 'Vinpearl Resort & Golf Nam Hoi An', subVi: 'Xã Thăng An, TP. Đà Nẵng', subEn: 'Thang An Commune, Da Nang', kw: 'vinpearl vinwonders nam hoi an thang an binh minh thang binh quang nam' },
  { vi: 'Ga Đà Nẵng', en: 'Da Nang Railway Station', subVi: '791 Hải Phòng, phường Thanh Khê, TP. Đà Nẵng', subEn: '791 Hai Phong, Thanh Khe Ward, Da Nang', kw: 'ga da nang tau hoa train station thanh khe' },
  { vi: 'Trung tâm TP. Huế / Đại Nội', en: 'Hue City Center / Imperial City', subVi: 'Phường Phú Xuân, TP. Huế', subEn: 'Phu Xuan Ward, Hue City', kw: 'hue dai noi imperial city phu xuan thua thien' },
  { vi: 'Sân bay Phú Bài (HUI), Huế', en: 'Phu Bai Airport (HUI), Hue', subVi: 'Phường Phú Bài, TP. Huế • Sân bay Quốc tế Phú Bài', subEn: 'Phu Bai Ward, Hue City • International Airport', kw: 'phu bai hui airport hue huong thuy thua thien' },
  { vi: 'Vịnh Lăng Cô / Đầm Lập An', en: 'Lang Co Bay / Lap An Lagoon', subVi: 'Xã Chân Mây - Lăng Cô, TP. Huế • Chân đèo Hải Vân', subEn: 'Chan May - Lang Co Commune, Hue City • Foot of Hai Van Pass', kw: 'lang co lap an hai van chan may phu loc thua thien' },
  { vi: 'Thánh địa Mỹ Sơn', en: 'My Son Sanctuary', subVi: 'Xã Thu Bồn, TP. Đà Nẵng', subEn: 'Thu Bon Commune, Da Nang', kw: 'my son sanctuary thu bon duy phu duy xuyen quang nam' },
  { vi: 'Cảng Tiên Sa (Tàu du lịch biển)', en: 'Tien Sa Cruise Port, Da Nang', subVi: 'Phường Sơn Trà, TP. Đà Nẵng • Đón khách tàu biển', subEn: 'Son Tra Ward, Da Nang • Cruise ship terminal', kw: 'tien sa port cruise cang son tra tho quang' },
  { vi: 'Cảng Chân Mây (Huế)', en: 'Chan May Cruise Port, Hue', subVi: 'Xã Chân Mây - Lăng Cô, TP. Huế • Đón khách tàu biển', subEn: 'Chan May - Lang Co Commune, Hue City • Cruise terminal', kw: 'chan may port cruise cang hue phu loc thua thien' },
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
