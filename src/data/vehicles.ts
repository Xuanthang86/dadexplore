import type { ServicePrice } from '../lib/pricing'

export interface Vehicle {
  id: string
  slug: string
  nameEn: string
  nameVi: string
  seats: 4 | 7 | 9 | 16
  passengersLabel: string
  passengersLabelVi: string
  luggageEn: string
  luggageVi: string
  examplesEn: string
  examplesVi: string
  image: string
  imageAlt: string
  serviceAreasEn: string[]
  serviceAreasVi: string[]
  featuresEn: string[]
  featuresVi: string[]
  pricing: ServicePrice
}

export const VEHICLE_IMG_CLASS =
  'h-full w-full object-cover brightness-[0.92] contrast-[1.08] saturate-[1.06] transition duration-300'

export function sanitizeVehicleImageUrl(rawUrl: string): string {
  if (!rawUrl || !rawUrl.includes('imagekit.io') || !rawUrl.includes('tr=')) return rawUrl
  try {
    const parsed = new URL(rawUrl)
    const tr = parsed.searchParams.get('tr')
    if (!tr) return rawUrl
    const tokens = tr
      .split(',')
      .map(t => t.trim())
      .filter(t => t && !/^e-sharpen\b/i.test(t))
    if (tokens.length > 0) {
      parsed.searchParams.set('tr', tokens.join(','))
    } else {
      parsed.searchParams.delete('tr')
    }
    return parsed.toString()
  } catch {
    return rawUrl
  }
}

