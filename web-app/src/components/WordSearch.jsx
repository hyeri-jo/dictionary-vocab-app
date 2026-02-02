import { useState } from "react";
import { fetchWordDetails } from "../utils/dictionaryAPI";

export default function WordSearch({ onAdd, existingWords }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [searching, setSearching] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState("");

  const alreadyExists = result && existingWords.some(
    (w) => w.word.toLowerCase() === (result.word || query).toLowerCase()
  );

  async function handleSearch(e) {
    e.preventDefault();
    const word = query.trim();
    if (!word) return;

    setSearching(true);
    setResult(null);
    setError("");
    setAdded(false);

    const details = await fetchWordDetails(word);
    if (details) {
      setResult(details);
    } else {
      setError("Word not found. Try a different spelling.");
    }
    setSearching(false);
  }

  function handleAdd() {
    if (!result) return;
    const definition =
      result.meanings?.[0]?.definitions?.[0]?.definition || "";
    onAdd({
      word: result.word || query.trim(),
      definition,
      details: result,
    });
    setAdded(true);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAdded(false);
          }}
          placeholder="Search a word..."
          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <button
          type="submit"
          disabled={searching || !query.trim()}
          className="px-4 py-2 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-40"
        >
          {searching ? "..." : "Search"}
        </button>
      </form>

      {error && (
        <p className="mt-3 text-sm text-red-500">{error}</p>
      )}

      {result && (
        <div className="mt-4 space-y-3">
          {/* Word header */}
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-gray-900">
              {result.word}
            </span>
            {result.phonetic && (
              <span className="text-sm text-gray-400">{result.phonetic}</span>
            )}
            {result.audio && (
              <button
                onClick={() => new Audio(result.audio).play()}
                className="text-blue-500 hover:text-blue-600"
                title="Play pronunciation"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M15.536 8.464a5 5 0 010 7.072M17.95 6.05a8 8 0 010 11.9M6.5 8.788v6.424a.5.5 0 00.757.429l4.964-3.212a.5.5 0 000-.858L7.257 8.36a.5.5 0 00-.757.429z" />
                </svg>
              </button>
            )}
          </div>

          {/* Meanings */}
          {result.meanings?.map((m, i) => (
            <div key={i}>
              <span className="text-xs font-medium text-blue-500 uppercase">
                {m.partOfSpeech}
              </span>
              <ul className="mt-1 space-y-1">
                {m.definitions.slice(0, 3).map((d, j) => (
                  <li key={j} className="text-sm text-gray-700">
                    <span className="text-gray-400 mr-1">{j + 1}.</span>
                    {d.definition}
                    {d.example && (
                      <p className="mt-0.5 text-xs text-gray-400 italic pl-4">
                        &quot;{d.example}&quot;
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              {m.synonyms?.length > 0 && (
                <p className="mt-1 text-xs text-gray-400">
                  Synonyms: {m.synonyms.slice(0, 5).join(", ")}
                </p>
              )}
            </div>
          ))}

          {/* Add button */}
          <button
            onClick={handleAdd}
            disabled={added || alreadyExists}
            className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
              added
                ? "bg-green-100 text-green-700"
                : alreadyExists
                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                : "bg-blue-500 text-white hover:bg-blue-600"
            }`}
          >
            {added
              ? "Added!"
              : alreadyExists
              ? "Already in vocabulary"
              : "Add to my vocabulary"}
          </button>
        </div>
      )}
    </div>
  );
}
