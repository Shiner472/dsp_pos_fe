/* Trạng thái mạng thật của máy. navigator.onLine chỉ biết có card mạng, nên phải thử ra internet. */

/** Trang trả về 204 rỗng, không gửi dữ liệu gì. Khi có POS server thì đổi sang địa chỉ kiểm tra của server. */
const PROBE_URL = 'https://www.gstatic.com/generate_204'
const TIMEOUT_MS = 4000
const RETRY_MS = 1500
const ONLINE_EVERY_MS = 10_000
const OFFLINE_EVERY_MS = 5000

async function probe() {
  try {
    await fetch(PROBE_URL, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return true
  } catch {
    return false
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function watchNetwork(onChange: (online: boolean) => void) {
  let run = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const check = async () => {
    const current = ++run
    clearTimeout(timer)
    let online = navigator.onLine
    if (online) {
      online = await probe()
      // Rớt một gói tin chưa phải là mất mạng: thử lại một lần
      if (!online && current === run) {
        await wait(RETRY_MS)
        online = navigator.onLine && (await probe())
      }
    }
    if (current !== run) return
    onChange(online)
    timer = setTimeout(() => void check(), online ? ONLINE_EVERY_MS : OFFLINE_EVERY_MS)
  }
  const recheck = () => void check()

  recheck()
  window.addEventListener('online', recheck)
  window.addEventListener('offline', recheck)
  return () => {
    run++
    clearTimeout(timer)
    window.removeEventListener('online', recheck)
    window.removeEventListener('offline', recheck)
  }
}
