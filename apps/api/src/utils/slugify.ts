// Transliterated before the generic lowercase/strip pass below because JS's
// locale-insensitive toLowerCase() does NOT fold Turkish "İ" to plain "i" —
// it produces "i" + a combining dot above (U+0307), which would otherwise
// leak into the slug. Mapping these explicitly first avoids that entirely.
const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

export function slugify(value: string): string {
  const transliterated = value.replace(
    /[çÇğĞıİöÖşŞüÜ]/g,
    (char) => TURKISH_CHAR_MAP[char] ?? char
  );

  return transliterated
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}
