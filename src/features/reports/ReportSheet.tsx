import logo from '../../assets/logo.png'
import { parkInfo } from '../../data/parkInfo'

type Cell = string | number

export interface ReportTable {
  head: string[]
  align: ('l' | 'c' | 'r')[]
  rows: Cell[][]
  /** Số cột đầu gộp lại cho chữ "Tổng cộng" */
  footSpan: number
  foot: Cell[]
  empty: string
}

const ALIGN = { l: 'text-left', c: 'text-center', r: 'text-right tabular-nums' }

export function ReportTableView({ table }: { table: ReportTable }) {
  const cell = (index: number) =>
    `border border-slate-300 px-1 py-1.5 break-words ${ALIGN[table.align[index]]}`
  return (
    <table className="w-full border-collapse text-[12.5px]">
      <thead>
        <tr className="bg-slate-100">
          {table.head.map((label) => (
            <th key={label} className="border border-slate-300 px-1 py-1.5 text-center">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row, key) => (
          <tr key={key}>
            {row.map((value, index) => (
              <td key={index} className={cell(index)}>
                {value}
              </td>
            ))}
          </tr>
        ))}
        {table.rows.length === 0 && (
          <tr>
            <td colSpan={table.head.length} className="border border-slate-300 py-3 text-center text-muted">
              {table.empty}
            </td>
          </tr>
        )}
        <tr className="bg-slate-200 font-bold">
          <td colSpan={table.footSpan} className="border border-slate-300 px-2 py-1.5 text-right">
            Tổng cộng
          </td>
          {table.foot.map((value, index) => (
            <td key={index} className={cell(table.footSpan + index)}>
              {value}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  )
}

export function ParkHead() {
  return (
    <div className="flex items-center gap-3">
      <img src={logo} alt="" className="h-14 w-auto" />
      <div>
        <div className="text-[18px] font-bold">{parkInfo.name}</div>
        <div className="text-[13px] text-slate-600">{parkInfo.address}</div>
      </div>
    </div>
  )
}

export function Signatures({ author }: { author: string }) {
  return (
    <div className="mt-2 grid grid-cols-4 text-center text-[13px]">
      {['Giám đốc', 'Kế toán', 'Phụ trách bộ phận', 'Người lập'].map((role) => (
        <div key={role}>
          <b>{role}</b>
          <small className="block italic text-muted">(Ký, ghi rõ họ tên)</small>
          <div className="mt-12 min-h-5 font-bold">{role === 'Người lập' && author}</div>
        </div>
      ))}
    </div>
  )
}
