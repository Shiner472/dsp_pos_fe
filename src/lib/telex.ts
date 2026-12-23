/* Gõ Telex cho bàn phím ảo: nhận chuỗi đang có và phím vừa bấm, trả chuỗi mới. */

const TONES: Record<string, string> = {
  f: '\u0300',
  s: '\u0301',
  r: '\u0309',
  x: '\u0303',
  j: '\u0323',
}
const TONE_MARKS = Object.values(TONES)
const HAT = '\u0302'
const BREVE = '\u0306'
const HORN = '\u031b'

interface Letter {
  base: string
  shape: string
  tone: string
}

const split = (char: string): Letter => {
  const [base, ...marks] = char.normalize('NFD')
  return {
    base,
    shape: marks.find((mark) => !TONE_MARKS.includes(mark)) ?? '',
    tone: marks.find((mark) => TONE_MARKS.includes(mark)) ?? '',
  }
}
const join = (letters: Letter[]) =>
  letters.map(({ base, shape, tone }) => (base + shape + tone).normalize('NFC')).join('')

const isVowel = (letter: Letter | undefined) => !!letter && /[aeiouy]/i.test(letter.base)
const is = (letter: Letter | undefined, base: string) => letter?.base.toLowerCase() === base

/** Vị trí các nguyên âm của vần, bỏ "u" trong "qu" và "i" trong "gi" */
function rhyme(word: Letter[]) {
  let end = word.length - 1
  while (end >= 0 && !isVowel(word[end])) end--
  let start = end
  while (start > 0 && isVowel(word[start - 1])) start--
  const glide =
    (is(word[start - 1], 'q') && is(word[start], 'u')) ||
    (is(word[start - 1], 'g') && is(word[start], 'i'))
  if (glide && end > start) start++
  return { start, end }
}

function toneIndex(word: Letter[], start: number, end: number) {
  for (let i = end; i >= start; i--) if (word[i].shape) return i
  if (start === end || end < word.length - 1) return end
  return end - start === 2 ? start + 1 : start
}

export function telex(text: string, key: string) {
  const plain = text + key
  const match = text.match(/[\p{L}\p{M}]+$/u)
  if (!match) return plain
  const word = [...match[0].normalize('NFC')].map(split)
  const done = () => text.slice(0, match.index) + join(word)
  const last = word[word.length - 1]
  const lower = key.toLowerCase()

  if (lower === 'd' && is(last, 'd')) {
    last.base = last.base === 'D' ? 'Đ' : 'đ'
    return done()
  }
  if ('aeo'.includes(lower) && is(last, lower) && !last.shape) {
    last.shape = HAT
    return done()
  }

  const { start, end } = rhyme(word)
  if (end < 0) return plain

  if (lower === 'w') {
    const i = word.findIndex((l, k) => k >= start && k < end && is(l, 'u') && is(word[k + 1], 'o'))
    if (i >= 0) {
      word[i].shape = HORN
      word[i + 1].shape = HORN
      return done()
    }
    for (let k = end; k >= start; k--) {
      if (!/[aou]/i.test(word[k].base)) continue
      // "ua" + w là "ưa", không phải "uă"
      const target = is(word[k], 'a') && k > start && is(word[k - 1], 'u') ? k - 1 : k
      word[target].shape = is(word[target], 'a') ? BREVE : HORN
      return done()
    }
    return plain
  }

  if (lower === 'z' || TONES[lower]) {
    const current = word.find((letter) => letter.tone)
    const tone = TONES[lower] ?? ''
    if (!current && !tone) return plain
    if (current?.tone === tone) {
      // Gõ lặp phím dấu: bỏ dấu, giữ chữ cái
      current.tone = ''
      return done() + key
    }
    if (current) current.tone = ''
    if (tone) word[toneIndex(word, start, end)].tone = tone
    return done()
  }
  return plain
}
