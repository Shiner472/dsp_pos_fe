import type { Counter, CounterZone } from '../types'

export const counterZones: CounterZone[] = [
  { id: 'llq', name: 'Khu cổng 1 - LLQ', color: 'var(--color-zone-llq)', isGate: true },
  { id: 'tt', name: 'Khu cổng 2 - TT', color: 'var(--color-zone-tt)', isGate: true },
  { id: 'hb', name: 'Khu cổng 1A - HB', color: 'var(--color-zone-hb)', isGate: true },
  { id: 'dsn', name: 'Đầm Sen Nước', color: 'var(--color-zone-dsn)', isGate: false },
  { id: 'games', name: 'Quầy trò chơi', color: 'var(--color-zone-games)', isGate: false },
]

export const counters: Counter[] = [
  { id: '1.1', name: 'Quầy vé 1.1', zoneId: 'llq', terminalNo: 102, catalogId: 'LLQ' },
  { id: '1.2', name: 'Quầy vé 1.2', zoneId: 'llq', terminalNo: 105, catalogId: 'LLQ' },
  { id: '1.3', name: 'Quầy vé 1.3', zoneId: 'llq', terminalNo: 106, catalogId: 'LLQ' },
  { id: '1.4', name: 'Quầy vé 1.4', zoneId: 'llq', terminalNo: 107, catalogId: 'LLQ' },
  { id: '1.5', name: 'Quầy vé 1.5', zoneId: 'llq', terminalNo: 108, catalogId: 'LLQ' },
  { id: '2.1', name: 'Quầy vé 2.1', zoneId: 'tt', terminalNo: 103, catalogId: 'TT' },
  { id: '2.2', name: 'Quầy vé 2.2', zoneId: 'tt', terminalNo: 109, catalogId: 'TT' },
  { id: '2.3', name: 'Quầy vé 2.3', zoneId: 'tt', terminalNo: 110, catalogId: 'TT' },
  { id: '2.4', name: 'Quầy vé 2.4', zoneId: 'tt', terminalNo: 111, catalogId: 'TT' },
  { id: '2.5', name: 'Quầy vé 2.5', zoneId: 'tt', terminalNo: 112, catalogId: 'TT' },
  { id: 'TD1', name: 'Thể Dục 1', zoneId: 'tt', terminalNo: 113, catalogId: 'TT' },
  { id: 'TD2', name: 'Thể Dục 2', zoneId: 'tt', terminalNo: 114, catalogId: 'TT' },
  { id: 'TD3', name: 'Thể Dục 3', zoneId: 'tt', terminalNo: 115, catalogId: 'TT' },
  { id: 'TD4', name: 'Thể Dục 4', zoneId: 'tt', terminalNo: 116, catalogId: 'TT' },
  { id: '1A.1', name: 'Quầy vé 1A.1', zoneId: 'hb', terminalNo: 117, catalogId: 'HB' },
  { id: '1A.2', name: 'Quầy vé 1A.2', zoneId: 'hb', terminalNo: 118, catalogId: 'HB' },
  { id: '1A.3', name: 'Quầy vé 1A.3', zoneId: 'hb', terminalNo: 101, catalogId: 'HB' },
  { id: '1A.4', name: 'Quầy vé 1A.4', zoneId: 'hb', terminalNo: 119, catalogId: 'HB' },
  { id: '1A.5', name: 'Quầy vé 1A.5', zoneId: 'hb', terminalNo: 120, catalogId: 'HB' },
  { id: 'DP1', name: 'Quầy Dự phòng 1', zoneId: 'hb', terminalNo: 121, catalogId: null },
  { id: 'DP2', name: 'Quầy Dự phòng 2', zoneId: 'hb', terminalNo: 122, catalogId: null },
  { id: 'DP3', name: 'Quầy Dự phòng 3', zoneId: 'hb', terminalNo: 123, catalogId: null },
  { id: 'DP4', name: 'Quầy Dự phòng 4', zoneId: 'hb', terminalNo: 124, catalogId: null },
  { id: 'DP5', name: 'Quầy Dự phòng 5', zoneId: 'hb', terminalNo: 125, catalogId: null },
  { id: 'DSN01', name: 'Quầy Đầm Sen Nước 01', zoneId: 'dsn', terminalNo: 126, catalogId: 'DSN' },
  { id: 'XD', name: 'Quầy Xe điện', zoneId: 'games', terminalNo: 127, catalogId: 'XD' },
  { id: 'BT1', name: 'Quầy Bến thuyền 1', zoneId: 'games', terminalNo: 128, catalogId: 'BT1' },
  { id: 'TB', name: 'Quầy Teambuilding', zoneId: 'games', terminalNo: 129, catalogId: 'TB' },
  { id: 'KTN1', name: 'Quầy Khu thiếu nhi', zoneId: 'games', terminalNo: 130, catalogId: 'KTN1' },
  { id: 'VQ', name: 'Quầy Vòng Quay Đầm Sen', zoneId: 'games', terminalNo: 131, catalogId: 'VQ' },
  { id: 'BD', name: 'Quầy Băng đăng', zoneId: 'games', terminalNo: 104, catalogId: 'BD' },
  { id: 'LDKD', name: 'Quầy Lâu đài kinh dị', zoneId: 'games', terminalNo: 132, catalogId: 'LDKD' },
  { id: 'TC', name: 'Quầy Thủy cung', zoneId: 'games', terminalNo: 133, catalogId: 'TC' },
  { id: 'DP', name: 'Quầy Dự phòng', zoneId: 'games', terminalNo: 134, catalogId: null },
  { id: 'VXKG', name: 'Quầy Vòng Quay Không Gian', zoneId: 'games', terminalNo: 135, catalogId: 'VXKG' },
  { id: 'CV', name: 'Quầy Cầu Vồng', zoneId: 'games', terminalNo: 136, catalogId: 'CV' },
  { id: 'KTN2', name: 'Quầy Khu thiếu nhi 2', zoneId: 'games', terminalNo: 137, catalogId: 'KTN2' },
  { id: 'KTN3', name: 'Quầy Khu thiếu nhi 3', zoneId: 'games', terminalNo: 138, catalogId: 'KTN3' },
  { id: 'MNR', name: 'Quầy Monorail', zoneId: 'games', terminalNo: 139, catalogId: 'MNR' },
]

