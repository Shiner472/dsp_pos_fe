const escape = (value: string | number) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Tải bảng dạng .xls (HTML), Excel mở trực tiếp và giữ được tiếng Việt */
export function downloadExcel(
  fileName: string,
  title: string,
  head: string[],
  rows: (string | number)[][],
) {
  const cells = (row: (string | number)[], tag: 'td' | 'th') =>
    `<tr>${row.map((cell) => `<${tag}>${escape(cell)}</${tag}>`).join('')}</tr>`
  const html =
    '<html><head><meta charset="utf-8"></head><body><table border="1">' +
    `<tr><td colspan="${head.length}"><b>${escape(title)}</b></td></tr>` +
    cells(head, 'th') +
    rows.map((row) => cells(row, 'td')).join('') +
    '</table></body></html>'
  const url = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${fileName}.xls`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
