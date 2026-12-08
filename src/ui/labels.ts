// Soft hyphens for long words, so narrow phone columns break them cleanly
// instead of mid-letter. Tests require an entry for every category-name word
// of 9+ letters.
export const SOFT_HYPHENS: Readonly<Record<string, string>> = {
  Knowledge: "Know\u00ADledge",
  Mythology: "Mytho\u00ADlogy",
  Literature: "Litera\u00ADture",
  Architecture: "Archi\u00ADtecture",
  Geography: "Geo\u00ADgraphy",
  Television: "Tele\u00ADvision",
  Inventions: "Inven\u00ADtions",
  Programming: "Program\u00ADming",
};

export const hyphenate = (name: string): string => name.replace(/[A-Za-z]+/g, w => SOFT_HYPHENS[w] || w);
