// Load word count
chrome.storage.local.get("word_history", (data) => {
  const count = Object.keys(data.word_history || {}).length;
  document.getElementById("word-count").textContent = count;
});

// Open web app
document.getElementById("btn-open-app").addEventListener("click", () => {
  chrome.tabs.create({ url: "http://localhost:5173" });
});

// Toggle import area
document.getElementById("btn-import-toggle").addEventListener("click", () => {
  document.getElementById("import-area").classList.toggle("show");
});

// Import
document.getElementById("btn-import").addEventListener("click", () => {
  const msgEl = document.getElementById("import-msg");
  const input = document.getElementById("import-data").value.trim();

  if (!input) {
    msgEl.className = "msg msg-error";
    msgEl.textContent = "Please paste JSON data.";
    return;
  }

  try {
    const data = JSON.parse(input);
    const history = data["word-history"] || data;
    const count = Object.keys(history).length;

    if (count === 0) {
      msgEl.className = "msg msg-error";
      msgEl.textContent = "No word-history found in the data.";
      return;
    }

    chrome.runtime.sendMessage(
      { type: "IMPORT_GOOGLE_DICT_HISTORY", payload: history },
      (response) => {
        if (response?.success) {
          msgEl.className = "msg msg-success";
          msgEl.textContent = `Imported ${response.count} words! Open the web app to see them.`;
          // Update count
          chrome.storage.local.get("word_history", (d) => {
            document.getElementById("word-count").textContent =
              Object.keys(d.word_history || {}).length;
          });
        }
      }
    );
  } catch (e) {
    msgEl.className = "msg msg-error";
    msgEl.textContent = "Invalid JSON: " + e.message;
  }
});
