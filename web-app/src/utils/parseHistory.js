// Parse Google Dictionary's word-history format
// Key format: "sourceLang<targetLang<word" → "definition"

export function parseWordHistory(wordHistory) {
  if (!wordHistory || typeof wordHistory !== "object") return [];

  const words = [];

  for (const [key, definition] of Object.entries(wordHistory)) {
    const parts = key.split("<");
    if (parts.length < 3) continue;

    const sourceLang = parts[0];
    const targetLang = parts[1];
    const word = parts.slice(2).join("<"); // rejoin in case word contains '<'

    // Skip entries that look like long text / email snippets
    if (word.length > 80) continue;

    words.push({
      id: key,
      word: word.trim(),
      definition: definition.trim(),
      sourceLang,
      targetLang,
      isFavorite: false,
      tags: [],
      notes: "",
      reviewCount: 0,
      lastReviewed: null,
    });
  }

  return words;
}

// Filter only English dictionary lookups (en→en)
export function filterEnglishWords(words) {
  return words.filter((w) => w.sourceLang === "en" && w.targetLang === "en");
}

// Sort options
export function sortWords(words, sortBy) {
  const sorted = [...words];
  switch (sortBy) {
    case "alpha-asc":
      return sorted.sort((a, b) => a.word.localeCompare(b.word));
    case "alpha-desc":
      return sorted.sort((a, b) => b.word.localeCompare(a.word));
    case "missed-desc":
      return sorted.sort((a, b) => (b.missCount || 0) - (a.missCount || 0));
    case "lang":
      return sorted.sort((a, b) => a.sourceLang.localeCompare(b.sourceLang));
    default:
      return sorted;
  }
}