/** Vé được bán tại từng nhóm quầy (mã vé trong products.ts) */
export const counterCatalogs: Record<string, string[]> = {
  LLQ: [
    'pos-17', 'pos-18', 'pos-11', 'pos-12', 'pos-09', 'x-01', 'pos-08', 'pos-02', 'pos-01',
    'pos-14', 'pos-06', 'pos-05', 'pos-10', 'pos-16', 'x-07', 'pos-07', 'pos-04', 'pos-03',
    'pos-15',
  ],
  HB: [
    'pos-13', 'pos-17', 'pos-18', 'pos-11', 'pos-12', 'pos-09', 'x-01', 'pos-08', 'pos-02',
    'pos-01', 'pos-14', 'pos-06', 'pos-05', 'pos-10', 'pos-16', 'x-07', 'pos-07', 'pos-04',
    'pos-03', 'pos-15',
  ],
  TT: [
    'pos-13', 'pos-17', 'pos-18', 'pos-11', 'pos-12', 'x-02', 'x-03', 'pos-09', 'x-01',
    'pos-08', 'pos-02', 'x-04', 'pos-01', 'pos-14', 'pos-06', 'pos-05', 'pos-10', 'pos-16',
    'x-07', 'pos-07', 'pos-04', 'pos-03', 'pos-15',
  ],
  DSN: [
    'x-05', 'x-06', 'x-08', 'x-09', 'x-10',
  ],
  BD: [
    'x-17', 'x-21', 'x-18', 'x-19', 'x-20', 'x-58', 'x-59', 'x-12', 'x-11', 'x-22', 'x-23',
    'x-40', 'x-60',
  ],
  BT1: [
    'x-17', 'x-21', 'x-19', 'x-12', 'x-13', 'x-11', 'x-48', 'x-22', 'x-41', 'x-42', 'x-43',
    'x-44', 'x-45', 'x-46', 'x-47', 'x-49', 'x-50', 'x-51', 'x-53', 'x-54', 'x-61', 'x-52',
  ],
  CV: [
    'x-17', 'x-21', 'x-19', 'x-12', 'x-08', 'y-01', 'x-11', 'x-24', 'x-26', 'x-27', 'x-28',
    'x-25',
  ],
  KTN1: [
    'x-17', 'x-21', 'x-19', 'x-12', 'x-08', 'x-15', 'x-11', 'x-48', 'x-22', 'x-41', 'x-42',
    'x-43', 'x-44', 'x-45', 'x-46', 'x-47', 'x-49', 'x-50', 'x-51', 'x-53', 'x-54', 'x-56',
    'x-61', 'x-60', 'x-55', 'x-52',
  ],
  KTN2: [
    'x-17', 'x-21', 'x-19', 'x-12', 'x-15', 'x-13', 'x-11', 'x-48', 'x-22', 'x-41', 'x-42',
    'x-43', 'x-44', 'x-45', 'x-46', 'x-47', 'x-49', 'x-50', 'x-51', 'x-53', 'x-54', 'x-56',
    'x-61', 'x-60', 'x-55', 'x-52',
  ],
  KTN3: [
    'x-21', 'x-15', 'x-48', 'x-22', 'x-41', 'x-42', 'x-43', 'x-44', 'x-45', 'x-46', 'x-47',
    'x-49', 'x-50', 'x-51', 'x-53', 'x-54', 'x-56', 'x-61', 'x-60', 'x-55', 'x-52',
  ],
  LDKD: [
    'x-17', 'x-21', 'x-19', 'x-12', 'y-02', 'y-01', 'x-29', 'x-30', 'x-31', 'x-32', 'x-33',
    'x-34', 'x-62', 'x-63', 'x-57', 'x-55',
  ],
  MNR: [
    'x-17', 'x-21', 'x-12', 'x-15', 'x-13', 'x-11', 'x-48', 'x-22', 'x-41', 'x-42', 'x-43',
    'x-44', 'x-45', 'x-47', 'x-49', 'x-50', 'x-51', 'x-53', 'x-54', 'x-56', 'x-61', 'x-60',
    'x-55', 'x-52',
  ],
  TB: [
    'x-17', 'x-21', 'x-19', 'x-64', 'x-65', 'x-12', 'x-66', 'x-67', 'x-68',
  ],
  TC: [
    'x-17', 'x-21', 'x-19', 'x-64', 'x-65', 'x-12', 'x-08', 'x-11', 'x-66', 'x-67', 'x-68',
  ],
  VQ: [
    'x-17', 'x-21', 'x-19', 'x-12', 'x-11', 'tc-10', 'x-24', 'x-26', 'x-27', 'x-28', 'x-25',
  ],
  VXKG: [
    'x-12', 'y-01', 'x-29', 'x-30', 'x-31',
  ],
  XD: [
    'x-17', 'x-21', 'x-18', 'x-19', 'x-38', 'x-20', 'x-39', 'x-12', 'x-11', 'x-35', 'x-36',
    'x-37', 'x-50', 'x-56', 'x-61',
  ],
}
