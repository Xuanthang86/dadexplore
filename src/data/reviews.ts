import { Category } from './tours'

// SAMPLE DATA: Replace with verified guest reviews (Google, TripAdvisor, Facebook) before going live.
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
  {
    id: 'sample-a',
    name: 'Sample guest A',
    country: 'Australia',
    category: 'Ba Na Hills',
    text: 'Sample review: replace with a real guest review about the Ba Na Hills day trip and Golden Bridge tickets.',
    textVi: 'Đánh giá mẫu: thay bằng nhận xét thật của khách về tour Bà Nà Hills và trải nghiệm Cầu Vàng.',
    isSample: true,
  },
  {
    id: 'sample-b',
    name: 'Sample guest B',
    country: 'United Kingdom',
    category: 'Da Nang - Hue',
    text: 'Sample review: replace with a real guest review about the Hai Van Pass, Lap An Lagoon, and Hue Imperial City.',
    textVi: 'Đánh giá mẫu: thay bằng nhận xét thật của khách về cung đường đèo Hải Vân, đầm Lập An và Đại Nội Huế.',
    isSample: true,
  },
  {
    id: 'sample-c',
    name: 'Sample guest C',
    country: 'United States',
    category: 'Hoi An',
    text: 'Sample review: replace with a real guest review about Cam Thanh Coconut Village and Hoi An Lantern River.',
    textVi: 'Đánh giá mẫu: thay bằng nhận xét thật của khách về rừng dừa Cẩm Thanh và phố đèn lồng Hội An.',
    isSample: true,
  },
  {
    id: 'sample-d',
    name: 'Sample guest D',
    country: 'Germany',
    category: 'City Tours',
    text: 'Sample review: replace with a real guest review about the Da Nang City Tour and local driver hospitality.',
    textVi: 'Đánh giá mẫu: thay bằng nhận xét thật của khách về City Tour Đà Nẵng và sự hiếu khách của tài xế bản địa.',
    isSample: true,
  },
]
