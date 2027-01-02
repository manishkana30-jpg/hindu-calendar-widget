/**
 * Bounded Map Cache Helpers (LRU Eviction)
 *
 * Guarantees module-level caches never grow unbounded across multi-year queries,
 * 60+ Indian cities, or arbitrary custom GPS coordinates.
 */

export function getBoundedCache<K, V>(cache: Map<K, V>, key: K): V | undefined {
  if (!cache.has(key)) return undefined;
  const val = cache.get(key);
  if (val !== undefined) {
    // Refresh insertion order to keep hot entries resident
    cache.delete(key);
    cache.set(key, val);
  }
  return val;
}

export function setBoundedCache<K, V>(
  cache: Map<K, V>,
  key: K,
  value: V,
  maxEntries: number = 64
): V {
  const limit = Math.max(1, Math.floor(maxEntries));
  if (cache.has(key)) {
    cache.delete(key);
  }
  while (cache.size >= limit) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey === undefined) break;
    cache.delete(oldestKey);
  }
  cache.set(key, value);
  return value;
}
