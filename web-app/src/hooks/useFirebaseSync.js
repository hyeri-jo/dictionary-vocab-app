import { useEffect, useRef, useCallback } from "react";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";

const STORAGE_KEY = "dictionary-vocab-words";
const DELETED_KEY = "dictionary-vocab-deleted";

export function useFirebaseSync(user) {
  const isSyncingFromFirestore = useRef(false);
  const isSyncingToFirestore = useRef(false);
  const unsubRef = useRef(null);

  // Push local words to Firestore
  const pushToFirestore = useCallback(
    async (words) => {
      if (!user || isSyncingFromFirestore.current) return;
      isSyncingToFirestore.current = true;

      try {
        const wordsCol = collection(db, "users", user.uid, "words");
        const batch = writeBatch(db);
        let count = 0;

        for (const word of words) {
          const docRef = doc(wordsCol, encodeId(word.id));
          batch.set(docRef, {
            ...word,
            updatedAt: word.updatedAt || Date.now(),
          });
          count++;
          // Firestore batch limit is 500
          if (count >= 499) break;
        }

        await batch.commit();

        // Handle remaining words if more than 499
        if (words.length > 499) {
          const remaining = words.slice(499);
          const batch2 = writeBatch(db);
          for (const word of remaining) {
            const docRef = doc(wordsCol, encodeId(word.id));
            batch2.set(docRef, {
              ...word,
              updatedAt: word.updatedAt || Date.now(),
            });
          }
          await batch2.commit();
        }
      } catch (err) {
        console.error("Push to Firestore failed:", err);
      } finally {
        isSyncingToFirestore.current = false;
      }
    },
    [user]
  );

  // Push deleted IDs to Firestore
  const pushDeletesToFirestore = useCallback(
    async (deletedIds) => {
      if (!user) return;
      try {
        const wordsCol = collection(db, "users", user.uid, "words");
        const batch = writeBatch(db);
        for (const id of deletedIds) {
          batch.delete(doc(wordsCol, encodeId(id)));
        }
        await batch.commit();
      } catch (err) {
        console.error("Delete sync failed:", err);
      }
    },
    [user]
  );

  // Listen for Firestore changes and merge into localStorage
  useEffect(() => {
    if (!user) {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
      return;
    }

    const wordsCol = collection(db, "users", user.uid, "words");

    unsubRef.current = onSnapshot(wordsCol, (snapshot) => {
      if (isSyncingToFirestore.current) return;
      isSyncingFromFirestore.current = true;

      try {
        const remoteWords = snapshot.docs.map((d) => d.data());
        if (remoteWords.length === 0) {
          isSyncingFromFirestore.current = false;
          return;
        }

        // Load current local data
        let localWords = [];
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) localWords = JSON.parse(stored);
        } catch {
          // ignore
        }

        const deletedIds = new Set();
        try {
          const del = localStorage.getItem(DELETED_KEY);
          if (del) JSON.parse(del).forEach((id) => deletedIds.add(id));
        } catch {
          // ignore
        }

        // Merge: use updatedAt to resolve conflicts
        const localMap = new Map(localWords.map((w) => [w.id, w]));
        let changed = false;

        for (const remote of remoteWords) {
          if (deletedIds.has(remote.id)) continue;

          const local = localMap.get(remote.id);
          if (!local) {
            // New word from another device
            localMap.set(remote.id, remote);
            changed = true;
          } else {
            // Conflict resolution: newer updatedAt wins
            const remoteTime = remote.updatedAt || 0;
            const localTime = local.updatedAt || 0;
            if (remoteTime > localTime) {
              localMap.set(remote.id, { ...remote });
              changed = true;
            }
          }
        }

        if (changed) {
          const merged = Array.from(localMap.values());
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          // Dispatch event so useExtensionSync picks up changes
          window.dispatchEvent(new CustomEvent("vocab-storage-changed"));
        }
      } finally {
        isSyncingFromFirestore.current = false;
      }
    });

    return () => {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
    };
  }, [user]);

  // Listen for local changes (triggered by useExtensionSync) and push to Firestore
  useEffect(() => {
    if (!user) return;

    const handleLocalChange = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const words = JSON.parse(stored);
          pushToFirestore(words);
        }
      } catch {
        // ignore
      }
    };

    const handleLocalDelete = (e) => {
      const deletedIds = e.detail?.deletedIds;
      if (deletedIds?.length > 0) {
        pushDeletesToFirestore(deletedIds);
      }
    };

    window.addEventListener("vocab-local-updated", handleLocalChange);
    window.addEventListener("vocab-local-deleted", handleLocalDelete);

    // Initial push on login
    handleLocalChange();

    return () => {
      window.removeEventListener("vocab-local-updated", handleLocalChange);
      window.removeEventListener("vocab-local-deleted", handleLocalDelete);
    };
  }, [user, pushToFirestore, pushDeletesToFirestore]);
}

// Firestore doc IDs can't contain / so we encode
function encodeId(id) {
  return id.replace(/\//g, "__SLASH__");
}
