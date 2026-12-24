import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { DateField } from '../components/DateField'
import { DropdownIcon, SelectField } from '../components/DropdownIcon'
import PriceDisplay from '../components/PriceDisplay'
import { ComboboxOption, SearchableCombobox } from '../components/SearchableCombobox'
import { SITE } from '../config'
import { getCountryOptions, getLocationOptions } from '../data/suggestions'
import { Tour } from '../data/tours'
import { Vehicle } from '../data/vehicles'
import { getAdAttribution, trackEvent } from '../lib/analytics'
import { todayIsoLocal } from '../lib/adminI18n'
import { createBooking } from '../lib/api'
import { useI18n } from '../lib/i18n'
import { getPhoneValidationMessage, isValidPhone, shouldShowPhoneWarning } from '../lib/phone'
import { estimateBookingPrice, formatMoney, isWeekendDate, ServicePrice } from '../lib/pricing'
import { sendLead, wa } from '../lib/share'
import type { ServiceType } from '../lib/types'

export interface BookingSelection {
  serviceType: ServiceType
  tourId?: string
  vehicleSeats?: string
  nonce: number
}

interface BuilderProps {
  tours: Tour[]
  vehicles: Vehicle[]
  selection: BookingSelection | null
  settings?: Record<string, string>
  onNavigate?: (path: string, hash?: string) => void
}

const INTEREST_OPTIONS: { id: string; vi: string; en: string }[] = [
  { id: 'Da Nang City Tour', vi: 'Tour nội thành Đà Nẵng', en: 'Da Nang City Tour' },
  { id: 'Ba Na Hills', vi: 'Bà Nà Hills', en: 'Ba Na Hills' },
  { id: 'Hai Van Pass & Hue', vi: 'Đèo Hải Vân & Huế', en: 'Hai Van Pass & Hue' },
  { id: 'Hoi An Ancient Town', vi: 'Phố cổ Hội An', en: 'Hoi An Ancient Town' },
  { id: 'My Son Sanctuary', vi: 'Thánh địa Mỹ Sơn', en: 'My Son Sanctuary' },
  { id: 'Sunrise hikes', vi: 'Ngắm bình minh', en: 'Sunrise hikes' },
  { id: 'Halal / local food', vi: 'Ẩm thực bản địa / Halal', en: 'Halal / local food' },
]

const SUGGESTED_ADDONS: { en: string; vi: string; noteVi: string; noteEn: string }[] = [
  {
    en: 'English-speaking local guide',
    vi: 'Hướng dẫn viên tiếng Anh bản địa',
    noteVi: 'Thuyết minh sâu văn hóa & hỗ trợ chụp ảnh',
    noteEn: 'Local stories, culture & photo support',
  },
  {
    en: 'Child safety seat',
    vi: 'Ghế an toàn cho trẻ em',
    noteVi: 'Phù hợp bé từ 1-6 tuổi',
    noteEn: 'Suitable for kids ages 1-6',
  },
  {
    en: 'Priority ticket assistance',
    vi: 'Hỗ trợ mua vé cáp treo / tham quan trước',
    noteVi: 'Tiết kiệm thời gian xếp hàng',
    noteEn: 'Skip ticket counter queues',
  },
  {
    en: 'Local / Halal lunch stop',
    vi: 'Bố trí quán ăn đặc sản / Halal',
    noteVi: 'Gợi ý quán ngon giá hợp lý theo yêu cầu',
    noteEn: 'Curated local or Halal dining stop',
  },
  {
    en: 'Photo & short video assistance',
    vi: 'Hỗ trợ chụp ảnh & quay video kỷ niệm',
    noteVi: 'Gợi ý góc chụp đẹp tại các điểm dừng',
    noteEn: 'Help with scenic photo spots along the way',
  },
  {
    en: '4G Vietnam eSIM / SIM card',
    vi: 'Hỗ trợ SIM / eSIM 4G du lịch',
    noteVi: 'Kết nối internet ngay khi đến Đà Nẵng',
    noteEn: 'Stay connected on arrival in Da Nang',
  },
  {
    en: 'Airport pickup / drop-off combo',
    vi: 'Kết hợp đón hoặc tiễn sân bay',
    noteVi: 'Tiện lợi cho ngày đến hoặc ngày về',
    noteEn: 'Convenient for arrival or departure day',
  },
  {
    en: 'Wheelchair / senior-friendly pace',
    vi: 'Hỗ trợ xe lăn / lịch trình nhẹ nhàng cho người lớn tuổi',
    noteVi: 'Điểm dừng dễ di chuyển, hạn chế leo dốc',
    noteEn: 'Accessible stops and relaxed timing',
  },
]

function parseSeatCount(label: string): number {
  const m = label.match(/\d+/)
  return m ? Number(m[0]) : 4
}

