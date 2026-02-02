import { useState, useEffect, useCallback, useRef } from "react";
import { parseWordHistory } from "../utils/parseHistory";
import { fetchWordDetails } from "../utils/dictionaryAPI";

const STORAGE_KEY = "dictionary-vocab-words";
const META_KEY = "dictionary-vocab-meta";
const DELETED_KEY = "dictionary-vocab-deleted";

function loadFromLocalStorage() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

function saveToLocalStorage(words, meta) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(words));
  localStorage.setItem(META_KEY, JSON.stringify(meta));
  // Notify Firebase sync hook that local data changed
  window.dispatchEvent(new CustomEvent("vocab-local-updated"));
}

export function useExtensionSync() {
  const [words, setWords] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const wordsRef = useRef(words);
  wordsRef.current = words;
  const deletedRef = useRef(new Set());

  // Load deleted IDs from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DELETED_KEY);
      if (saved) deletedRef.current = new Set(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  // Fetch details from Free Dictionary API for words missing them
  const enrichWord = useCallback(async (word) => {
    if (word.sourceLang !== "en" || word.targetLang !== "en") return word;
    if (word.details) return word; // already enriched

    const details = await fetchWordDetails(word.word);
    if (!details) return word;

    return { ...word, details };
  }, []);

  const mergeWords = useCallback((newWords) => {
    setWords((prev) => {
      const map = new Map(prev.map((w) => [w.id, w]));
      const toEnrich = [];

      for (const w of newWords) {
        if (deletedRef.current.has(w.id)) continue; // skip deleted words
        if (map.has(w.id)) {
          const existing = map.get(w.id);
          map.set(w.id, {
            ...w,
            isFavorite: existing.isFavorite,
            tags: existing.tags,
            notes: existing.notes,
            reviewCount: existing.reviewCount,
            lastReviewed: existing.lastReviewed,
            details: existing.details, // keep existing details
          });
        } else {
          map.set(w.id, w);
          if (w.sourceLang === "en" && w.targetLang === "en" && !w.details) {
            toEnrich.push(w.id);
          }
        }
      }

      const merged = Array.from(map.values());
      saveToLocalStorage(merged, { lastSync: Date.now() });

      // Enrich new words in the background (don't block)
      if (toEnrich.length > 0) {
        enrichNewWords(toEnrich);
      }

      return merged;
    });
    setLastSync(new Date());
  }, []);

  // Background enrichment of new words
  async function enrichNewWords(wordIds) {
    for (const id of wordIds) {
      // Small delay to avoid rate limiting
      await new Promise((r) => setTimeout(r, 300));

      setWords((prev) => {
        const word = prev.find((w) => w.id === id);
        if (!word || word.details) return prev;

        fetchWordDetails(word.word).then((details) => {
          if (!details) return;
          setWords((current) => {
            const next = current.map((w) =>
              w.id === id ? { ...w, details } : w
            );
            saveToLocalStorage(next, { lastSync: Date.now() });
            return next;
          });
        });

        return prev;
      });
    }
  }

  // Load saved data on mount
  useEffect(() => {
    const saved = loadFromLocalStorage();
    if (saved) {
      setWords(saved);
      try {
        const meta = JSON.parse(localStorage.getItem(META_KEY));
        if (meta?.lastSync) setLastSync(new Date(meta.lastSync));
      } catch {
        // ignore
      }
    }
  }, []);

  // Listen for messages from extension content script
  useEffect(() => {
    function handleMessage(event) {
      if (event.source !== window) return;

      // Extension is ready — request all words
      if (event.data?.type === "VOCAB_APP_EXTENSION_READY") {
        setIsConnected(true);
        window.postMessage({ type: "VOCAB_APP_REQUEST_WORDS" }, "*");
      }

      // Received all words from extension
      if (event.data?.type === "VOCAB_APP_WORDS_DATA") {
        setIsConnected(true);
        const parsed = parseWordHistory(event.data.payload);
        if (parsed.length > 0) {
          mergeWords(parsed);
        }
      }

      // Real-time new word from extension (user just looked it up)
      if (event.data?.type === "VOCAB_APP_NEW_WORD") {
        setIsConnected(true);
        const { key, definition } = event.data.payload;
        const parsed = parseWordHistory({ [key]: definition });
        if (parsed.length > 0) {
          // Un-delete if user looks up a previously deleted word again
          for (const w of parsed) {
            if (deletedRef.current.has(w.id)) {
              deletedRef.current.delete(w.id);
              localStorage.setItem(DELETED_KEY, JSON.stringify([...deletedRef.current]));
            }
          }
          mergeWords(parsed);
        }
      }

      // Import result
      if (event.data?.type === "VOCAB_APP_IMPORT_RESULT") {
        // Refresh words after import
        window.postMessage({ type: "VOCAB_APP_REQUEST_WORDS" }, "*");
      }
    }

    window.addEventListener("message", handleMessage);

    // Request words on mount (in case extension is already loaded)
    window.postMessage({ type: "VOCAB_APP_REQUEST_WORDS" }, "*");

    // Periodic sync every 30 seconds
    const interval = setInterval(() => {
      window.postMessage({ type: "VOCAB_APP_REQUEST_WORDS" }, "*");
    }, 30000);

    return () => {
      window.removeEventListener("message", handleMessage);
      clearInterval(interval);
    };
  }, [mergeWords]);

  // Manual import from JSON (paste from DevTools) — also saves to extension
  const importFromJSON = useCallback((jsonData) => {
    try {
      const data = typeof jsonData === "string" ? JSON.parse(jsonData) : jsonData;
      const history = data["word-history"] || data;
      const parsed = parseWordHistory(history);
      mergeWords(parsed);

      // Also send to extension so it persists there
      window.postMessage({
        type: "VOCAB_APP_IMPORT_HISTORY",
        payload: history,
      }, "*");

      return { success: true, count: parsed.length };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }, [mergeWords]);

  // Update a single word's user data
  const updateWord = useCallback((id, updates) => {
    setWords((prev) => {
      const next = prev.map((w) =>
        w.id === id ? { ...w, ...updates, updatedAt: Date.now() } : w
      );
      saveToLocalStorage(next, { lastSync: lastSync?.getTime() });
      return next;
    });
  }, [lastSync]);

  // Fetch examples/synonyms for all words that don't have details yet,
  // or that have details but are missing pronunciation
  const refreshDetails = useCallback(async () => {
    const toEnrich = wordsRef.current.filter(
      (w) => w.sourceLang === "en" && w.targetLang === "en" &&
        (!w.details || !w.details.audio || !w.details.phonetic)
    );

    for (const word of toEnrich) {
      await new Promise((r) => setTimeout(r, 300));
      const details = await fetchWordDetails(word.word);
      if (!details) continue;

      setWords((current) => {
        const next = current.map((w) =>
          w.id === word.id ? { ...w, details } : w
        );
        saveToLocalStorage(next, { lastSync: Date.now() });
        return next;
      });
    }

    return toEnrich.length;
  }, []);

  // Clear all data (localStorage + extension storage)
  const clearAllData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(META_KEY);
    localStorage.removeItem(DELETED_KEY);
    deletedRef.current = new Set();
    setWords([]);
    setLastSync(null);
    // Also tell extension to clear
    window.postMessage({ type: "VOCAB_APP_CLEAR_DATA" }, "*");
  }, []);

  // Delete a single word
  const deleteWord = useCallback((id) => {
    deletedRef.current.add(id);
    localStorage.setItem(DELETED_KEY, JSON.stringify([...deletedRef.current]));
    setWords((prev) => {
      const next = prev.filter((w) => w.id !== id);
      saveToLocalStorage(next, { lastSync: lastSync?.getTime() });
      return next;
    });
    // Notify Firebase sync to delete from Firestore
    window.dispatchEvent(new CustomEvent("vocab-local-deleted", { detail: { deletedIds: [id] } }));
  }, [lastSync]);

  // Add a new word manually (used by WordSearch on mobile)
  const addWord = useCallback((wordObj) => {
    const id = `en<en<${wordObj.word.toLowerCase()}`;
    // Un-delete if previously deleted
    if (deletedRef.current.has(id)) {
      deletedRef.current.delete(id);
      localStorage.setItem(DELETED_KEY, JSON.stringify([...deletedRef.current]));
    }
    setWords((prev) => {
      if (prev.some((w) => w.id === id)) return prev; // already exists
      const newWord = {
        id,
        word: wordObj.word,
        definition: wordObj.definition || "",
        sourceLang: "en",
        targetLang: "en",
        isFavorite: false,
        tags: [],
        notes: "",
        reviewCount: 0,
        lastReviewed: null,
        details: wordObj.details || null,
        updatedAt: Date.now(),
      };
      const next = [newWord, ...prev];
      saveToLocalStorage(next, { lastSync: Date.now() });
      return next;
    });
    setLastSync(new Date());
  }, []);

  // Listen for Firestore pull changes (vocab-storage-changed event)
  useEffect(() => {
    const handleFirestoreChange = () => {
      const saved = loadFromLocalStorage();
      if (saved) {
        setWords(saved);
        setLastSync(new Date());
      }
    };
    window.addEventListener("vocab-storage-changed", handleFirestoreChange);
    return () => window.removeEventListener("vocab-storage-changed", handleFirestoreChange);
  }, []);

  return { words, isConnected, lastSync, importFromJSON, updateWord, deleteWord, addWord, refreshDetails, clearAllData };
}