export const vehicles: Vehicle[] = [
  {
    id: 'car-4',
    slug: 'private-4-seat-sedan',
    nameEn: '4-Seat Private Sedan',
    nameVi: 'Xe riêng 4 chỗ (Sedan)',
    seats: 4,
    passengersLabel: '1-3 guests comfortable',
    passengersLabelVi: '1-3 khách thoải mái',
    luggageEn: '2 large suitcases + 2 carry-ons',
    luggageVi: '2 vali lớn + 2 xách tay',
    examplesEn: 'Modern air-conditioned sedan',
    examplesVi: 'Sedan đời mới máy lạnh',
    image: '/images/fleet-cars.webp',
    imageAlt: 'Private white tour vehicle along My Khe Beach in Da Nang',
    serviceAreasEn: ['Da Nang Airport', 'Da Nang City', 'Hoi An', 'Ba Na Hills', 'Hue'],
    serviceAreasVi: ['Sân bay Đà Nẵng', 'Nội thành Đà Nẵng', 'Hội An', 'Bà Nà Hills', 'Huế'],
    featuresEn: ['Door-to-door pickup', 'Bottled water', 'No hidden stops'],
    featuresVi: ['Đón trả tận nơi', 'Nước suối miễn phí', 'Không ép mua sắm'],
    pricing: {
      mode: 'contact',
      unit: 'per_vehicle',
      noteEn: 'Exact rate depends on route distance (airport transfer, city day, or Da Nang - Hue).',
      noteVi: 'Giá cụ thể tùy cung đường (đưa đón sân bay, đi trong ngày hay Đà Nẵng - Huế).',
    },
  },
  {
    id: 'car-7',
    slug: 'private-7-seat-suv',
    nameEn: '7-Seat Family SUV / MPV',
    nameVi: 'Xe riêng 7 chỗ (SUV / MPV)',
    seats: 7,
    passengersLabel: '3-5 guests with luggage',
    passengersLabelVi: '3-5 khách kèm hành lý',
    luggageEn: '4 large suitcases + 2 carry-ons',
    luggageVi: '4 vali lớn + 2 xách tay',
    examplesEn: 'Spacious SUV or family MPV',
    examplesVi: 'SUV / MPV gia đình rộng rãi',
    image: '/images/fleet-cars.webp',
    imageAlt: 'Modern white SUV ready for private family tours near My Khe Beach Da Nang',
    serviceAreasEn: ['Da Nang Airport', 'Da Nang City', 'Hoi An', 'Ba Na Hills', 'Hai Van Pass', 'Hue'],
    serviceAreasVi: ['Sân bay Đà Nẵng', 'Nội thành Đà Nẵng', 'Hội An', 'Bà Nà Hills', 'Đèo Hải Vân', 'Huế'],
    featuresEn: ['Great for families with strollers', 'Flexible photo stops', 'Child seat on request'],
    featuresVi: ['Lý tưởng cho gia đình có trẻ nhỏ', 'Dừng chụp ảnh linh hoạt', 'Hỗ trợ ghế trẻ em khi yêu cầu'],
    pricing: {
      mode: 'contact',
      unit: 'per_vehicle',
      noteEn: 'Contact us for your exact route & schedule quote.',
      noteVi: 'Liên hệ để nhận báo giá chính xác theo tuyến đường và giờ đi.',
    },
  },
  {
    id: 'car-9',
    slug: 'private-9-seat-limousine',
    nameEn: '9-Seat Executive Van / Limousine',
    nameVi: 'Xe riêng 9 chỗ Limousine',
    seats: 9,
    passengersLabel: '5-8 guests premium comfort',
    passengersLabelVi: '5-8 khách thoải mái cao cấp',
    luggageEn: '6-7 suitcases',
    luggageVi: '6-7 vali',
    examplesEn: 'Reclining-seat executive van',
    examplesVi: 'Limousine ghế ngả rộng rãi',
    image: '/images/fleet-cars.webp',
    imageAlt: 'Private passenger van for comfortable Central Vietnam transfers',
    serviceAreasEn: ['Da Nang', 'Hoi An', 'Ba Na Hills', 'Hue', 'Chan May Port'],
    serviceAreasVi: ['Đà Nẵng', 'Hội An', 'Bà Nà Hills', 'Huế', 'Cảng Chân Mây'],
    featuresEn: ['Plush reclining seating', 'USB charging ports', 'Smooth long-distance rides'],
    featuresVi: ['Ghế ngả êm ái', 'Cổng sạc USB', 'Êm dịu cho đường dài'],
    pricing: {
      mode: 'contact',
      unit: 'per_vehicle',
      noteEn: 'Custom quote for multi-stop tours, airport transfers, or golf/family groups.',
      noteVi: 'Báo giá riêng cho nhóm gia đình, đưa đón sân bay hoặc lịch trình nhiều điểm.',
    },
  },
  {
    id: 'car-16',
    slug: 'private-16-seat-minibus',
    nameEn: '16-Seat Group Minibus',
    nameVi: 'Xe riêng 16 chỗ cho nhóm',
    seats: 16,
    passengersLabel: '8-14 guests with luggage',
    passengersLabelVi: '8-14 khách kèm hành lý',
    luggageEn: 'Up to 12 suitcases',
    luggageVi: 'Tối đa 12 vali',
    examplesEn: 'Air-conditioned tourist minibus',
    examplesVi: 'Minibus du lịch máy lạnh đời mới',
    image: '/images/fleet-cars.webp',
    imageAlt: 'Modern white 16-seat tourist van parked by Da Nang coastline',
    serviceAreasEn: ['Da Nang', 'Hoi An', 'Ba Na Hills', 'Hue', 'My Son Sanctuary'],
    serviceAreasVi: ['Đà Nẵng', 'Hội An', 'Bà Nà Hills', 'Huế', 'Thánh địa Mỹ Sơn'],
    featuresEn: ['Best value for larger groups', 'Spacious luggage area', 'Optional English-speaking guide'],
    featuresVi: ['Tiết kiệm cho đoàn đông', 'Khoang hành lý rộng', 'Tùy chọn hướng dẫn viên tiếng Anh'],
    pricing: {
      mode: 'contact',
      unit: 'per_vehicle',
      noteEn: 'Contact us with guest count and luggage details for an accurate quote.',
      noteVi: 'Liên hệ kèm số khách và hành lý để nhận báo giá chuẩn xác.',
    },
  },
]
