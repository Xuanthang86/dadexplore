import { FormEvent, useEffect, useMemo, useState } from 'react'
import PriceDisplay from '../components/PriceDisplay'
import { SITE } from '../config'
import { Tour } from '../data/tours'
import { Vehicle } from '../data/vehicles'
import { getAdAttribution, trackEvent } from '../lib/analytics'
import { todayIsoLocal } from '../lib/adminI18n'
import { createBooking } from '../lib/api'
import { useI18n } from '../lib/i18n'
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
  const [children, setChildren] = useState(0)
  const [vehicleSeats, setVehicleSeats] = useState<number>(4)
  const [pickupLocation, setPickupLocation] = useState('')
  const [dropoffLocation, setDropoffLocation] = useState('')
  const [flightNumber, setFlightNumber] = useState('')
  const [arrivalTime, setArrivalTime] = useState('')
  const [luggageCount, setLuggageCount] = useState(2)
  const [optionalServices, setOptionalServices] = useState<string[]>([])
  const [interests, setInterests] = useState<string[]>([])
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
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
        ? `Đón tiễn sân bay Đà Nẵng DAD (${vehicleSeats} chỗ)`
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

  const selectedAddonLabels = useMemo(() => {
    if (!selectedTour) return optionalServices
    return optionalServices.map(en => {
      const opt = selectedTour.optionalServices.find(o => o.nameEn === en)
      if (!opt) return en
      return lang === 'vi' ? opt.nameVi : opt.nameEn
    })
  }, [selectedTour, optionalServices, lang])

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
        selectedAddonLabels.length > 0 ? `Dịch vụ thêm: ${selectedAddonLabels.join(', ')}` : '',
        serviceType === 'custom' && selectedInterestLabels.length > 0
          ? `Quan tâm: ${selectedInterestLabels.join(', ')}`
          : '',
        estimate.isContact
          ? 'Chi phí: Liên hệ báo giá'
          : `Ước tính khởi điểm: ${estimate.formattedTotal} (${currency}) - xác nhận lại trước khi chốt`,
        `Họ tên: ${customerName || '-'}`,
        `Điện thoại / WhatsApp: ${customerPhone || '-'}`,
        customerEmail ? `Email: ${customerEmail}` : '',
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
    setReviewing(false)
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

  const copyMsg = async () => {
    try {
      await navigator.clipboard.writeText(previewMsg)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const input =
    'mt-1 block min-h-[2.625rem] w-full min-w-0 rounded-lg border border-ink/15 bg-white px-3 py-2 text-left text-sm text-ink leading-normal transition focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20'
  const tabs: { value: ServiceType; en: string; vi: string }[] = [
    { value: 'tour', en: 'Combo Tour', vi: 'Đặt Tour' },
    { value: 'private_car', en: 'Private Car', vi: 'Thuê xe riêng' },
    { value: 'airport_transfer', en: 'Airport Transfer (DAD)', vi: 'Đón tiễn sân bay DAD' },
    { value: 'custom', en: 'Custom Trip', vi: 'Thiết kế riêng' },
  ]

  return (
    <section id="booking" className="bg-sand py-8 md:py-12">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-dark">
            {lang === 'vi' ? 'Đặt dịch vụ & Báo giá' : 'Booking Engine & Trip Builder'}
          </p>
          <h2 className="mt-2 text-3xl font-bold text-ink md:text-4xl">
            {lang === 'vi' ? 'Đặt tour, xe riêng hoặc đón tiễn sân bay' : 'Book a Tour, Private Car, or Custom Trip'}
          </h2>
          <p className="mt-2 text-justify text-sm leading-relaxed text-ink/80">
            {lang === 'vi'
              ? 'Chọn dịch vụ, kiểm tra mức giá cụ thể (hoặc Liên hệ cho gói thiết kế riêng), xác nhận thông tin và gửi yêu cầu - hệ thống tạo mã tham chiếu và soạn sẵn tin nhắn WhatsApp.'
              : 'Pick your service, review the transparent estimate (or Contact quote for custom routes), confirm your details, and submit to generate a booking reference and ready-to-send WhatsApp message.'}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <label htmlFor="booking-service-select" className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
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
            <svg
              className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6H6z" />
            </svg>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <form onSubmit={handleStepOne} className="space-y-4 rounded-2xl border border-ink/10 bg-ivory p-5 shadow-sm lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              {serviceType === 'tour' && (
                <label className="text-sm font-medium sm:col-span-2">
                  {lang === 'vi' ? 'Chọn tour' : 'Select tour'}
                  <select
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
                  </select>
                </label>
              )}

              <label className="block min-w-0 text-sm font-medium">
                {lang === 'vi' ? 'Ngày đi dự kiến' : 'Preferred date'}
                <input
                  type="date"
                  min={todayIsoLocal()}
                  className={`${input} appearance-none text-left`}
                  value={travelDate}
                  onChange={e => setTravelDate(e.target.value)}
                />
              </label>

              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Loại xe riêng' : 'Vehicle size'}
                <select
                  className={input}
                  value={vehicleSeats}
                  onChange={e => setVehicleSeats(Number(e.target.value))}
                >
                  {seatOptions.map(seats => (
                    <option key={seats} value={seats}>
                      {formatVehicleLabel(seats)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Người lớn' : 'Adults'}
                <input
                  type="number"
                  min={1}
                  max={40}
                  className={input}
                  value={adults}
                  onChange={e => setAdults(Math.max(1, Number(e.target.value) || 1))}
                />
              </label>

              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Trẻ em' : 'Children'}
                <input
                  type="number"
                  min={0}
                  max={20}
                  className={input}
                  value={children}
                  onChange={e => setChildren(Math.max(0, Number(e.target.value) || 0))}
                />
              </label>

              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Điểm đón / khách sạn' : 'Pickup location / hotel'}
                <input
                  className={input}
                  placeholder={lang === 'vi' ? 'Sân bay Đà Nẵng, biển Mỹ Khê...' : 'Da Nang Airport, My Khe Beach...'}
                  value={pickupLocation}
                  onChange={e => setPickupLocation(e.target.value)}
                />
              </label>

              <label className="text-sm font-medium">
                {lang === 'vi' ? 'Điểm trả (tùy chọn)' : 'Drop-off location (optional)'}
                <input
                  className={input}
                  placeholder={lang === 'vi' ? 'Hội An, Huế hoặc khách sạn cũ' : 'Hoi An, Hue, or same hotel'}
                  value={dropoffLocation}
                  onChange={e => setDropoffLocation(e.target.value)}
                />
              </label>

              {serviceType === 'airport_transfer' && (
                <>
                  <label className="text-sm font-medium">
                    {lang === 'vi' ? 'Số hiệu chuyến bay' : 'Flight number'}
                    <input
                      className={input}
                      placeholder={lang === 'vi' ? 'VD: VN115 / VJ622' : 'e.g. VN115 / SQ172'}
                      value={flightNumber}
                      onChange={e => setFlightNumber(e.target.value)}
                    />
                  </label>
                  <label className="block min-w-0 text-sm font-medium">
                    {lang === 'vi' ? 'Giờ hạ cánh / đón' : 'Arrival / pickup time'}
                    <input
                      type="time"
                      className={`${input} appearance-none text-left`}
                      value={arrivalTime}
                      onChange={e => setArrivalTime(e.target.value)}
                    />
                  </label>
                  <label className="text-sm font-medium sm:col-span-2">
                    {lang === 'vi' ? 'Số kiện hành lý' : 'Luggage pieces'}
                    <input
                      type="number"
                      min={0}
                      max={40}
                      className={input}
                      value={luggageCount}
                      onChange={e => setLuggageCount(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </label>
                </>
              )}
            </div>

            {serviceType === 'tour' && selectedTour && selectedTour.optionalServices.length > 0 && (
              <fieldset>
                <legend className="text-sm font-medium">
                  {lang === 'vi' ? 'Dịch vụ bổ sung' : 'Optional services'}
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedTour.optionalServices.map(opt => {
                    const label = lang === 'vi' ? opt.nameVi : opt.nameEn
                    const checked = optionalServices.includes(opt.nameEn)
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleItem(optionalServices, setOptionalServices, opt.nameEn)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          checked ? 'border-teal bg-teal text-white' : 'border-sand bg-white hover:border-teal'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            )}

            {serviceType === 'custom' && (
              <fieldset>
                <legend className="text-sm font-medium">
                  {lang === 'vi' ? 'Điểm đến & trải nghiệm bạn quan tâm' : 'Interests & stops'}
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={interests.includes(item.id)}
                      onClick={() => toggleItem(interests, setInterests, item.id)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        interests.includes(item.id)
                          ? 'border-teal bg-teal text-white'
                          : 'border-sand bg-white hover:border-teal'
                      }`}
                    >
                      {lang === 'vi' ? item.vi : item.en}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            <div className="border-t border-sand pt-5">
              <h3 className="font-serif text-lg font-bold text-ink">
                {lang === 'vi' ? 'Thông tin liên hệ' : 'Contact details'}
              </h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  {lang === 'vi' ? 'Họ và tên *' : 'Full name *'}
                  <input
                    required
                    className={input}
                    placeholder={t('namePlaceholder')}
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                  />
                </label>
                <label className="text-sm font-medium">
                  {lang === 'vi' ? 'WhatsApp / Số điện thoại *' : 'Phone / WhatsApp *'}
                  <input
                    required
                    className={input}
                    placeholder="+84 ..."
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                  />
                </label>
                <label className="text-sm font-medium">
                  {lang === 'vi' ? 'Thư điện tử (tùy chọn)' : 'Email (optional)'}
                  <input
                    type="email"
                    className={input}
                    placeholder={t('emailPlaceholder')}
                    value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                  />
                </label>
                <label className="text-sm font-medium">
                  {lang === 'vi' ? 'Quốc gia' : 'Country'}
                  <input
                    className={input}
                    placeholder={lang === 'vi' ? 'Việt Nam, Úc, Singapore...' : 'Australia, UK, Singapore...'}
                    value={customerCountry}
                    onChange={e => setCustomerCountry(e.target.value)}
                  />
                </label>
                {serviceType === 'custom' && (
                  <label className="text-sm font-medium sm:col-span-2">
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
              <label className="mt-4 block text-sm font-medium">
                {lang === 'vi' ? 'Ghi chú (ghế trẻ em, đồ ăn Halal, giờ đón...)' : 'Notes (child seat, Halal food, luggage...)'}
                <textarea
                  rows={3}
                  className={input}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                />
              </label>

              {activePrice.mode === 'fixed' && (activePrice.holidaySurchargePct ?? 0) > 0 && (
                <label className="mt-3 flex items-center gap-2 text-xs text-ink/80">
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
              <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}

            {reviewing ? (
              <div className="space-y-3 rounded-xl border-2 border-teal bg-teal/5 p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-teal-dark">
                  {lang === 'vi' ? 'Kiểm tra trước khi gửi' : 'Review Before Submitting'}
                </p>
                <div className="grid gap-1 text-xs text-ink/90 sm:grid-cols-2">
                  <p>
                    <span className="font-semibold">{lang === 'vi' ? 'Dịch vụ:' : 'Service:'}</span>{' '}
                    {activeServiceName}
                  </p>
                  <p>
                    <span className="font-semibold">{lang === 'vi' ? 'Ngày đi:' : 'Date:'}</span>{' '}
                    {travelDate || (lang === 'vi' ? 'Linh hoạt' : 'Flexible')}
                  </p>
                  <p>
                    <span className="font-semibold">{lang === 'vi' ? 'Khách:' : 'Guests:'}</span>{' '}
                    {lang === 'vi'
                      ? `${adults} lớn${children > 0 ? `, ${children} trẻ em` : ''}`
                      : `${adults} adult(s)${children > 0 ? `, ${children} child(ren)` : ''}`}
                  </p>
                  <p>
                    <span className="font-semibold">{lang === 'vi' ? 'Liên hệ:' : 'Contact:'}</span>{' '}
                    {customerName} - {customerPhone}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmSubmit}
                    className="flex-1 rounded-full bg-teal px-5 py-3 text-center text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
                  >
                    {submitting
                      ? t('sending')
                      : lang === 'vi'
                        ? 'Xác nhận & Gửi yêu cầu'
                        : 'Confirm & Submit Request'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setReviewing(false)}
                    className="rounded-full border border-ink/20 bg-white px-4 py-3 text-xs font-semibold text-ink hover:border-teal"
                  >
                    {lang === 'vi' ? 'Chỉnh sửa' : 'Edit'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-teal px-6 py-3.5 text-center text-sm font-bold leading-snug text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
              >
                {lang === 'vi'
                  ? 'Kiểm tra & Gửi yêu cầu đặt dịch vụ'
                  : 'Review & Submit Booking Request'}
              </button>
            )}
          </form>

          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm">
              <h3 className="font-serif text-xl font-bold text-teal-dark">
                {lang === 'vi' ? 'Tóm tắt chi phí' : 'Pricing Summary'}
              </h3>
              <p className="mt-1 text-xs font-medium text-ink/65">{activeServiceName}</p>

              <div className="mt-4 rounded-xl bg-ivory p-4">
                <PriceDisplay price={activePrice} variant="large" usdToVnd={activeRate} />
              </div>

              {!estimate.isContact && estimate.items.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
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
                        <span className="mr-2 text-xs font-normal text-ink/45 line-through">
                          {estimate.formattedOriginalTotal}
                        </span>
                      )}
                      <span className="text-lg">{estimate.formattedTotal}</span>
                    </div>
                  </div>
                </div>
              )}

              {estimate.isContact && (
                <p className="mt-3 text-justify text-xs leading-relaxed text-ink/75">
                  {lang === 'vi'
                    ? 'Dịch vụ này đang để chế độ Liên hệ - chúng tôi không tự ý điền giá cứng. Gửi thông tin để nhận báo giá minh bạch bằng văn bản trước khi xác nhận.'
                    : 'This service uses Contact pricing - no preset price is applied. Send your details and we will reply with an honest itemized quote before confirmation.'}
                </p>
              )}
            </div>

            {confirmation && (
              <div className="rounded-2xl border-2 border-teal bg-teal/5 p-5">
                <p className="text-xs font-bold uppercase tracking-wide text-teal-dark">
                  {confirmation.savedToDb
                    ? lang === 'vi'
                      ? 'Đã lưu yêu cầu'
                      : 'Booking Saved'
                    : lang === 'vi'
                      ? 'Bản nháp sẵn sàng gửi'
                      : 'Draft Ready to Send'}
                </p>
                <p className="mt-1 font-serif text-2xl font-bold text-ink">
                  {confirmation.bookingCode}
                </p>
                <p className="mt-2 text-justify text-xs leading-relaxed text-ink/85">{confirmation.note}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={wa(confirmation.message, activeWa)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 rounded-full bg-teal px-4 py-2.5 text-center text-xs font-bold text-white hover:bg-teal-dark"
                  >
                    {t('send')}
                  </a>
                  <a
                    href={`mailto:${activeEmail}?subject=${encodeURIComponent(
                      lang === 'vi'
                        ? `Đặt dịch vụ ${confirmation.bookingCode} - ${activeServiceName}`
                        : `Booking ${confirmation.bookingCode} - ${activeServiceName}`
                    )}&body=${encodeURIComponent(confirmation.message)}`}
                    className="flex-1 rounded-full border border-teal bg-white px-4 py-2.5 text-center text-xs font-bold text-teal hover:bg-teal hover:text-white"
                  >
                    {t('email')}
                  </a>
                </div>
                {confirmation.savedToDb && onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/track-booking')}
                    className="mt-3 w-full text-center text-xs font-semibold text-teal-dark hover:underline"
                  >
                    {lang === 'vi' ? 'Tra cứu trạng thái booking này →' : 'Track this booking status →'}
                  </button>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-sand bg-white/80 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/65">
                  {lang === 'vi' ? 'Nội dung gửi WhatsApp' : 'WhatsApp message preview'}
                </p>
                <button
                  type="button"
                  onClick={copyMsg}
                  className="text-xs font-semibold text-teal hover:underline"
                >
                  {copied ? (lang === 'vi' ? 'Đã chép' : 'Copied') : lang === 'vi' ? 'Sao chép' : 'Copy'}
                </button>
              </div>
              <pre className="mt-2 max-h-52 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink/80">
                {previewMsg}
              </pre>
              {!confirmation && (
                <a
                  href={wa(previewMsg, activeWa)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent('contact_whatsapp', { source: 'builder_preview', service: activeServiceName })
                  }
                  className="mt-3 block rounded-full bg-amber px-5 py-2.5 text-center text-xs font-bold leading-snug text-ink hover:brightness-95"
                >
                  {t('send')}
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
