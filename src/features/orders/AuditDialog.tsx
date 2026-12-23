import { Dialog } from '../../components/Dialog'
import { formatDateTime } from '../../lib/time'
import { useAuditStore } from '../../stores/audit'

const LIMIT = 200

export function AuditDialog({ onClose }: { onClose: () => void }) {
  const entries = useAuditStore((state) => state.entries)
  return (
    <Dialog
      title="Nhật ký máy POS"
      subtitle={`Chỉ xem, không sửa hoặc xóa được. Hiện ${LIMIT} dòng gần nhất.`}
      onClose={onClose}
      width={820}
    >
      <ul className="divide-y divide-line">
        {entries
          .slice(-LIMIT)
          .reverse()
          .map((entry) => (
            <li key={entry.id} className="flex gap-3 py-2 text-[14px]">
              <span className="w-32 shrink-0 text-muted tabular-nums">
                {formatDateTime(entry.at)}
              </span>
              <span className="min-w-0 flex-1">
                <b>{entry.action}</b>
                {entry.detail && <span className="block">{entry.detail}</span>}
                {entry.reason && <span className="block text-muted">Lý do: {entry.reason}</span>}
              </span>
              <span className="w-48 shrink-0 text-right text-[13px] text-muted">
                {entry.actor?.name ?? 'Chưa đăng nhập'}
                {entry.approver && <span className="block">Duyệt: {entry.approver.name}</span>}
              </span>
            </li>
          ))}
      </ul>
    </Dialog>
  )
}
