import { useEffect, useState } from 'react'
import { Icon } from '../../components/Icon'
import { idleSlides } from '../../data/idleSlides'
import { parkInfo } from '../../data/parkInfo'
import { useNow } from '../../hooks/useNow'
import type { DisplaySnapshot } from '../../services/display'

const SLIDE_MS = 6000

function sessionAt(now: Date) {
  const { day, night } = parkInfo.openingHours
  const hour = now.getHours()
  if (hour >= day.from && hour < day.to) {
    return { icon: 'sun', label: 'Đang mở cửa ban ngày', className: 'bg-warn text-brand-deep' } as const
  }
  if (hour >= night.from && hour < night.to) {
    const weekend = now.getDay() === 0 || now.getDay() === 6
    return {
      icon: 'moon',
      label: weekend ? 'Ban đêm · Toàn khu A' : 'Ban đêm · Khu thiếu nhi',
      className: 'bg-indigo-600 text-white',
    } as const
  }
  return { icon: 'sun', label: 'Ngoài giờ hoạt động', className: 'bg-white/90 text-slate-600' } as const
}

/** Màn chờ: quảng cáo chạy lần lượt, kèm giờ mở cửa và hotline */
export function IdleScreen({ data }: { data: DisplaySnapshot }) {
  const now = useNow()
  const [index, setIndex] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setIndex((value) => (value + 1) % idleSlides.length), SLIDE_MS)
    return () => clearInterval(timer)
  }, [])
  const session = sessionAt(now)
  const { day, night } = parkInfo.openingHours
  const pill = 'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[14px] font-bold shadow'
  return (
    <div className="absolute inset-0 bg-brand-deep text-white">
      {idleSlides.map((slide, at) => (
        <div
          key={slide.title}
          aria-hidden={at !== index}
          className={`absolute inset-0 transition-opacity duration-700 ${at === index ? '' : 'opacity-0'}`}
        >
          <img src={slide.image} alt="" className="size-full scale-125 object-cover blur-3xl" />
          <div className="absolute inset-0 bg-brand-deep/60" />
          <div className="absolute top-[74px] left-10 w-[400px]">
            <span className="rounded-full bg-warn px-4 py-1.5 text-[14px] font-extrabold text-brand-deep uppercase">
              {slide.tag}
            </span>
            <h1 className="mt-5 text-[38px] leading-tight font-extrabold whitespace-pre-line">
              {slide.title}
            </h1>
            <p className="mt-4 text-[19px] leading-snug whitespace-pre-line">{slide.text}</p>
          </div>
          <img
            src={slide.image}
            alt=""
            className="absolute top-[88px] right-10 size-[520px] rounded-[32px] border-[6px] border-white object-cover shadow-2xl"
          />
        </div>
      ))}

      <div className="absolute top-[372px] left-10 w-[384px] rounded-2xl bg-white px-5 py-4 text-ink">
        <h2 className="text-[14px] font-extrabold text-brand uppercase">Giờ mở cửa</h2>
        {[day, night].map((item, at) => (
          <div key={item.label} className="mt-2 flex gap-2.5">
            <span className={`mt-2 size-2.5 shrink-0 rounded-full ${at ? 'bg-indigo-500' : 'bg-warn'}`} />
            <div>
              <div className="text-[20px] font-extrabold">
                {item.label} {item.hours}
              </div>
              {item.notes.map((note) => (
                <div key={note} className="text-[14px] text-slate-600">
                  {note}
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="mt-2 text-[14px] text-slate-600">{parkInfo.address}</div>
      </div>
      <div className="absolute bottom-7 left-10">
        <div className="text-[19px] font-bold">Hotline {parkInfo.hotlines.join(' · ')}</div>
        <div className="text-[15px] text-emerald-100">Khách đoàn: {parkInfo.groupContact}</div>
      </div>

      <div className="absolute top-6 right-10 flex gap-2">
        <span className={`${pill} ${session.className}`}>
          <Icon name={session.icon} className="size-4" />
          {session.label}
        </span>
        <span className={`${pill} bg-white/90 text-brand`}>
          {data.shiftOpen ? data.counterName : 'Quầy chưa mở ca'}
        </span>
        {!data.online && <span className={`${pill} bg-amber-100 text-amber-900`}>Offline</span>}
      </div>
    </div>
  )
}
