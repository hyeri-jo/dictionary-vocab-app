import { useState, useMemo, useRef, useCallback } from "react";

export default function ReviewMode({ words, onUpdate, onExit }) {
  const [selectedTag, setSelectedTag] = useState(null); // null = not chosen yet, "all" = all words
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [score, setScore] = useState({ correct: 0, incorrect: 0 });
  const reviewListRef = useRef([]);

  // Collect all tags from the words passed in
  const allTags = useMemo(() => {
    const tags = new Set(words.flatMap((w) => w.tags || []));
    return [...tags].sort();
  }, [words]);

  // Build the review list once when a tag is selected, store in ref so it never re-shuffles
  const startReview = useCallback((tag) => {
    const filtered = tag === "all"
      ? words
      : words.filter((w) => w.tags?.includes(tag));
    reviewListRef.current = [...filtered].sort(() => Math.random() - 0.5);
    setSelectedTag(tag);
    setCurrentIndex(0);
    setShowAnswer(false);
    setScore({ correct: 0, incorrect: 0 });
  }, [words]);

  const reviewableWords = reviewListRef.current;

  // Tag selection screen
  if (!selectedTag) {
    return (
      <div className="max-w-md mx-auto py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-gray-900">Choose words to review</h2>
          <button onClick={onExit} className="text-sm text-gray-400 hover:text-gray-600">Cancel</button>
        </div>

        <div className="grid gap-2">
          <button
            onClick={() => startReview("all")}
            className="w-full px-4 py-3 rounded-lg bg-white border border-gray-200 text-left hover:border-blue-300 hover:bg-blue-50 transition-colors"
          >
            <span className="text-sm font-medium text-gray-900">All words</span>
            <span className="ml-2 text-xs text-gray-400">{words.length} words</span>
          </button>

          {allTags.map((tag) => {
            const count = words.filter((w) => w.tags?.includes(tag)).length;
            return (
              <button
                key={tag}
                onClick={() => startReview(tag)}
                className="w-full px-4 py-3 rounded-lg bg-white border border-gray-200 text-left hover:border-blue-300 hover:bg-blue-50 transition-colors"
              >
                <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-600">{tag}</span>
                <span className="ml-2 text-xs text-gray-400">{count} words</span>
              </button>
            );
          })}
        </div>

        {allTags.length === 0 && (
          <p className="mt-4 text-xs text-gray-400 text-center">
            No tags yet. Add tags to words to review by category.
          </p>
        )}
      </div>
    );
  }

  if (reviewableWords.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">No words to review.</p>
        <button onClick={onExit} className="mt-4 text-blue-500 hover:underline text-sm">
          Go back
        </button>
      </div>
    );
  }

  const current = reviewableWords[currentIndex];
  const total = reviewableWords.length;
  const progress = ((currentIndex) / total) * 100;
  const isDone = currentIndex >= total;

  function handleReveal() {
    setShowAnswer(true);
  }

  function handleNext(knew) {
    if (knew) {
      setScore((s) => ({ ...s, correct: s.correct + 1 }));
      onUpdate(current.id, {
        reviewCount: (current.reviewCount || 0) + 1,
        lastReviewed: Date.now(),
      });
    } else {
      setScore((s) => ({ ...s, incorrect: s.incorrect + 1 }));
      const tags = current.tags || [];
      onUpdate(current.id, {
        reviewCount: (current.reviewCount || 0) + 1,
        missCount: (current.missCount || 0) + 1,
        lastReviewed: Date.now(),
        tags: tags.includes("missed") ? tags : [...tags, "missed"],
      });
    }
    setShowAnswer(false);
    setCurrentIndex((i) => i + 1);
  }

  function handleRestart() {
    // Re-shuffle the same set of words
    reviewListRef.current = [...reviewListRef.current].sort(() => Math.random() - 0.5);
    setCurrentIndex(0);
    setScore({ correct: 0, incorrect: 0 });
    setShowAnswer(false);
  }

  if (isDone) {
    const total = score.correct + score.incorrect;
    const pct = total > 0 ? Math.round((score.correct / total) * 100) : 0;
    return (
      <div className="max-w-md mx-auto text-center py-12">
        <div className="text-5xl mb-4">{pct >= 80 ? "\u{1F389}" : pct >= 50 ? "\u{1F44D}" : "\u{1F4AA}"}</div>
        <h2 className="text-2xl font-bold text-gray-900">Review Complete!</h2>
        <p className="mt-2 text-gray-500">
          {score.correct} / {total} correct ({pct}%)
        </p>
        <div className="mt-6 flex gap-3 justify-center">
          <button
            onClick={handleRestart}
            className="px-5 py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600"
          >
            Retry
          </button>
          <button
            onClick={() => { reviewListRef.current = []; setSelectedTag(null); }}
            className="px-5 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Change tag
          </button>
          <button
            onClick={onExit}
            className="px-5 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      {/* Progress */}
      <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
        <span>
          {currentIndex + 1} / {total}
          {selectedTag !== "all" && (
            <span className="ml-2 px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-600 text-[10px] font-medium">{selectedTag}</span>
          )}
        </span>
        <button onClick={onExit} className="text-gray-400 hover:text-gray-600">Exit review</button>
      </div>
      <div className="w-full h-1.5 bg-gray-100 rounded-full mb-8">
        <div
          className="h-full bg-blue-500 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-8 text-center">
          <span className="text-xs text-gray-400 uppercase tracking-wide">
            {current.sourceLang} → {current.targetLang}
          </span>
          <h2 className="mt-3 text-3xl font-bold text-gray-900">{current.word}</h2>
          {current.missCount > 0 && (
            <p className="mt-1 text-xs text-red-400">missed {current.missCount} time{current.missCount > 1 ? "s" : ""}</p>
          )}
        </div>

        {showAnswer ? (
          <div className="border-t border-gray-100 p-8">
            <p className="text-center text-gray-700 leading-relaxed">{current.definition}</p>
            <div className="mt-8 flex gap-3 justify-center">
              <button
                onClick={() => handleNext(false)}
                className="flex-1 max-w-[140px] py-2.5 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50"
              >
                Didn't know
              </button>
              <button
                onClick={() => handleNext(true)}
                className="flex-1 max-w-[140px] py-2.5 rounded-lg bg-green-500 text-white text-sm font-medium hover:bg-green-600"
              >
                Got it!
              </button>
            </div>
          </div>
        ) : (
          <div className="border-t border-gray-100 p-8 text-center">
            <button
              onClick={handleReveal}
              className="px-8 py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600"
            >
              Show definition
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
