const API_BASE = "https://api.dictionaryapi.dev/api/v2/entries/en";

// Common English suffixes and how to derive the base form
const SUFFIX_RULES = [
  { suffix: "ies", replace: "y" },     // stymies → stymy (then try stymie)
  { suffix: "ied", replace: "y" },     // stymied → stymy
  { suffix: "ying", replace: "y" },
  { suffix: "ing", replace: "" },      // deploying → deploy
  { suffix: "ing", replace: "e" },     // converging → converge
  { suffix: "ed", replace: "" },       // pledged → pledg (then try pledge)
  { suffix: "ed", replace: "e" },      // reinforced → reinforce
  { suffix: "s", replace: "" },        // senators → senator
  { suffix: "es", replace: "" },       // harnesses → harness
  { suffix: "er", replace: "" },
  { suffix: "ers", replace: "" },
  { suffix: "est", replace: "" },
  { suffix: "ly", replace: "" },       // mildly → mild
  { suffix: "tion", replace: "te" },   // proliferation → proliferate
  { suffix: "ment", replace: "" },     // procurement → procure... not quite
];

function getBaseFormCandidates(word) {
  const candidates = [];
  const lower = word.toLowerCase();

  for (const rule of SUFFIX_RULES) {
    if (lower.endsWith(rule.suffix) && lower.length > rule.suffix.length + 2) {
      const stem = lower.slice(0, -rule.suffix.length) + rule.replace;
      candidates.push(stem);
      // Also try adding 'e' for cases like pledged → pledge
      if (!rule.replace && !stem.endsWith("e")) {
        candidates.push(stem + "e");
      }
    }
  }

  return [...new Set(candidates)];
}

async function fetchFromAPI(word) {
  const res = await fetch(`${API_BASE}/${encodeURIComponent(word)}`);
  if (!res.ok) return null;

  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) return null;

  return data[0];
}

function extractPhonetic(entry) {
  // Try all phonetics entries for text
  const phonetic = entry.phonetic
    || entry.phonetics?.find((p) => p.text)?.text
    || "";

  // Try all phonetics entries for audio, prefer US pronunciation
  let audio = "";
  if (entry.phonetics) {
    const usAudio = entry.phonetics.find((p) => p.audio?.includes("-us"));
    const anyAudio = entry.phonetics.find((p) => p.audio);
    audio = usAudio?.audio || anyAudio?.audio || "";
  }

  return { phonetic, audio };
}

export async function fetchWordDetails(word) {
  try {
    // 1. Try the word as-is
    let entry = await fetchFromAPI(word);
    let { phonetic, audio } = entry ? extractPhonetic(entry) : { phonetic: "", audio: "" };

    // 2. If missing phonetic or audio, try base form candidates
    if (entry && (!phonetic || !audio)) {
      const candidates = getBaseFormCandidates(word);
      for (const candidate of candidates) {
        const baseEntry = await fetchFromAPI(candidate);
        if (!baseEntry) continue;

        const basePron = extractPhonetic(baseEntry);
        if (!phonetic && basePron.phonetic) phonetic = basePron.phonetic;
        if (!audio && basePron.audio) audio = basePron.audio;

        if (phonetic && audio) break;
      }
    }

    // 3. If original word not found at all, try base forms for everything
    if (!entry) {
      const candidates = getBaseFormCandidates(word);
      for (const candidate of candidates) {
        entry = await fetchFromAPI(candidate);
        if (entry) {
          const basePron = extractPhonetic(entry);
          phonetic = basePron.phonetic;
          audio = basePron.audio;
          break;
        }
      }
    }

    if (!entry) return null;

    // Extract all meanings with examples and synonyms
    const meanings = (entry.meanings || []).map((m) => ({
      partOfSpeech: m.partOfSpeech || "",
      definitions: (m.definitions || []).map((d) => ({
        definition: d.definition || "",
        example: d.example || "",
        synonyms: d.synonyms || [],
        antonyms: d.antonyms || [],
      })),
      synonyms: m.synonyms || [],
      antonyms: m.antonyms || [],
    }));

    return {
      word: entry.word,
      phonetic,
      audio,
      meanings,
    };
  } catch {
    return null;
  }
}
