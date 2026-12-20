import { Category } from './tours'
// DỮ LIỆU MẪU: thay bằng đánh giá thật (Google, TripAdvisor, Facebook) trước khi chạy chính thức.
export interface Review { name: string; country: string; category: Category; text: string }
export const reviews: Review[] = [
  { name: 'Sample guest A', country: 'Australia', category: 'Ba Na Hills', text: 'Sample review: replace with a real guest review about the Ba Na Hills day.' },
  { name: 'Sample guest B', country: 'United Kingdom', category: 'Da Nang – Hue', text: 'Sample review: replace with a real guest review about the Hai Van Pass day trip.' },
  { name: 'Sample guest C', country: 'United States', category: 'Hoi An', text: 'Sample review: replace with a real guest review about the Hoi An evening.' },
  { name: 'Sample guest D', country: 'Germany', category: 'City Tours', text: 'Sample review: replace with a real guest review about the Da Nang city tour.' }
]
