const store = new Map();
const MAX_ENTRIES = 200;

export function getCached(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    store.delete(key);
    return null;
  }
  return entry.value;
}

export function setCached(key, value, ttlMs) {
  if (store.size >= MAX_ENTRIES) {
    store.delete(store.keys().next().value); // drop the oldest entry
  }
  store.set(key, { value, expires: Date.now() + ttlMs });
}