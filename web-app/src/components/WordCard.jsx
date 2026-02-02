import { useState } from "react";

export default function WordCard({ word, onUpdate, onDelete }) {
  const [showNotes, setShowNotes] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [noteText, setNoteText] = useState(word.notes || "");
  const [tagInput, setTagInput] = useState("");

  const details = word.details;

  function toggleFavorite() {
    onUpdate(word.id, { isFavorite: !word.isFavorite });
  }

  function saveNotes() {
    onUpdate(word.id, { notes: noteText });
    setShowNotes(false);
  }

  function addTag(e) {
    if (e.key === "Enter" && tagInput.trim()) {
      const newTags = [...new Set([...word.tags, tagInput.trim().toLowerCase()])];
      onUpdate(word.id, { tags: newTags });
      setTagInput("");
    }
  }

  function removeTag(tag) {
    onUpdate(word.id, { tags: word.tags.filter((t) => t !== tag) });
  }

  function playAudio() {
    if (details?.audio) {
      new Audio(details.audio).play();
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold text-gray-900 truncate">{word.word}</h3>
            {details?.phonetic && (
              <span className="text-xs text-gray-400">{details.phonetic}</span>
            )}
            {details?.audio && (
              <button
                onClick={playAudio}
                className="p-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-500"
                title="Play pronunciation"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                </svg>
              </button>
            )}
            <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-500 uppercase">
              {word.sourceLang}
            </span>
            {word.missCount > 0 && (
              <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-50 text-red-500">
                missed {word.missCount}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">{word.definition}</p>
        </div>
        <div className="flex gap-1 shrink-0">
          {details && (
            <button
              onClick={() => setShowDetails(!showDetails)}
              className={`p-1.5 rounded-lg hover:bg-gray-100 transition-colors ${
                showDetails ? "text-blue-500" : "text-gray-400 hover:text-gray-600"
              }`}
              title="Examples & Synonyms"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          )}
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            title="Notes"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={toggleFavorite}
            className={`p-1.5 rounded-lg hover:bg-gray-100 transition-colors ${
              word.isFavorite ? "text-yellow-500" : "text-gray-300 hover:text-yellow-400"
            }`}
            title="Favorite"
          >
            <svg className="w-4 h-4" fill={word.isFavorite ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </button>
          <button
            onClick={() => onDelete(word.id)}
            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-300 hover:text-red-400 transition-colors"
            title="Delete word"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Expanded details: examples, synonyms, meanings */}
      {showDetails && details && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-3">
          {details.meanings.map((meaning, i) => (
            <div key={i}>
              <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-purple-50 text-purple-600 italic">
                {meaning.partOfSpeech}
              </span>
              {meaning.definitions.slice(0, 3).map((def, j) => (
                <div key={j} className="mt-1.5 ml-1">
                  <p className="text-sm text-gray-700">{j + 1}. {def.definition}</p>
                  {def.example && (
                    <p className="mt-0.5 text-xs text-gray-400 italic ml-3">
                      &ldquo;{def.example}&rdquo;
                    </p>
                  )}
                  {def.synonyms.length > 0 && (
                    <div className="mt-1 ml-3 flex flex-wrap gap-1">
                      {def.synonyms.slice(0, 5).map((syn) => (
                        <span key={syn} className="px-1.5 py-0.5 rounded text-[10px] bg-green-50 text-green-600">
                          {syn}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {meaning.synonyms.length > 0 && (
                <div className="mt-2 ml-1">
                  <span className="text-[11px] font-medium text-gray-500">Synonyms: </span>
                  <span className="text-xs text-green-600">
                    {meaning.synonyms.slice(0, 8).join(", ")}
                  </span>
                </div>
              )}
              {meaning.antonyms.length > 0 && (
                <div className="mt-1 ml-1">
                  <span className="text-[11px] font-medium text-gray-500">Antonyms: </span>
                  <span className="text-xs text-red-500">
                    {meaning.antonyms.slice(0, 5).join(", ")}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tags */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {word.tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-600"
          >
            {tag}
            <button onClick={() => removeTag(tag)} className="hover:text-blue-800">&times;</button>
          </span>
        ))}
        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={addTag}
          placeholder="+ tag"
          className="px-2 py-0.5 text-xs rounded-full border border-dashed border-gray-300 w-16 focus:w-24 transition-all focus:outline-none focus:border-blue-400"
        />
      </div>

      {/* Notes */}
      {showNotes && (
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && saveNotes()}
            placeholder="Add a note..."
            className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={saveNotes}
            className="px-3 py-1.5 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600"
          >
            Save
          </button>
        </div>
      )}

      {word.notes && !showNotes && (
        <p className="mt-2 text-xs text-gray-400 italic">Note: {word.notes}</p>
      )}
    </div>
  );
}
