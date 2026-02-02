// Content script: Captures words from Google Dictionary popups
// and auto-syncs with the vocabulary web app

(function () {
  "use strict";

  // =========================================================
  // 1. Capture words from Google Dictionary popup on ANY page
  // =========================================================

  let lastCapturedWord = "";
  let lastCapturedTime = 0;

  function sendToBackground(word, definition, sourceLang = "en", targetLang = "en") {
    if (!word || word.trim().length === 0) return;
    word = word.trim();

    // Deduplicate within 3 seconds
    if (word === lastCapturedWord && Date.now() - lastCapturedTime < 3000) return;
    lastCapturedWord = word;
    lastCapturedTime = Date.now();

    // Skip long text, numbers, special chars
    if (word.length > 60) return;

    console.log("[Vocab Sync] Captured:", word);

    chrome.runtime.sendMessage({
      type: "WORD_CAPTURED",
      word,
      definition: definition || "",
      sourceLang,
      targetLang,
    });
  }

  // Extract word and definition from Google Dictionary's bubble
  // Structure: #gdx-bubble-host (shadow root) → #gdx-bubble-query (word) + #gdx-bubble-meaning (definition)
  function extractFromGdxBubble() {
    const host = document.getElementById("gdx-bubble-host");
    if (!host) return false;

    const shadow = host.shadowRoot;
    if (!shadow) return false;

    const wordEl = shadow.getElementById("gdx-bubble-query");
    const meaningEl = shadow.getElementById("gdx-bubble-meaning");

    if (!wordEl || !meaningEl) return false;

    // Word has middle dots for syllables (e.g. "ac·count·a·ble") — remove them
    const word = wordEl.textContent?.replace(/·/g, "").trim() || "";
    const definition = meaningEl.textContent?.trim() || "";

    if (word) {
      sendToBackground(word, definition);
      return true;
    }

    return false;
  }

  // Google Dictionary reuses #gdx-bubble-host — it's created once and content is updated.
  // So we listen for mouseup (covers double-click and text selection) and poll for the bubble.
  document.addEventListener("mouseup", () => {
    // Check multiple times as Google Dictionary may take a moment to render
    setTimeout(() => extractFromGdxBubble(), 500);
    setTimeout(() => extractFromGdxBubble(), 1000);
    setTimeout(() => extractFromGdxBubble(), 1500);
  });

  // =========================================================
  // 2. Auto-sync with web app (when running on localhost)
  // =========================================================

  // If we're on the web app page, set up auto-sync
  const isWebApp = location.hostname === "localhost";

  if (isWebApp) {
    // Listen for requests from the web app
    window.addEventListener("message", (event) => {
      if (event.source !== window) return;

      if (event.data?.type === "VOCAB_APP_REQUEST_WORDS") {
        chrome.runtime.sendMessage({ type: "GET_ALL_WORDS" }, (response) => {
          if (response?.words) {
            window.postMessage({
              type: "VOCAB_APP_WORDS_DATA",
              payload: response.words,
            }, "*");
          }
        });
      }

      if (event.data?.type === "VOCAB_APP_CLEAR_DATA") {
        chrome.runtime.sendMessage({ type: "CLEAR_ALL_DATA" });
      }

      if (event.data?.type === "VOCAB_APP_IMPORT_HISTORY") {
        chrome.runtime.sendMessage({
          type: "IMPORT_GOOGLE_DICT_HISTORY",
          payload: event.data.payload,
        }, (response) => {
          window.postMessage({
            type: "VOCAB_APP_IMPORT_RESULT",
            payload: response,
          }, "*");
        });
      }
    });

    // Listen for real-time new word notifications from background
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === "NEW_WORD") {
        window.postMessage({
          type: "VOCAB_APP_NEW_WORD",
          payload: { key: message.key, definition: message.definition },
        }, "*");
      }
    });

    // Auto-send words when page loads
    setTimeout(() => {
      window.postMessage({ type: "VOCAB_APP_EXTENSION_READY" }, "*");
    }, 500);
  }

  console.log("[Vocab Sync] Content script loaded.", isWebApp ? "(Web app mode)" : "(Capture mode)");
})();
