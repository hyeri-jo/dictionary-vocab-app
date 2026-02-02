import { useState } from "react";

export default function ImportModal({ onImport, onClose }) {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);

  function handleImport() {
    const res = onImport(text);
    setResult(res);
    if (res.success) {
      setTimeout(onClose, 1500);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-900">Import Dictionary History</h2>
          <p className="mt-1 text-sm text-gray-500">
            Paste the JSON output from Google Dictionary's DevTools console.
          </p>
          <div className="mt-4 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500 mb-2 font-medium">How to get the data:</p>
            <ol className="text-xs text-gray-500 space-y-1 list-decimal list-inside">
              <li>Go to <code className="bg-gray-200 px-1 rounded">chrome://extensions</code></li>
              <li>Find Google Dictionary → click <strong>service worker</strong></li>
              <li>Run in console:</li>
            </ol>
            <pre className="mt-2 p-2 bg-gray-900 text-green-400 rounded text-[11px] overflow-x-auto">
{`chrome.storage.local.get(null, (d) => {
  copy(JSON.stringify(d));
});`}
            </pre>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder='{"word-history": {...}}'
            className="mt-4 w-full h-32 px-3 py-2 text-sm rounded-lg border border-gray-200 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          {result && (
            <p className={`mt-2 text-sm ${result.success ? "text-green-600" : "text-red-500"}`}>
              {result.success ? `Imported ${result.count} words!` : `Error: ${result.error}`}
            </p>
          )}
        </div>
        <div className="flex gap-3 px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!text.trim()}
            className="flex-1 py-2.5 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Import
          </button>
        </div>
      </div>
    </div>
  );
}
