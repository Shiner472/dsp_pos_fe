import { useNavigate } from 'react-router'
import { audit } from '../stores/audit'
import { useSessionStore } from '../stores/session'

/** Nhắc đang ở quyền trưởng ca; thoát thì về màn bán vé của thu ngân */
export function SupervisorBanner() {
  const navigate = useNavigate()
  const supervisor = useSessionStore((state) => state.supervisor)
  if (!supervisor) return null
  const leave = () => {
    audit('Trưởng ca thoát can thiệp', '')
    useSessionStore.setState({ supervisor: null })
    navigate('/sell')
  }
  return (
    <div className="flex items-center gap-3 bg-amber-100 px-4 py-1 text-[14px] font-bold text-amber-950">
      <span className="flex-1">
        Trưởng ca {supervisor.name} ({supervisor.code}) đang can thiệp
      </span>
      <button type="button" onClick={leave} className="btn btn-brand px-4">
        Thoát
      </button>
    </div>
  )
}
