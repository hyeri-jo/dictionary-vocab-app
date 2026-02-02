import { useState, useMemo } from "react";
import { useExtensionSync } from "./hooks/useExtensionSync";
import { useAuth } from "./hooks/useAuth";
import { useFirebaseSync } from "./hooks/useFirebaseSync";
import { sortWords } from "./utils/parseHistory";
import SearchBar from "./components/SearchBar";
import WordList from "./components/WordList";
import WordSearch from "./components/WordSearch";
import ReviewMode from "./components/ReviewMode";
import ImportModal from "./components/ImportModal";
import "./index.css";

export default function App() {
  const { words, isConnected, lastSync, importFromJSON, updateWord, deleteWord, addWord, refreshDetails, clearAllData } = useExtensionSync();
  const { user, loading: authLoading, login, logout } = useAuth();
  useFirebaseSync(user);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [filterLang, setFilterLang] = useState("all");
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [filterTag, setFilterTag] = useState("all");
  const [showImport, setShowImport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState("list"); // "list" | "review"

  // Get unique source languages
  const languages = useMemo(() => {
    const langs = new Set(words.map((w) => w.sourceLang));
    return [...langs].sort();
  }, [words]);

  // Get all unique tags
  const allTags = useMemo(() => {
    const tags = new Set(words.flatMap((w) => w.tags || []));
    return [...tags].sort();
  }, [words]);

  // Filter and sort words
  const filteredWords = useMemo(() => {
    let result = [...words];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.definition.toLowerCase().includes(q) ||
          w.tags.some((t) => t.includes(q))
      );
    }

    if (filterLang !== "all") {
      result = result.filter((w) => w.sourceLang === filterLang);
    }

    if (showFavOnly) {
      result = result.filter((w) => w.isFavorite);
    }

    if (filterTag !== "all") {
      result = result.filter((w) => w.tags?.includes(filterTag));
    }

    return sortWords(result, sortBy);
  }, [words, searchQuery, sortBy, filterLang, showFavOnly, filterTag]);

  const favCount = words.filter((w) => w.isFavorite).length;
  const enrichedCount = words.filter((w) => w.details).length;

  async function handleRefreshDetails() {
    setRefreshing(true);
    await refreshDetails();
    setRefreshing(false);
  }

  function handleClearAll() {
    if (window.confirm("Are you sure? This will delete all words, favorites, notes, and tags.")) {
      clearAllData();
      setShowSettings(false);
    }
  }

  if (view === "review") {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <ReviewMode
          words={filteredWords}
          onUpdate={updateWord}
          onExit={() => setView("list")}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">My Vocabulary</h1>
            <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1.5">
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${isConnected ? "bg-green-400" : "bg-gray-300"}`} />
              {words.length} words
              {isConnected ? " · extension connected" : ""}
              {lastSync && ` · synced ${lastSync.toLocaleTimeString()}`}
            </p>
          </div>
          <div className="flex gap-2 items-center">
            {!authLoading && (
              user ? (
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-600 hover:bg-gray-50"
                  title={user.email}
                >
                  {user.photoURL && (
                    <img src={user.photoURL} alt="" className="w-5 h-5 rounded-full" referrerPolicy="no-referrer" />
                  )}
                  <span className="hidden sm:inline">{user.displayName?.split(" ")[0]}</span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                </button>
              ) : (
                <button
                  onClick={login}
                  className="px-3 py-2 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50"
                >
                  Sign in
                </button>
              )
            )}
            <button
              onClick={() => setView("review")}
              disabled={filteredWords.length === 0}
              className="px-4 py-2 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Review
            </button>
            <button
              onClick={() => setShowImport(true)}
              className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Import
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50 ${showSettings ? "bg-gray-100" : ""}`}
              title="Settings"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Settings panel */}
        {showSettings && (
          <div className="max-w-3xl mx-auto px-4 pb-4 border-t border-gray-50">
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                onClick={handleRefreshDetails}
                disabled={refreshing}
                className="px-4 py-2 rounded-lg bg-green-500 text-white text-sm font-medium hover:bg-green-600 disabled:opacity-60"
              >
                {refreshing ? "Fetching..." : `Fetch Examples & Synonyms (${enrichedCount}/${words.length})`}
              </button>
              <button
                onClick={handleClearAll}
                className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-600"
              >
                Clear All Data
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {/* Word Search (add new words) */}
        <div className="mb-5">
          <WordSearch onAdd={addWord} existingWords={words} />
        </div>

        {/* Search & Filters */}
        <SearchBar
          onSearch={setSearchQuery}
          onSort={setSortBy}
          onFilterLang={setFilterLang}
          languages={languages}
        />

        {/* Filter chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setShowFavOnly(false)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              !showFavOnly ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All ({words.length})
          </button>
          <button
            onClick={() => setShowFavOnly(true)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              showFavOnly ? "bg-yellow-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Favorites ({favCount})
          </button>
        </div>

        {/* Tag filter chips */}
        {allTags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              onClick={() => setFilterTag("all")}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                filterTag === "all" ? "bg-blue-500 text-white" : "bg-blue-50 text-blue-600 hover:bg-blue-100"
              }`}
            >
              All tags
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setFilterTag(filterTag === tag ? "all" : tag)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  filterTag === tag ? "bg-blue-500 text-white" : "bg-blue-50 text-blue-600 hover:bg-blue-100"
                }`}
              >
                {tag} ({words.filter((w) => w.tags?.includes(tag)).length})
              </button>
            ))}
          </div>
        )}

        {/* Word List */}
        <div className="mt-5">
          <WordList words={filteredWords} onUpdate={updateWord} onDelete={deleteWord} />
        </div>

        {/* Summary */}
        {filteredWords.length > 0 && (
          <p className="mt-6 text-center text-xs text-gray-400">
            Showing {filteredWords.length} of {words.length} words
          </p>
        )}
      </main>

      {/* Import Modal */}
      {showImport && (
        <ImportModal
          onImport={importFromJSON}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  );
}
