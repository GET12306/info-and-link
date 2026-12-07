import type { Language } from "../types"

export const KANA_INITIALS = ["あ", "か", "さ", "た", "な", "は", "ま", "や", "ら", "わ"] as const
export const LATIN_INITIALS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"]
export const OTHER_INITIAL = "#"

const KANA_ROWS = ["あいうえおゔ", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの",
  "はひふへほ", "まみむめも", "やゆよ", "らりるれろ", "わゐゑをん"]
const SMALL_KANA = "ぁぃぅぇぉっゃゅょゎ"
const FULL_KANA = "あいうえおつやゆよわ"
const ROMAJI_ROWS = [
  ["", "あいうえお"], ["k", "かきくけこ"], ["s", "さしすせそ"], ["t", "たちつてと"],
  ["n", "なにぬねの"], ["h", "はひふへほ"], ["m", "まみむめも"], ["y", "やいゆえよ"],
  ["r", "らりるれろ"], ["w", "わゐうゑを"], ["g", "がぎぐげご"], ["z", "ざじずぜぞ"],
  ["d", "だぢづでど"], ["b", "ばびぶべぼ"], ["p", "ぱぴぷぺぽ"],
]
const ROMAJI = new Map([
  ...ROMAJI_ROWS.flatMap(([prefix, kana]) => [...kana].map((char, index) => [prefix + "aiueo"[index], char] as const)),
  ...Object.entries({ shi: "し", chi: "ち", tsu: "つ", fu: "ふ", ji: "じ" }),
])
for (const [prefix, kana] of Object.entries({
  ky: "き", gy: "ぎ", sh: "し", j: "じ", ch: "ち", ny: "に", hy: "ひ", by: "び", py: "ぴ", my: "み", ry: "り",
})) {
  for (const [index, vowel] of [..."auo"].entries()) ROMAJI.set(prefix + vowel, kana + "ゃゅょ"[index])
}

export function normalizeKana(value: string) {
  return value.normalize("NFKC").replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60))
}

function latinText(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/^[\s\p{P}]+/u, "").trim()
}

/** Derive a sort key from existing romanized Japanese names. */
function romanizedKana(value: string) {
  const words = latinText(value).toLowerCase().split(/[\s-]+/).filter(Boolean)
  return words.map(word => {
    let kana = ""
    while (word.length) {
      const syllable = [word.slice(0, 3), word.slice(0, 2), word[0]].find(key => ROMAJI.has(key))
      if (syllable) {
        kana += ROMAJI.get(syllable)
        word = word.slice(syllable.length)
      } else if (/^n(?:$|[^aeiouy])/.test(word)) {
        kana += "ん"
        word = word.slice(1)
      } else if (/^([^aeiou])\1|^tch/.test(word)) {
        kana += "っ"
        word = word.slice(1)
      } else {
        return kana
      }
    }
    return kana
  }).join("")
}

export function directoryReading(name: string, explicit?: string, romanized = "") {
  const kana = normalizeKana(explicit?.trim() || name.trim())
  if (/^[ぁ-ゖ]/.test(kana)) return kana
  return /^\p{Script=Han}/u.test(kana) ? romanizedKana(romanized) : ""
}

export function directoryInitial(key: string, mode: "kana" | "latin") {
  if (mode === "latin") return latinText(key)[0]?.toUpperCase().match(/^[A-Z]$/)?.[0] ?? OTHER_INITIAL

  const head = normalizeKana(key).normalize("NFD")[0] ?? ""
  if (!head) return OTHER_INITIAL
  const char = FULL_KANA[SMALL_KANA.indexOf(head)] ?? head
  const row = KANA_ROWS.findIndex(chars => chars.includes(char))
  return KANA_INITIALS[row] ?? OTHER_INITIAL
}

export function directoryNameCollator(lang: Language) {
  return new Intl.Collator(lang, { numeric: true, sensitivity: "base" })
}
