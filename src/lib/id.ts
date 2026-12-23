/** Mã ngẫu nhiên cho bản ghi. Dùng getRandomValues vì randomUUID không có khi mở app qua http bằng địa chỉ IP. */
export const newId = () =>
  [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