export default function Builder({ tours, vehicles, selection, settings, onNavigate }: BuilderProps) {
  const { t, lang, currency } = useI18n()
  const activeRate = Number(settings?.usd_to_vnd) || SITE.usdToVnd
  const activeWa = settings?.whatsapp_number || SITE.whatsapp
  const activeEmail = settings?.contact_email || SITE.email

  const [serviceType, setServiceType] = useState<ServiceType>('tour')
  const [tourId, setTourId] = useState<string>(tours[0]?.id ?? '')
  const [travelDate, setTravelDate] = useState('')
  const [adults, setAdults] = useState(2)
  const [adultsText, setAdultsText] = useState('2')
  const [children, setChildren] = useState(0)
  const [childrenText, setChildrenText] = useState('0')
  const [vehicleSeats, setVehicleSeats] = useState<number>(4)
  const [pickupLocation, setPickupLocation] = useState('')
  const [dropoffLocation, setDropoffLocation] = useState('')
  const [flightNumber, setFlightNumber] = useState('')
  const [arrivalTime, setArrivalTime] = useState('')
  const [luggageCount, setLuggageCount] = useState(2)
  const [luggageText, setLuggageText] = useState('2')

  const handleCountChange = (
    raw: string,
    min: number,
    max: number,
    setText: (v: string) => void,
    setNum: (n: number) => void
  ) => {
    const digitsOnly = raw.replace(/\D/g, '')
    if (!digitsOnly) {
      setText('')
      setNum(min)
      return
    }
    // Strip leading zeros (e.g. "02" -> "2", "00" -> "0")
    const normalized = digitsOnly.replace(/^0+(?=\d)/, '')
    const parsed = Number(normalized)
    const clamped = Math.min(max, parsed)
    setText(String(clamped))
    setNum(Math.max(min, clamped))
  }

  const commitCount = (
    text: string,
    min: number,
    max: number,
    setText: (v: string) => void,
    setNum: (n: number) => void
  ) => {
    const parsed = parseInt(text, 10)
    const safe = Number.isNaN(parsed) ? min : Math.min(max, Math.max(min, parsed))
    setNum(safe)
    setText(String(safe))
  }

  const stepCount = (
    current: number,
    delta: number,
    min: number,
    max: number,
    setText: (v: string) => void,
    setNum: (n: number) => void
  ) => {
    const next = Math.min(max, Math.max(min, current + delta))
    setNum(next)
    setText(String(next))
  }
  const [optionalServices, setOptionalServices] = useState<string[]>([])
  const [addonsOpen, setAddonsOpen] = useState(false)
  const [interests, setInterests] = useState<string[]>([])
  const [interestsOpen, setInterestsOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [customerCountry, setCustomerCountry] = useState('')
  const [budget, setBudget] = useState('')
  const [notes, setNotes] = useState('')

  const [isHoliday, setIsHoliday] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const [error, setError] = useState('')
  const [confirmation, setConfirmation] = useState<{
    bookingCode: string
    savedToDb: boolean
    message: string
    note: string
  } | null>(null)
  const [copied, setCopied] = useState(false)
  const addonsRef = useRef<HTMLDivElement>(null)
  const interestsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node
      if (addonsRef.current && !addonsRef.current.contains(target)) {
        setAddonsOpen(false)
      }
      if (interestsRef.current && !interestsRef.current.contains(target)) {
        setInterestsOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    if (!reviewing && !confirmation) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        setReviewing(false)
        setConfirmation(null)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [reviewing, confirmation, submitting])

  const locationOptions = useMemo<ComboboxOption[]>(() => getLocationOptions(lang), [lang])

  const countryOptions = useMemo<ComboboxOption[]>(() => getCountryOptions(lang), [lang])

  const seatOptions = useMemo(() => {
    const nums = vehicles.map(v => v.seats)
    return nums.length > 0 ? nums : [4, 7, 9, 16]
  }, [vehicles])

  const formatVehicleLabel = (seats: number) => (lang === 'vi' ? `Xe ${seats} chỗ` : `${seats} seats`)
  const vehicleType = formatVehicleLabel(vehicleSeats)
  const vehicleStorageValue = `${vehicleSeats} seats`

  useEffect(() => {
    if (!selection) return
    setServiceType(selection.serviceType)
    if (selection.tourId) setTourId(selection.tourId)
    if (selection.vehicleSeats) setVehicleSeats(parseSeatCount(selection.vehicleSeats))
    setOptionalServices([])
    setConfirmation(null)
    setReviewing(false)
    setError('')
    setIdempotencyKey('')
  }, [selection])

  const selectedTour = useMemo(
    () => tours.find(x => x.id === tourId) ?? tours[0],
    [tours, tourId]
  )

  const activeVehicle = useMemo(
    () => vehicles.find(v => v.seats === vehicleSeats) ?? vehicles[0],
    [vehicles, vehicleSeats]
  )

  const activePrice: ServicePrice = useMemo(() => {
    if (serviceType === 'tour' && selectedTour) return selectedTour.pricing
    if (serviceType === 'private_car' && activeVehicle) return activeVehicle.pricing
    return { mode: 'contact', unit: 'package' }
  }, [serviceType, selectedTour, activeVehicle])

  const activeServiceName = useMemo(() => {
    if (serviceType === 'tour' && selectedTour) {
      return lang === 'vi' ? selectedTour.nameVi : selectedTour.name
    }
    if (serviceType === 'private_car') {
      return lang === 'vi' ? `Thuê xe riêng (${vehicleSeats} chỗ)` : `Private Car (${vehicleSeats} seats)`
    }
    if (serviceType === 'airport_transfer') {
      return lang === 'vi'
        ? `Đưa đón sân bay Đà Nẵng DAD (${vehicleSeats} chỗ)`
        : `Da Nang Airport (DAD) Transfer (${vehicleSeats} seats)`
    }
    return lang === 'vi' ? 'Thiết kế hành trình miền Trung riêng' : 'Customized Central Vietnam Trip'
  }, [serviceType, selectedTour, vehicleSeats, lang])

  const isWeekend = isWeekendDate(travelDate)

  const estimate = useMemo(
    () =>
      estimateBookingPrice({
        price: activePrice,
        adults,
        children,
        extrasUsd: 0,
        isWeekend,
        isHoliday,
        currency,
        usdToVnd: activeRate,
      }),
    [activePrice, adults, children, isWeekend, isHoliday, currency, activeRate]
  )

  const tourAddons = useMemo(() => {
    if (serviceType !== 'tour' || !selectedTour) return []
    return selectedTour.optionalServices.map(opt => ({
      en: opt.nameEn,
      vi: opt.nameVi,
      noteVi: '',
      noteEn: '',
    }))
  }, [serviceType, selectedTour])

  const extraSuggestedAddons = useMemo(() => {
    const existingKeys = new Set(tourAddons.map(a => a.en.toLowerCase()))
    return SUGGESTED_ADDONS.filter(s => !existingKeys.has(s.en.toLowerCase()))
  }, [tourAddons])

  const allAddonLookup = useMemo(() => {
    const map = new Map<string, string>()
    for (const opt of tourAddons) map.set(opt.en, lang === 'vi' ? opt.vi : opt.en)
    for (const opt of SUGGESTED_ADDONS) {
      if (!map.has(opt.en)) map.set(opt.en, lang === 'vi' ? opt.vi : opt.en)
    }
    return map
  }, [tourAddons, lang])

  const selectedAddonLabels = useMemo(
    () => optionalServices.map(en => allAddonLookup.get(en) ?? en),
    [optionalServices, allAddonLookup]
  )

  const selectedInterestLabels = useMemo(
    () =>
      interests.map(id => {
        const found = INTEREST_OPTIONS.find(x => x.id === id)
        if (!found) return id
        return lang === 'vi' ? found.vi : found.en
      }),
    [interests, lang]
  )

  const buildMessage = (bookingCode?: string) => {
    if (lang === 'vi') {
      return [
        bookingCode
          ? `Xin chào DAD Explore! Mã tham chiếu: ${bookingCode}`
          : 'Xin chào DAD Explore! Tôi muốn hỏi thông tin đặt dịch vụ.',
        `Dịch vụ: ${activeServiceName}`,
        `Ngày đi: ${travelDate || 'Linh hoạt'}`,
        `Số khách: ${adults} người lớn${children > 0 ? `, ${children} trẻ em` : ''}`,
        `Loại xe: ${vehicleType}`,
        pickupLocation ? `Điểm đón: ${pickupLocation}` : '',
        dropoffLocation ? `Điểm trả: ${dropoffLocation}` : '',
        serviceType === 'airport_transfer' && flightNumber ? `Chuyến bay: ${flightNumber}` : '',
        serviceType === 'airport_transfer' && arrivalTime ? `Giờ đón: ${arrivalTime}` : '',
        serviceType === 'airport_transfer' ? `Hành lý: ${luggageCount} kiện` : '',
        selectedAddonLabels.length > 0 ? `Dịch vụ bổ sung: ${selectedAddonLabels.join(', ')}` : '',
        serviceType === 'custom' && selectedInterestLabels.length > 0
          ? `Quan tâm: ${selectedInterestLabels.join(', ')}`
          : '',
        estimate.isContact
          ? 'Chi phí: Liên hệ báo giá'
          : `Ước tính khởi điểm: ${estimate.formattedTotal} (${currency}) - xác nhận lại trước khi chốt`,
        `Họ tên: ${customerName || '-'}`,
        `Điện thoại / WhatsApp: ${customerPhone || '-'}`,
        customerEmail ? `Thư điện tử: ${customerEmail}` : '',
        customerCountry ? `Quốc gia: ${customerCountry}` : '',
        budget ? `Ngân sách: ${budget}` : '',
        notes ? `Ghi chú: ${notes}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    }

    return [
      bookingCode
        ? `Hi DAD Explore! Booking Ref: ${bookingCode}`
        : `Hi DAD Explore! I'd like to inquire about a booking.`,
      `Service: ${activeServiceName}`,
      `Date: ${travelDate || 'Flexible'}`,
      `Guests: ${adults} adult(s)${children > 0 ? `, ${children} child(ren)` : ''}`,
      `Vehicle: ${vehicleType}`,
      pickupLocation ? `Pickup: ${pickupLocation}` : '',
      dropoffLocation ? `Drop-off: ${dropoffLocation}` : '',
      serviceType === 'airport_transfer' && flightNumber ? `Flight: ${flightNumber}` : '',
      serviceType === 'airport_transfer' && arrivalTime ? `Arrival: ${arrivalTime}` : '',
      serviceType === 'airport_transfer' ? `Luggage: ${luggageCount} bag(s)` : '',
      selectedAddonLabels.length > 0 ? `Add-ons: ${selectedAddonLabels.join(', ')}` : '',
      serviceType === 'custom' && selectedInterestLabels.length > 0
        ? `Interests: ${selectedInterestLabels.join(', ')}`
        : '',
      estimate.isContact
        ? 'Price: Contact for quote'
        : `Estimated starting total: ${estimate.formattedTotal} (${currency}) - to confirm`,
      `Name: ${customerName || '-'}`,
      `Phone / WhatsApp: ${customerPhone || '-'}`,
      customerEmail ? `Email: ${customerEmail}` : '',
      customerCountry ? `Country: ${customerCountry}` : '',
      budget ? `Budget note: ${budget}` : '',
      notes ? `Notes: ${notes}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  const previewMsg = buildMessage(confirmation?.bookingCode)

  const toggleItem = (list: string[], setter: (v: string[]) => void, value: string) => {
    setter(list.includes(value) ? list.filter(item => item !== value) : [...list, value])
  }

  const handleStepOne = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setConfirmation(null)

    if (!customerName.trim() || !customerPhone.trim()) {
      setError(
        lang === 'vi'
          ? 'Vui lòng nhập họ tên và số điện thoại/WhatsApp.'
          : 'Please enter your name and phone / WhatsApp number.'
      )
      return
    }
    if (!isValidPhone(customerPhone)) {
      setPhoneTouched(true)
      setError(getPhoneValidationMessage(lang))
      return
    }
    if (!idempotencyKey) {
      setIdempotencyKey(`bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`)
    }
    setReviewing(true)
  }

  const handleConfirmSubmit = async () => {
    setError('')
    setSubmitting(true)
    const key = idempotencyKey || `bk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
    if (!idempotencyKey) setIdempotencyKey(key)

    const payload = {
      serviceType,
      tourId: serviceType === 'tour' ? selectedTour?.id : undefined,
      tourName: activeServiceName,
      travelDate: travelDate || undefined,
      adults,
      children,
      vehicleType: vehicleStorageValue,
      pickupLocation: pickupLocation || undefined,
      dropoffLocation: dropoffLocation || undefined,
      flightNumber: serviceType === 'airport_transfer' ? flightNumber || undefined : undefined,
      arrivalTime: serviceType === 'airport_transfer' ? arrivalTime || undefined : undefined,
      luggageCount: serviceType === 'airport_transfer' ? luggageCount : undefined,
      optionalServices:
        serviceType === 'custom'
          ? [...optionalServices, ...interests]
          : optionalServices,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim() || undefined,
      customerPhone: customerPhone.trim(),
      customerCountry: customerCountry.trim() || undefined,
      budget: budget.trim() || undefined,
      notes: notes.trim() || undefined,
      currency,
      estimatedTotalUsd: estimate.isContact ? null : estimate.totalUsd,
      priceMode: activePrice.mode,
      lang,
      attribution: getAdAttribution(),
      idempotencyKey: key,
    }

    const res = await createBooking(payload)
    setSubmitting(false)
    setReviewing(false)

    if (res.ok && res.data) {
      trackEvent('generate_lead', {
        service_type: serviceType,
        booking_code: res.data.bookingCode,
        currency,
      })
      setConfirmation({
        bookingCode: res.data.bookingCode,
        savedToDb: true,
        message: buildMessage(res.data.bookingCode),
        note:
          lang === 'vi'
            ? 'Yêu cầu đã được lưu vào hệ thống DAD Explore. Bạn có thể lưu mã này để tra cứu tiến độ hoặc gửi thêm qua WhatsApp để được phản hồi nhanh nhất.'
            : 'Saved to DAD Explore’s booking database. Keep this code to track your status or send the summary on WhatsApp for the fastest reply.',
      })
      setIdempotencyKey('')
      return
    }

    if (SITE.webhook) {
      const webhookOk = await sendLead({ type: 'booking', ...payload, message: buildMessage() })
      if (webhookOk) {
        setConfirmation({
          bookingCode: 'WH-' + Date.now().toString(36).toUpperCase(),
          savedToDb: true,
          message: buildMessage(),
          note: t('webhookSent'),
        })
        setIdempotencyKey('')
        return
      }
    }

    setConfirmation({
      bookingCode: `DRAFT-${Date.now().toString(36).slice(-5).toUpperCase()}`,
      savedToDb: false,
      message: buildMessage(),
      note:
        lang === 'vi'
          ? 'Môi trường xem trước này chưa kết nối máy chủ đặt tour. Chưa có dữ liệu giả nào được lưu - hãy bấm gửi WhatsApp hoặc thư điện tử bên dưới để gửi yêu cầu trực tiếp.'
          : 'This static preview is not yet connected to the live booking database. Nothing was faked - click WhatsApp or Email below to send your request directly.',
    })
  }

  const copyMsg = async (text?: string) => {
    try {
      await navigator.clipboard.writeText(text ?? previewMsg)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const input =
    'mt-1 block min-h-[2.75rem] w-full min-w-0 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-left text-sm text-ink leading-normal transition focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20'
  const inputCompact =
    'mt-1 block min-h-[2.75rem] w-full min-w-0 rounded-lg border border-ink/15 bg-white px-2.5 py-2 text-left text-sm text-ink leading-normal transition focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 sm:px-3.5'
  const tabs: { value: ServiceType; en: string; vi: string }[] = [
    { value: 'tour', en: 'Combo Tour', vi: 'Đặt Tour' },
    { value: 'private_car', en: 'Private Car', vi: 'Thuê xe riêng' },
    { value: 'airport_transfer', en: 'Airport Transfer (DAD)', vi: 'Đưa đón sân bay DAD' },
    { value: 'custom', en: 'Custom Trip', vi: 'Thiết kế riêng' },
  ]

  return (
    <section id="booking" className="w-full overflow-x-clip bg-sand py-10 md:py-14">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Đặt dịch vụ & Báo giá' : 'Booking Engine & Trip Builder'}
          </p>
          <h2 className="mt-2 text-2xl font-bold text-ink md:text-4xl">
            {lang === 'vi' ? 'Đặt tour, xe riêng hoặc đưa đón sân bay' : 'Book a Tour, Private Car, or Custom Trip'}
          </h2>
          <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80 md:text-base">
            {lang === 'vi'
              ? 'Chọn dịch vụ, kiểm tra mức giá cụ thể (hoặc Liên hệ cho gói thiết kế riêng), xác nhận thông tin và gửi yêu cầu - hệ thống tạo mã tham chiếu và soạn sẵn tin nhắn WhatsApp.'
              : 'Pick your service, review the transparent estimate (or Contact quote for custom routes), confirm your details, and submit to generate a booking reference and ready-to-send WhatsApp message.'}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <label htmlFor="booking-service-select" className="text-sm font-semibold text-teal-dark">
            {lang === 'vi' ? 'Loại dịch vụ:' : 'Service type:'}
          </label>
          <div className="relative w-full max-w-xs">
            <select
              id="booking-service-select"
              value={serviceType}
              onChange={e => {
                setServiceType(e.target.value as ServiceType)
                setConfirmation(null)
                setReviewing(false)
              }}
              className="w-full appearance-none rounded-xl border border-teal/25 bg-white px-4 py-2.5 pr-10 text-sm font-semibold text-ink shadow-sm transition hover:border-teal focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            >
              {tabs.map(tab => (
                <option key={tab.value} value={tab.value}>
                  {lang === 'vi' ? tab.vi : tab.en}
                </option>
              ))}
            </select>
            <DropdownIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
          </div>
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleStepOne} className="min-w-0 space-y-5 rounded-2xl border border-ink/10 bg-ivory p-5 shadow-sm sm:p-6 lg:col-span-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {serviceType === 'tour' && (
                <label className="col-span-2 text-sm font-semibold text-ink">
                  {lang === 'vi' ? 'Chọn tour' : 'Select tour'}
                  <SelectField
                    className={input}
                    value={tourId}
                    onChange={e => {
                      setTourId(e.target.value)
                      setOptionalServices([])
                      setReviewing(false)
                    }}
                  >
                    {tours.map(item => (
                      <option key={item.id} value={item.id}>
                        {lang === 'vi' ? item.nameVi : item.name}
                      </option>
                    ))}
                  </SelectField>
                </label>
              )}

              <div className="block min-w-0 text-sm font-semibold text-ink">
                <label htmlFor="booking-travel-date" className="block truncate">
                  {lang === 'vi' ? 'Ngày đi dự kiến' : 'Preferred date'}
                </label>
                <DateField
                  id="booking-travel-date"
                  min={todayIsoLocal()}
                  className={inputCompact}
                  value={travelDate}
                  onChange={setTravelDate}
                />
              </div>

              <label className="min-w-0 text-sm font-semibold text-ink">
                <span className="block truncate">{lang === 'vi' ? 'Loại xe riêng' : 'Vehicle size'}</span>
                <SelectField
                  className={inputCompact}
                  value={vehicleSeats}
                  onChange={e => setVehicleSeats(Number(e.target.value))}
                >
                  {seatOptions.map(seats => (
                    <option key={seats} value={seats}>
                      {formatVehicleLabel(seats)}
                    </option>
                  ))}
                </SelectField>
              </label>

              <div className="min-w-0 text-sm font-semibold text-ink">
                <label htmlFor="booking-adults" className="block truncate">
                  {lang === 'vi' ? 'Người lớn' : 'Adults'}
                </label>
                <div className="mt-1 flex min-h-[2.75rem] w-full items-center overflow-hidden rounded-lg border border-ink/15 bg-white transition focus-within:border-teal focus-within:ring-2 focus-within:ring-teal/20">
                  <button
                    type="button"
                    aria-label={lang === 'vi' ? 'Giảm số người lớn' : 'Decrease adults'}
                    disabled={adults <= 1}
                    onClick={() => stepCount(adults, -1, 1, 40, setAdultsText, setAdults)}
                    className="flex h-full min-h-[2.75rem] w-9 shrink-0 items-center justify-center border-r border-ink/10 text-base font-bold text-teal-dark transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-35 sm:w-10"
                  >
                    −
                  </button>
                  <input
                    id="booking-adults"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    className="w-full min-w-0 bg-transparent px-1 py-2 text-center text-sm font-semibold text-ink focus:outline-none sm:px-3"
                    value={adultsText}
                    onFocus={e => e.currentTarget.select()}
                    onChange={e => handleCountChange(e.target.value, 1, 40, setAdultsText, setAdults)}
                    onBlur={() => commitCount(adultsText, 1, 40, setAdultsText, setAdults)}
                  />
                  <button
                    type="button"
                    aria-label={lang === 'vi' ? 'Tăng số người lớn' : 'Increase adults'}
                    disabled={adults >= 40}
                    onClick={() => stepCount(adults, 1, 1, 40, setAdultsText, setAdults)}
                    className="flex h-full min-h-[2.75rem] w-9 shrink-0 items-center justify-center border-l border-ink/10 text-base font-bold text-teal-dark transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-35 sm:w-10"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="min-w-0 text-sm font-semibold text-ink">
                <label htmlFor="booking-children" className="block truncate">
                  {lang === 'vi' ? 'Trẻ em' : 'Children'}
                </label>
                <div className="mt-1 flex min-h-[2.75rem] w-full items-center overflow-hidden rounded-lg border border-ink/15 bg-white transition focus-within:border-teal focus-within:ring-2 focus-within:ring-teal/20">
                  <button
                    type="button"
                    aria-label={lang === 'vi' ? 'Giảm số trẻ em' : 'Decrease children'}
                    disabled={children <= 0}
                    onClick={() => stepCount(children, -1, 0, 20, setChildrenText, setChildren)}
                    className="flex h-full min-h-[2.75rem] w-9 shrink-0 items-center justify-center border-r border-ink/10 text-base font-bold text-teal-dark transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-35 sm:w-10"
                  >
                    −
                  </button>
                  <input
                    id="booking-children"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    className="w-full min-w-0 bg-transparent px-1 py-2 text-center text-sm font-semibold text-ink focus:outline-none sm:px-3"
                    value={childrenText}
                    onFocus={e => e.currentTarget.select()}
                    onChange={e => handleCountChange(e.target.value, 0, 20, setChildrenText, setChildren)}
                    onBlur={() => commitCount(childrenText, 0, 20, setChildrenText, setChildren)}
                  />
                  <button
                    type="button"
                    aria-label={lang === 'vi' ? 'Tăng số trẻ em' : 'Increase children'}
                    disabled={children >= 20}
                    onClick={() => stepCount(children, 1, 0, 20, setChildrenText, setChildren)}
                    className="flex h-full min-h-[2.75rem] w-9 shrink-0 items-center justify-center border-l border-ink/10 text-base font-bold text-teal-dark transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-35 sm:w-10"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="col-span-2 text-sm font-semibold text-ink sm:col-span-1">
                <label htmlFor="pickup-location">
                  {lang === 'vi' ? 'Điểm đón / khách sạn' : 'Pickup location / hotel'}
                </label>
                <SearchableCombobox
                  id="pickup-location"
                  value={pickupLocation}
                  onChange={setPickupLocation}
                  options={locationOptions}
                  inputClassName={input}
                  suggestedLabel={lang === 'vi' ? 'Điểm đón gợi ý' : 'Suggested pickups'}
                  emptyText={
                    lang === 'vi'
                      ? 'Không có gợi ý trùng khớp - giữ nguyên địa chỉ bạn vừa nhập.'
                      : 'No preset match - your custom location will be used.'
                  }
                  placeholder={lang === 'vi' ? 'Tìm kiếm khách sạn, sân bay...' : 'Type hotel, airport...'}
                />
              </div>

              <div className="col-span-2 text-sm font-semibold text-ink sm:col-span-1">
                <label htmlFor="dropoff-location">
                  {lang === 'vi' ? 'Điểm trả' : 'Drop-off location'}
                </label>
                <SearchableCombobox
                  id="dropoff-location"
                  value={dropoffLocation}
                  onChange={setDropoffLocation}
                  options={locationOptions}
                  inputClassName={input}
                  suggestedLabel={lang === 'vi' ? 'Điểm trả gợi ý' : 'Suggested drop-offs'}
                  emptyText={
                    lang === 'vi'
                      ? 'Không có gợi ý trùng khớp - giữ nguyên địa chỉ bạn vừa nhập.'
                      : 'No preset match - your custom location will be used.'
                  }
                  placeholder={lang === 'vi' ? 'Chọn điểm trả' : 'Select drop-off location'}
                />
              </div>

              {serviceType === 'airport_transfer' && (
                <>
                  <label className="col-span-2 text-sm font-semibold text-ink sm:col-span-1">
                    {lang === 'vi' ? 'Số hiệu chuyến bay' : 'Flight number'}
                    <input
                      className={input}
                      placeholder={lang === 'vi' ? 'VD: VN115 / VJ622' : 'e.g. VN115 / SQ172'}
                      value={flightNumber}
                      onChange={e => setFlightNumber(e.target.value)}
                    />
                  </label>
                  <label className="col-span-2 block min-w-0 text-sm font-semibold text-ink sm:col-span-1">
                    {lang === 'vi' ? 'Giờ hạ cánh / đón' : 'Arrival / pickup time'}
                    <input
                      type="time"
                      className={`${input} appearance-none text-left`}
                      value={arrivalTime}
                      onChange={e => setArrivalTime(e.target.value)}
                    />
                  </label>
                  <div className="col-span-2 text-sm font-semibold text-ink">
                    <label htmlFor="booking-luggage">
                      {lang === 'vi' ? 'Số kiện hành lý' : 'Luggage pieces'}
                    </label>
                    <div className="mt-1 flex min-h-[2.75rem] w-full items-center overflow-hidden rounded-lg border border-ink/15 bg-white transition focus-within:border-teal focus-within:ring-2 focus-within:ring-teal/20">
                      <button
                        type="button"
                        aria-label={lang === 'vi' ? 'Giảm số hành lý' : 'Decrease luggage'}
                        disabled={luggageCount <= 0}
                        onClick={() => stepCount(luggageCount, -1, 0, 40, setLuggageText, setLuggageCount)}
                        className="flex h-full min-h-[2.75rem] w-10 shrink-0 items-center justify-center border-r border-ink/10 text-base font-bold text-teal-dark transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        −
                      </button>
                      <input
                        id="booking-luggage"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        autoComplete="off"
                        className="w-full min-w-0 bg-transparent px-3 py-2 text-center text-sm font-semibold text-ink focus:outline-none"
                        value={luggageText}
                        onFocus={e => e.currentTarget.select()}
                        onChange={e => handleCountChange(e.target.value, 0, 40, setLuggageText, setLuggageCount)}
                        onBlur={() => commitCount(luggageText, 0, 40, setLuggageText, setLuggageCount)}
                      />
                      <button
                        type="button"
                        aria-label={lang === 'vi' ? 'Tăng số hành lý' : 'Increase luggage'}
                        disabled={luggageCount >= 40}
                        onClick={() => stepCount(luggageCount, 1, 0, 40, setLuggageText, setLuggageCount)}
                        className="flex h-full min-h-[2.75rem] w-10 shrink-0 items-center justify-center border-l border-ink/10 text-base font-bold text-teal-dark transition hover:bg-sand/50 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Optional Services - Searchable/Expandable Dropdown List */}
            <div ref={addonsRef} className="relative">
              <p className="text-sm font-semibold text-ink">
                {lang === 'vi' ? 'Dịch vụ bổ sung' : 'Optional services'}
              </p>
              <button
                type="button"
                aria-expanded={addonsOpen}
                onClick={() => setAddonsOpen(prev => !prev)}
                className={`${input} flex items-center justify-between gap-2 text-left`}
              >
                <span className={`truncate ${selectedAddonLabels.length === 0 ? 'text-ink/50 font-normal' : 'font-medium text-ink'}`}>
                  {selectedAddonLabels.length > 0
                    ? lang === 'vi'
                      ? `Đã chọn ${selectedAddonLabels.length} dịch vụ bổ sung`
                      : `${selectedAddonLabels.length} add-on(s) selected`
                    : lang === 'vi'
                      ? 'Chọn dịch vụ bổ sung (hướng dẫn viên, ghế trẻ em...)'
                      : 'Select add-on services (guide, child seat...)'}
                </span>
                <DropdownIcon
                  className={`h-5 w-5 text-teal-dark transition-transform ${addonsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {selectedAddonLabels.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {optionalServices.map(key => {
                    const label = allAddonLookup.get(key) ?? key
                    return (
                      <span
                        key={key}
                        className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3 py-1 text-xs font-semibold text-teal-dark"
                      >
                        {label}
                        <button
                          type="button"
                          onClick={() => toggleItem(optionalServices, setOptionalServices, key)}
                          aria-label={lang === 'vi' ? `Bỏ ${label}` : `Remove ${label}`}
                          className="rounded-full text-teal-dark hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    )
                  })}
                </div>
              )}

              {addonsOpen && (
                <div className="absolute left-0 right-0 z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-sand bg-white p-2 shadow-xl">
                  {tourAddons.length > 0 && (
                    <div className="mb-2">
                      <p className="px-2.5 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wide text-teal-dark">
                        {lang === 'vi' ? 'Đi kèm tour này' : 'Included options for this tour'}
                      </p>
                      <div className="space-y-1">
                        {tourAddons.map(opt => {
                          const checked = optionalServices.includes(opt.en)
                          return (
                            <label
                              key={opt.en}
                              className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                                checked ? 'bg-teal/10 font-semibold text-teal-dark' : 'hover:bg-ivory'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleItem(optionalServices, setOptionalServices, opt.en)}
                                className="h-4 w-4 rounded border-ink/30 text-teal focus:ring-teal"
                              />
                              <span>{lang === 'vi' ? opt.vi : opt.en}</span>
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="px-2.5 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wide text-ink/55">
                      {lang === 'vi' ? 'Gợi ý dịch vụ phù hợp khác' : 'Recommended extra services'}
                    </p>
                    <div className="space-y-1">
                      {extraSuggestedAddons.map(opt => {
                        const checked = optionalServices.includes(opt.en)
                        return (
                          <label
                            key={opt.en}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                              checked ? 'bg-teal/10 font-semibold text-teal-dark' : 'hover:bg-ivory'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(optionalServices, setOptionalServices, opt.en)}
                              className="mt-0.5 h-4 w-4 rounded border-ink/30 text-teal focus:ring-teal"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block">{lang === 'vi' ? opt.vi : opt.en}</span>
                              <span className="block text-xs font-normal text-ink/60">
                                {lang === 'vi' ? opt.noteVi : opt.noteEn}
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {serviceType === 'custom' && (
              <div ref={interestsRef} className="relative text-sm font-semibold text-ink">
                <label htmlFor="interests-trigger">
                  {lang === 'vi' ? 'Điểm đến & trải nghiệm bạn quan tâm' : 'Interests & stops'}
                </label>
                <button
                  id="interests-trigger"
                  type="button"
                  aria-expanded={interestsOpen}
                  aria-haspopup="listbox"
                  onClick={() => setInterestsOpen(o => !o)}
                  className={`${input} flex items-center justify-between gap-2 text-left`}
                >
                  <span
                    className={`truncate ${
                      interests.length === 0 ? 'font-normal text-ink/50' : 'font-medium text-ink'
                    }`}
                  >
                    {interests.length > 0
                      ? lang === 'vi'
                        ? `Đã chọn ${interests.length} điểm đến / trải nghiệm`
                        : `${interests.length} interest(s) selected`
                      : lang === 'vi'
                        ? 'Chọn điểm đến & trải nghiệm...'
                        : 'Select interests & stops...'}
                  </span>
                  <DropdownIcon
                    className={`h-5 w-5 shrink-0 text-teal-dark transition-transform ${
                      interestsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {interests.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {interests.map(id => {
                      const found = INTEREST_OPTIONS.find(x => x.id === id)
                      const label = found ? (lang === 'vi' ? found.vi : found.en) : id
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-teal/15 px-3 py-1 text-xs font-semibold text-teal-dark"
                        >
                          {label}
                          <button
                            type="button"
                            onClick={() => toggleItem(interests, setInterests, id)}
                            aria-label={lang === 'vi' ? `Bỏ ${label}` : `Remove ${label}`}
                            className="rounded-full text-teal-dark hover:text-red-600"
                          >
                            ×
                          </button>
                        </span>
                      )
                    })}
                  </div>
                )}

                {interestsOpen && (
                  <div
                    role="listbox"
                    aria-multiselectable="true"
                    className="absolute left-0 right-0 z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-sand bg-white p-2 shadow-xl"
                  >
                    <div className="space-y-1">
                      {INTEREST_OPTIONS.map(item => {
                        const checked = interests.includes(item.id)
                        return (
                          <label
                            key={item.id}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                              checked ? 'bg-teal/10 font-semibold text-teal-dark' : 'hover:bg-ivory'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(interests, setInterests, item.id)}
                              className="h-4 w-4 rounded border-ink/30 text-teal focus:ring-teal"
                            />
                            <span>{lang === 'vi' ? item.vi : item.en}</span>
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-sand pt-5">
              <h3 className="font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? 'Thông tin liên hệ' : 'Contact details'}
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-ink">
                  {lang === 'vi' ? 'Họ và tên' : 'Full name'} <span className="text-red-600">*</span>
                  <input
                    required
                    className={input}
                    placeholder={t('namePlaceholder')}
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                  />
                </label>
                <label className="text-sm font-semibold text-ink">
                  {lang === 'vi' ? 'WhatsApp / Số điện thoại' : 'Phone / WhatsApp'} <span className="text-red-600">*</span>
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    aria-invalid={shouldShowPhoneWarning(customerPhone, phoneTouched)}
                    className={`${input}${shouldShowPhoneWarning(customerPhone, phoneTouched) ? ' !border-red-500 focus:!border-red-500 focus:!ring-red-200' : ''}`}
                    placeholder="+84 ..."
                    value={customerPhone}
                    onChange={e => {
                      setCustomerPhone(e.target.value)
                      if (error) setError('')
                    }}
                    onBlur={() => setPhoneTouched(true)}
                  />
                  {shouldShowPhoneWarning(customerPhone, phoneTouched) && (
                    <span role="alert" className="mt-1 block text-xs font-medium text-red-700">
                      {getPhoneValidationMessage(lang)}
                    </span>
                  )}
                </label>
                <label className="text-sm font-semibold text-ink">
                  {lang === 'vi' ? 'Thư điện tử' : 'Email'}
                  <input
                    type="email"
                    className={input}
                    placeholder={t('emailPlaceholder')}
                    value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                  />
                </label>
                <div className="text-sm font-semibold text-ink">
                  <label htmlFor="customer-country">
                    {lang === 'vi' ? 'Quốc gia' : 'Country'}
                  </label>
                  <SearchableCombobox
                    id="customer-country"
                    value={customerCountry}
                    onChange={setCustomerCountry}
                    options={countryOptions}
                    maxItems={10}
                    inputClassName={input}
                    suggestedLabel={lang === 'vi' ? 'Chọn hoặc gõ tên quốc gia' : 'Select or type country'}
                    emptyText={
                      lang === 'vi'
                        ? 'Không có trong danh sách - hệ thống sẽ dùng tên bạn vừa nhập.'
                        : 'Not in preset list - your entry will be kept.'
                    }
                    placeholder={lang === 'vi' ? 'Tìm kiếm Việt Nam, Úc, Singapore...' : 'Search Australia, UK, Singapore...'}
                  />
                </div>
                {serviceType === 'custom' && (
                  <label className="text-sm font-semibold text-ink sm:col-span-2">
                    {lang === 'vi' ? 'Ngân sách dự kiến (tùy chọn)' : 'Budget note (optional)'}
                    <input
                      className={input}
                      placeholder={lang === 'vi' ? 'VD: 6.000.000₫ hoặc linh hoạt' : 'e.g. $250 total or flexible'}
                      value={budget}
                      onChange={e => setBudget(e.target.value)}
                    />
                  </label>
                )}
              </div>
              <label className="mt-4 block text-sm font-semibold text-ink">
                {lang === 'vi' ? 'Ghi chú' : 'Notes'}
                <textarea
                  rows={3}
                  className={input}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </label>

              {activePrice.mode === 'fixed' && (activePrice.holidaySurchargePct ?? 0) > 0 && (
                <label className="mt-3 flex items-center gap-2 text-sm text-ink/80">
                  <input
                    type="checkbox"
                    checked={isHoliday}
                    onChange={e => setIsHoliday(e.target.checked)}
                  />
                  {lang === 'vi'
                    ? 'Ngày đi rơi vào dịp lễ/Tết (áp dụng phụ thu nếu có)'
                    : 'Travel falls on a public holiday (applies holiday surcharge if configured)'}
                </label>
              )}
            </div>

            {error && (
              <p role="alert" className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-teal px-4 py-2.5 text-center text-xs font-bold leading-snug text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60 sm:px-6 sm:py-3.5 sm:text-base"
            >
              {lang === 'vi'
                ? 'Kiểm tra & Gửi yêu cầu đặt dịch vụ'
                : 'Review & Submit Booking Request'}
            </button>
          </form>

          <aside className="min-w-0 space-y-5 lg:col-span-6">
            <div className="rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
              <h3 className="font-serif text-xl font-bold text-teal-dark sm:text-2xl">
                {lang === 'vi' ? 'Tóm tắt chi phí' : 'Pricing Summary'}
              </h3>
              <p className="mt-1 text-sm font-medium text-ink/70">{activeServiceName}</p>

              <div className="mt-4 rounded-xl bg-ivory p-4">
                <PriceDisplay
                  price={activePrice}
                  variant="large"
                  usdToVnd={activeRate}
                  contactHref={wa(previewMsg, activeWa)}
                  contactLabel={lang === 'vi' ? 'Liên hệ báo giá' : 'Contact for quote'}
                  onContactClick={() =>
                    trackEvent('contact_whatsapp', { source: 'builder_summary', service: activeServiceName })
                  }
                />
              </div>

              {!estimate.isContact && estimate.items.length > 0 && (
                <div className="mt-4 space-y-2.5 border-t border-sand pt-4 text-sm md:text-base">
                  {estimate.items.map(item => (
                    <div key={item.key} className="flex justify-between gap-2 text-ink/85">
                      <span>{lang === 'vi' ? item.labelVi : item.labelEn}</span>
                      <span className="font-semibold">
                        {item.amountUsd < 0 ? '-' : ''}
                        {formatMoney(Math.abs(item.amountUsd), currency, activeRate)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-baseline justify-between border-t border-sand pt-3 font-bold text-teal-dark">
                    <span>{lang === 'vi' ? 'Ước tính tổng' : 'Estimated total'}</span>
                    <div className="text-right">
                      {estimate.formattedOriginalTotal && (
                        <span className="mr-2 text-sm font-normal text-ink/45 line-through">
                          {estimate.formattedOriginalTotal}
                        </span>
                      )}
                      <span className="text-xl">{estimate.formattedTotal}</span>
                    </div>
                  </div>
                </div>
              )}

              {estimate.isContact && (
                <p className="mt-3 text-justify text-sm leading-relaxed text-ink/75">
                  {lang === 'vi'
                    ? 'Dịch vụ này báo giá theo lịch trình riêng - nhấn nút Liên hệ báo giá hoặc gửi thông tin để nhận báo giá minh bạch bằng văn bản trước khi xác nhận.'
                    : 'This service is quoted to match your itinerary - tap Contact for quote or send your details for an itemized written quote before confirmation.'}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-sand bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-bold uppercase tracking-wide text-ink/75">
                  {lang === 'vi' ? 'Nội dung gửi WhatsApp' : 'WhatsApp message preview'}
                </p>
                <button
                  type="button"
                  onClick={() => copyMsg(previewMsg)}
                  className="rounded-full border border-teal/30 bg-teal/5 px-3.5 py-1 text-sm font-semibold text-teal-dark transition hover:bg-teal hover:text-white"
                >
                  {copied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Sao chép' : 'Copy'}
                </button>
              </div>
              <pre className="mt-3 max-h-[26rem] overflow-y-auto whitespace-pre-wrap break-words rounded-xl bg-ivory p-3.5 font-sans text-xs leading-relaxed text-ink/90 sm:p-4 sm:text-[15px]">
                {previewMsg}
              </pre>
              <a
                href={wa(previewMsg, activeWa)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent('contact_whatsapp', { source: 'builder_preview', service: activeServiceName })
                }
                className="mt-4 block rounded-full bg-amber px-4 py-2.5 text-center text-xs font-bold leading-snug text-ink shadow-sm transition hover:brightness-95 sm:px-6 sm:py-3.5 sm:text-base"
              >
                {t('send')}
              </a>
            </div>
          </aside>
        </div>
      </div>

      {/* Centered Review & Confirmation Modal with blurred backdrop */}
      {(reviewing || confirmation) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            confirmation
              ? lang === 'vi' ? 'Xác nhận đã gửi yêu cầu' : 'Booking request submitted'
              : lang === 'vi' ? 'Kiểm tra & Xác nhận đặt dịch vụ' : 'Review & Confirm Booking'
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 p-4"
          onClick={() => {
            if (!submitting) {
              setReviewing(false)
              if (confirmation) setConfirmation(null)
            }
          }}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-sand bg-ivory shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-sand bg-white px-6 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-dark">
                  {confirmation
                    ? confirmation.savedToDb
                      ? lang === 'vi' ? 'Đã lưu yêu cầu' : 'Booking Saved'
                      : lang === 'vi' ? 'Bản nháp sẵn sàng gửi' : 'Draft Ready to Send'
                    : lang === 'vi' ? 'Bước xác nhận cuối' : 'Final confirmation'}
                </p>
                <h3 className="mt-0.5 font-serif text-2xl font-bold text-ink">
                  {confirmation
                    ? confirmation.bookingCode
                    : lang === 'vi' ? 'Kiểm tra & Xác nhận đặt dịch vụ' : 'Review & Confirm Booking'}
                </h3>
              </div>
              <button
                type="button"
                disabled={submitting}
                aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
                onClick={() => {
                  setReviewing(false)
                  setConfirmation(null)
                }}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-sand bg-ivory text-xl leading-none text-ink transition hover:border-teal hover:bg-sand/60"
              >
                ×
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
              {confirmation ? (
                <>
                  <p className="text-justify text-base leading-relaxed text-ink/90">{confirmation.note}</p>
                  <div className="rounded-2xl border border-sand bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold uppercase tracking-wide text-ink/70">
                        {lang === 'vi' ? 'Nội dung gửi WhatsApp' : 'WhatsApp message'}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyMsg(confirmation.message)}
                        className="rounded-full border border-teal/30 bg-teal/5 px-3 py-1 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                      >
                        {copied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Sao chép' : 'Copy'}
                      </button>
                    </div>
                    <pre className="mt-2.5 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl bg-ivory p-3.5 font-sans text-[15px] leading-relaxed text-ink/90">
                      {confirmation.message}
                    </pre>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid gap-3 rounded-2xl border border-sand bg-white p-5 text-[15px] leading-relaxed sm:grid-cols-2">
                    <p>
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Dịch vụ:' : 'Service:'}</span>{' '}
                      <strong className="text-ink">{activeServiceName}</strong>
                    </p>
                    <p>
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Ngày đi:' : 'Date:'}</span>{' '}
                      <strong className="text-ink">{travelDate || (lang === 'vi' ? 'Linh hoạt' : 'Flexible')}</strong>
                    </p>
                    <p>
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Số khách:' : 'Guests:'}</span>{' '}
                      <strong className="text-ink">
                        {lang === 'vi'
                          ? `${adults} người lớn${children > 0 ? `, ${children} trẻ em` : ''}`
                          : `${adults} adult(s)${children > 0 ? `, ${children} child(ren)` : ''}`}
                      </strong>
                    </p>
                    <p>
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Loại xe:' : 'Vehicle:'}</span>{' '}
                      <strong className="text-ink">{vehicleType}</strong>
                    </p>
                    {pickupLocation && (
                      <p>
                        <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Điểm đón:' : 'Pickup:'}</span>{' '}
                        <span className="text-ink">{pickupLocation}</span>
                      </p>
                    )}
                    {dropoffLocation && (
                      <p>
                        <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Điểm trả:' : 'Drop-off:'}</span>{' '}
                        <span className="text-ink">{dropoffLocation}</span>
                      </p>
                    )}
                    {selectedAddonLabels.length > 0 && (
                      <p className="sm:col-span-2">
                        <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Dịch vụ bổ sung:' : 'Add-ons:'}</span>{' '}
                        <span className="text-ink">{selectedAddonLabels.join(', ')}</span>
                      </p>
                    )}
                    <p>
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Họ tên:' : 'Name:'}</span>{' '}
                      <strong className="text-ink">{customerName}</strong>
                    </p>
                    <p>
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Điện thoại:' : 'Phone:'}</span>{' '}
                      <strong className="text-ink">{customerPhone}</strong>
                    </p>
                    {customerEmail && (
                      <p>
                        <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Thư điện tử:' : 'Email:'}</span>{' '}
                        <span className="text-ink">{customerEmail}</span>
                      </p>
                    )}
                    {customerCountry && (
                      <p>
                        <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Quốc gia:' : 'Country:'}</span>{' '}
                        <span className="text-ink">{customerCountry}</span>
                      </p>
                    )}
                    {notes && (
                      <p className="sm:col-span-2">
                        <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Ghi chú:' : 'Notes:'}</span>{' '}
                        <span className="text-ink">{notes}</span>
                      </p>
                    )}
                    <p className="border-t border-sand pt-2.5 text-base sm:col-span-2">
                      <span className="font-semibold text-ink/65">{lang === 'vi' ? 'Ước tính chi phí:' : 'Estimated total:'}</span>{' '}
                      <strong className="text-teal-dark">
                        {estimate.isContact
                          ? lang === 'vi' ? 'Liên hệ báo giá' : 'Contact for quote'
                          : `${estimate.formattedTotal} (${currency})`}
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-2xl border border-sand bg-white p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold uppercase tracking-wide text-ink/70">
                        {lang === 'vi' ? 'Nội dung gửi WhatsApp' : 'WhatsApp message preview'}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyMsg(previewMsg)}
                        className="rounded-full border border-teal/30 bg-teal/5 px-3 py-1 text-sm font-semibold text-teal-dark hover:bg-teal hover:text-white"
                      >
                        {copied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Sao chép' : 'Copy'}
                      </button>
                    </div>
                    <pre className="mt-2.5 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-xl bg-ivory p-3.5 font-sans text-[15px] leading-relaxed text-ink/90">
                      {previewMsg}
                    </pre>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-sand bg-white px-6 py-4">
              {confirmation ? (
                <>
                  {confirmation.savedToDb && onNavigate && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmation(null)
                        onNavigate('/track-booking')
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory px-4 py-2.5 text-sm font-semibold text-teal-dark transition hover:border-teal"
                    >
                      <span>{lang === 'vi' ? 'Tra cứu trạng thái' : 'Track status'}</span>
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14" />
                        <path d="M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  )}
                  <a
                    href={`mailto:${activeEmail}?subject=${encodeURIComponent(
                      lang === 'vi'
                        ? `Đặt dịch vụ ${confirmation.bookingCode} - ${activeServiceName}`
                        : `Booking ${confirmation.bookingCode} - ${activeServiceName}`
                    )}&body=${encodeURIComponent(confirmation.message)}`}
                    className="rounded-full border border-teal bg-white px-5 py-2.5 text-sm font-bold text-teal-dark hover:bg-teal hover:text-white"
                  >
                    {t('email')}
                  </a>
                  <a
                    href={wa(confirmation.message, activeWa)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-amber px-6 py-2.5 text-sm font-bold text-ink shadow-sm hover:brightness-95"
                  >
                    {t('send')}
                  </a>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setReviewing(false)}
                    className="rounded-full border border-ink/20 bg-white px-4 py-2 text-xs font-semibold text-ink hover:border-teal sm:px-5 sm:py-3 sm:text-sm"
                  >
                    {lang === 'vi' ? 'Quay lại chỉnh sửa' : 'Back to edit'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmSubmit}
                    className="rounded-full bg-teal px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60 sm:px-7 sm:py-3 sm:text-sm"
                  >
                    {submitting
                      ? t('sending')
                      : lang === 'vi'
                        ? 'Xác nhận & Gửi yêu cầu'
                        : 'Confirm & Submit Request'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
