// ─── Command history with up/down navigation, kept across visits like .bash_history ───

const MAX_HISTORY = 100;
const STORAGE_KEY = 'mubbie-terminal-history';

// localStorage throws in some privacy modes; history then just lasts for the visit
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter((e) => typeof e === 'string').slice(0, MAX_HISTORY) : [];
  } catch {
    return [];
  }
}

function save(entries) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch { /* not persisted */ }
}

// Newest first. One list, since a page can have two terminals
let entries = null;

// before: lines already on the screen when it opens. The up arrow finds them, but they aren't saved
export function createHistory(before = []) {
  entries ??= load();
  let older = entries.length;
  const all = () => entries.toSpliced(Math.max(0, entries.length - older), 0, ...before);
  let index = -1;
  let stash = '';

  return {
    push(cmd) {
      if (entries[0] !== cmd) {
        entries.unshift(cmd);
        if (entries.length > MAX_HISTORY) entries.pop();
        save(entries);
      }
      index = -1;
      stash = '';
    },

    up(currentInput) {
      const lines = all();
      if (index === -1) stash = currentInput;
      if (index < lines.length - 1) {
        index++;
        return lines[index];
      }
      return null;
    },

    down() {
      if (index > 0) {
        index--;
        return all()[index];
      }
      if (index === 0) {
        index = -1;
        return stash;
      }
      return null;
    },

    reset() {
      index = -1;
      stash = '';
    },

    clear() {
      entries.length = 0;
      before = [];
      older = 0;
      save(entries);
      index = -1;
      stash = '';
    },

    // Ctrl+R: newest entry containing query, starting after `from`
    search(query, from = -1) {
      if (!query) return -1;
      const q = query.toLowerCase();
      const lines = all();
      for (let i = from + 1; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(q)) return i;
      }
      return -1;
    },

    get(i) {
      return all()[i];
    },

    getAll() {
      return all();
    },
  };
}
