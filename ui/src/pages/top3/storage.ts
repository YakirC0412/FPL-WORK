// Where the page keeps the owner's work. Keys and formats are identical to the previous page
// (see qa/storage-keys.json), so nothing already saved is lost.
import { clone, normalizeState, type Top3State } from "./model";

export const STORE_KEY = "fpl-top3-differentials-working-v1";
export const DRAFTS_KEY = "fpl-top3-differentials-drafts-v1";
const DB_NAME = "fpl-champions-studio-v1";
const DB_STORE = "top3-drafts";

export type Drafts = Record<string, Top3State>;

export function loadWorking(): Top3State {
  try { return normalizeState(JSON.parse(localStorage.getItem(STORE_KEY) ?? "null")); }
  catch { return normalizeState(null); }
}

/** Returns false when the browser refuses (full or blocked storage), so the page can say so. */
export function saveWorking(state: Top3State): boolean {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error("IndexedDB is unavailable")); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DB_STORE)) request.result.createObjectStore(DB_STORE, { keyPath: "gameweek" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readLocalDrafts(): Drafts {
  try {
    const raw = JSON.parse(localStorage.getItem(DRAFTS_KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw ?? {}).map(([gameweek, state]) => [gameweek, normalizeState(state)]));
  } catch { return {}; }
}

/** All saved drafts: the database first, plus any kept in the smaller fallback store. */
export async function readDrafts(): Promise<Drafts> {
  const drafts = readLocalDrafts();
  try {
    const database = await openDatabase();
    const rows = await new Promise<Array<{ gameweek: string; state: unknown }>>((resolve, reject) => {
      const request = database.transaction(DB_STORE, "readonly").objectStore(DB_STORE).getAll();
      request.onsuccess = () => resolve(request.result ?? []);
      request.onerror = () => reject(request.error);
    });
    database.close();
    for (const row of rows) if (row?.state) drafts[String(row.gameweek)] = normalizeState(row.state);
  } catch { /* the fallback copy is all there is */ }
  return drafts;
}

/** Saves one gameweek. Throws when neither store accepts it, so the page never claims a save that did not happen. */
export async function writeDraft(state: Top3State): Promise<void> {
  const snapshot = clone(state);
  const gameweek = String(snapshot.gameweek);
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).put({ gameweek, updatedAt: Date.now(), state: snapshot });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error ?? new Error("Draft save was aborted"));
    }).finally(() => database.close());
  } catch {
    const drafts = readLocalDrafts();
    drafts[gameweek] = snapshot;
    localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts)); // throws if full: the caller reports it
  }
}

export async function removeDraft(gameweek: number | string): Promise<void> {
  const key = String(gameweek);
  const local = readLocalDrafts();
  if (key in local) { delete local[key]; try { localStorage.setItem(DRAFTS_KEY, JSON.stringify(local)); } catch { /* ignore */ } }
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(DB_STORE, "readwrite");
      transaction.objectStore(DB_STORE).delete(key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    }).finally(() => database.close());
  } catch { /* nothing stored there */ }
}
