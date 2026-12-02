/**
 * Turkish case endings after a number, a time or a word, written with an apostrophe as the
 * target writes them: "8'i", "14:31'de", "18:00'e", "30 Eki'de". The ending follows how the last word is
 * spoken: its last vowel (vowel harmony) and its last sound.
 */
type Case = "accusative" | "locative" | "dative"

const units = [
  "sıfır",
  "bir",
  "iki",
  "üç",
  "dört",
  "beş",
  "altı",
  "yedi",
  "sekiz",
  "dokuz",
]
const tens = [
  "",
  "on",
  "yirmi",
  "otuz",
  "kırk",
  "elli",
  "altmış",
  "yetmiş",
  "seksen",
  "doksan",
]

/** The last spoken word of a whole number: 31 → "bir", 40 → "kırk", 100 → "yüz". */
function lastWord(n: number): string {
  const whole = Math.abs(Math.trunc(n))
  if (whole === 0) return units[0] ?? ""
  if (whole % 10 !== 0) return units[whole % 10] ?? ""
  if (whole % 100 !== 0) return tens[(whole % 100) / 10] ?? ""
  if (whole % 1000 !== 0) return "yüz"
  return "bin"
}

const vowels = "aıoueiöü"
const hard = "fsthşçkp"

function ending(word: string, of: Case): string {
  const lower = word.toLocaleLowerCase("tr")
  let vowel = "e"
  for (let i = lower.length - 1; i >= 0; i--) {
    const c = lower.charAt(i)
    if (vowels.includes(c)) {
      vowel = c
      break
    }
  }
  const last = lower.at(-1) ?? ""
  const endsInVowel = vowels.includes(last)
  const front = "eiöü".includes(vowel)
  if (of === "locative") {
    return `${hard.includes(last) ? "t" : "d"}${front ? "e" : "a"}`
  }
  if (of === "dative") {
    return `${endsInVowel ? "y" : ""}${front ? "e" : "a"}`
  }
  const four: Record<string, string> = {
    a: "ı",
    ı: "ı",
    o: "u",
    u: "u",
    e: "i",
    i: "i",
    ö: "ü",
    ü: "ü",
  }
  return `${endsInVowel ? "y" : ""}${four[vowel] ?? "i"}`
}

/** "8" → "'i", "4" → "'ü" (accusative); "1" → "'de" (locative). */
export function numberEnding(n: number, of: Case): string {
  return `'${ending(lastWord(n), of)}`
}

/** "14:31" → "'de", "14:30" → "'da", "14:00" → "'te": the minutes, or the hour at :00. */
export function timeEnding(time: string, of: Case): string {
  const [hour = "0", minute = "0"] = time.split(":")
  const minutes = Number(minute)
  return numberEnding(minutes === 0 ? Number(hour) : minutes, of)
}

/** "30 Eki" → "'de", "Kas" → "'ta": the ending of the last written word. */
export function wordEnding(word: string, of: Case): string {
  const last = word.trim().split(/\s+/).at(-1) ?? ""
  return /^\d+$/.test(last)
    ? numberEnding(Number(last), of)
    : `'${ending(last, of)}`
}
