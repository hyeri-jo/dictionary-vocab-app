import WordCard from "./WordCard";

export default function WordList({ words, onUpdate, onDelete }) {
  if (words.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
        <p className="text-sm">No words yet</p>
        <p className="text-xs mt-1">Import your Google Dictionary history to get started</p>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {words.map((word) => (
        <WordCard key={word.id} word={word} onUpdate={onUpdate} onDelete={onDelete} />
      ))}
    </div>
  );
}
