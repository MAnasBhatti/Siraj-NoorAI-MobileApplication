// ─────────────────────────────────────────────────────────────────────────────
// ayahBookmarks.js — saved ayahs, following the app's existing story-bookmark
// pattern (plain localStorage, see StoryCard.jsx / Bookmarks.jsx which use
// the `bookmarks` key). Ayah bookmarks live under their own key because they
// store objects, not story ids.
//
// Entry shape: { surahNumber, surahName, englishName, ayahNumber, text, savedAt }
// ─────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'ayahBookmarks';
export const AYAH_BOOKMARKS_EVENT = 'ayahBookmarksUpdated';

export function getAyahBookmarks() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveAll(bookmarks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
  window.dispatchEvent(new Event(AYAH_BOOKMARKS_EVENT));
}

export function isAyahBookmarked(surahNumber, ayahNumber) {
  return getAyahBookmarks().some(
    (b) => b.surahNumber === surahNumber && b.ayahNumber === ayahNumber
  );
}

/** Toggle a bookmark. Returns true if the ayah is now bookmarked. */
export function toggleAyahBookmark(entry) {
  const all = getAyahBookmarks();
  const exists = all.some(
    (b) => b.surahNumber === entry.surahNumber && b.ayahNumber === entry.ayahNumber
  );
  if (exists) {
    saveAll(
      all.filter(
        (b) => !(b.surahNumber === entry.surahNumber && b.ayahNumber === entry.ayahNumber)
      )
    );
    return false;
  }
  saveAll([{ ...entry, savedAt: Date.now() }, ...all]);
  return true;
}

export function removeAyahBookmark(surahNumber, ayahNumber) {
  saveAll(
    getAyahBookmarks().filter(
      (b) => !(b.surahNumber === surahNumber && b.ayahNumber === ayahNumber)
    )
  );
}
