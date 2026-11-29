const turkish: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
}

/** An address for a name: lower case, Turkish letters folded, words joined by "-". */
export function slugOf(name: string): string {
  return name
    .toLocaleLowerCase("tr")
    .replaceAll(/[çğıöşü]/g, (letter) => turkish[letter] ?? letter)
    .normalize("NFKD")
    .replaceAll(/\p{M}/gu, "")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-+|-+$/g, "")
}
