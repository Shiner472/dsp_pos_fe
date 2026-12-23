import { Dialog } from '../../components/Dialog'
import { Icon } from '../../components/Icon'
import { parkInfo } from '../../data/parkInfo'

export function HandbookDialog({ onClose }: { onClose: () => void }) {
  const { day, night } = parkInfo.openingHours
  return (
    <Dialog
      title="Cẩm nang ca trực"
      subtitle={`${parkInfo.fullName} · ${parkInfo.address}`}
      onClose={onClose}
      width={720}
    >
      <div className="grid grid-cols-2 gap-3 text-ink">
        {[
          { ...day, icon: 'sun' as const, tone: 'bg-amber-50 text-amber-800' },
          { ...night, icon: 'moon' as const, tone: 'bg-indigo-50 text-indigo-800' },
        ].map(({ label, hours, notes, icon, tone }) => (
          <div key={label} className={`rounded-2xl p-4 ${tone}`}>
            <div className="flex items-center gap-2 font-bold">
              <Icon name={icon} /> {label}
            </div>
            <div className="my-1 text-[26px] font-extrabold text-ink">{hours}</div>
            {notes.map((note) => (
              <div key={note} className="text-[14px] text-slate-700">
                {note}
              </div>
            ))}
          </div>
        ))}
        <div className="col-span-2 rounded-2xl bg-brand-soft p-4 text-[15px]">
          <div className="flex items-center gap-2 font-bold text-brand">
            <Icon name="phone" /> Hỗ trợ và khách đoàn
          </div>
          <div className="mt-1">
            Hotline: <b>{parkInfo.hotlines.join(' | ')}</b>
          </div>
          <div>
            Phòng khách đoàn: <b>{parkInfo.groupContact}</b>
          </div>
          <div className="text-[13px] text-muted">{parkInfo.channels}</div>
        </div>
      </div>
    </Dialog>
  )
}
