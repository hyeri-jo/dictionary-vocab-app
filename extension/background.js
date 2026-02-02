// Background service worker
// Stores captured words and serves them to the web app

// Handle messages from web app (via externally_connectable)
chrome.runtime.onMessageExternal.addListener((message, sender, sendResponse) => {
  if (message.type === "GET_ALL_WORDS") {
    chrome.storage.local.get("word_history", (data) => {
      sendResponse({ words: data.word_history || {} });
    });
    return true; // async response
  }

  if (message.type === "PING") {
    sendResponse({ status: "connected", version: "2.0.0" });
    return true;
  }
});

// Handle messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "WORD_CAPTURED") {
    const { word, definition, sourceLang, targetLang } = message;
    const key = `${sourceLang}<${targetLang}<${word}`;

    chrome.storage.local.get("word_history", (data) => {
      const history = data.word_history || {};
      history[key] = definition;
      chrome.storage.local.set({ word_history: history }, () => {
        sendResponse({ success: true });
        // Notify any connected web app tabs
        notifyWebApp({ type: "NEW_WORD", key, definition });
      });
    });
    return true;
  }

  if (message.type === "CLEAR_ALL_DATA") {
    chrome.storage.local.remove("word_history", () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (message.type === "IMPORT_GOOGLE_DICT_HISTORY") {
    // Merge imported Google Dictionary history into our storage
    const imported = message.payload;
    chrome.storage.local.get("word_history", (data) => {
      const history = data.word_history || {};
      Object.assign(history, imported);
      chrome.storage.local.set({ word_history: history }, () => {
        sendResponse({ success: true, count: Object.keys(imported).length });
      });
    });
    return true;
  }

  if (message.type === "GET_ALL_WORDS") {
    chrome.storage.local.get("word_history", (data) => {
      sendResponse({ words: data.word_history || {} });
    });
    return true;
  }
});

// Notify web app tabs about new words
async function notifyWebApp(data) {
  try {
    const tabs = await chrome.tabs.query({ url: ["http://localhost:*/*"] });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, data).catch(() => {});
    }
  } catch {
    // no tabs found
  }
}

// On install, show a notification in console
chrome.runtime.onInstalled.addListener(() => {
  console.log("[Dictionary Vocab Sync] Extension installed.");
});
