export type Category = 'City Tours' | 'Ba Na Hills' | 'Da Nang – Hue' | 'Hoi An' | 'Central Regions' | 'Customized'
export const categories: Category[] = ['City Tours', 'Ba Na Hills', 'Da Nang – Hue', 'Hoi An', 'Central Regions', 'Customized']
export interface Tour { id: string; name: string; category: Category; price?: string; priceNote?: string; duration: string; summary: string; stops: string[]; hue: string }
export const tours: Tour[] = [
  { id: 'danang-city', name: 'Da Nang City Tour', category: 'City Tours', price: 'From $20/pax', duration: '4–5 hours', hue: 'from-teal to-teal-dark',
    summary: 'Pagodas, marble cliffs and the best of the riverfront, at a relaxed pace.',
    stops: ['Marble Mountains', 'Linh Ung Pagoda', 'My Khe Beach', 'Da Nang Cathedral', 'Han Market', 'Dragon Bridge', 'Vincom Plaza Da Nang'] },
  { id: 'bana-hills', name: 'Ba Na Hills Day Tour', category: 'Ba Na Hills', price: 'From $50/pax', priceNote: 'Ticket included', duration: 'Full day (8–9 hours)', hue: 'from-amber to-teal',
    summary: 'Cable car, Golden Bridge and the French Village, with tickets already sorted.',
    stops: ['Sun World Ba Na Hills', 'Golden Bridge', 'Le Jardin Flower Garden', 'Debay Wine Cellar', 'Linh Ung Pagoda Ba Na', 'French Village', 'Fantasy Park', 'Luna Castle'] },
  { id: 'hue-haivan', name: 'Da Nang – Hue via Hai Van Pass', category: 'Da Nang – Hue', price: 'From $30/pax', duration: 'Full day (10–11 hours)', hue: 'from-teal-dark to-ink',
    summary: 'The coastal pass, a lagoon stop and the imperial capital in one day.',
    stops: ['Lap An Lagoon', 'Pearl Shop experience', 'Hue Imperial City', 'Thien Mu Pagoda', 'Thuy Xuan Incense Village', 'Khai Dinh Tomb'] },
  { id: 'hoian', name: 'Hoi An Ancient Town', category: 'Hoi An', price: 'From $20/pax', duration: 'Half day or evening (5–6 hours)', hue: 'from-amber to-amber-soft',
    summary: 'Coconut boats by day, silk lanterns on the river by night.',
    stops: ['Cam Thanh Coconut Village', 'An Bang Beach', 'Hoi An Ancient Town', 'Fujian Assembly Hall', 'Tan Ky Old House', 'Japanese Covered Bridge', 'Ba Mu Temple Gate', 'Hoi An Night Market', 'Hoi An Lantern River'] },
  { id: 'combo', name: 'Da Nang – Hoi An – Hue Combo', category: 'Central Regions', duration: '3–5 days', hue: 'from-teal to-amber',
    summary: 'A multi-day private route with a car and driver-guide for the whole trip.',
    stops: ['Da Nang', 'Hoi An', 'Hai Van Pass', 'Hue', 'My Son Sanctuary (optional)'] },
  { id: 'custom', name: 'Your Own Itinerary', category: 'Customized', duration: 'You decide', hue: 'from-ink to-teal',
    summary: 'Tell us your dates, group size and interests; we plan the rest.',
    stops: ['Hue', 'My Son', 'Hai Van Pass', 'Sunrise hikes', 'Anything you ask for'] }
]
