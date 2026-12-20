const DEFAULT_FAILURE_LIMIT = 5;
const DEFAULT_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const DEFAULT_MAX_ENTRIES = 10_000;
const DEFAULT_CLEANUP_INTERVAL_MS = 60 * 1000;

export function normalizeLoginEmail(email) {
  return String(email).trim().toLowerCase();
}

export function createLoginAttemptStore({
  failureLimit = DEFAULT_FAILURE_LIMIT,
  failureWindowMs = DEFAULT_FAILURE_WINDOW_MS,
  lockoutDurationMs = DEFAULT_LOCKOUT_DURATION_MS,
  maxEntries = DEFAULT_MAX_ENTRIES,
  cleanupIntervalMs = DEFAULT_CLEANUP_INTERVAL_MS,
  now = Date.now,
} = {}) {
  for (const [name, value] of Object.entries({ failureLimit, failureWindowMs, lockoutDurationMs, maxEntries, cleanupIntervalMs })) {
    if (!Number.isInteger(value) || value < 1) throw new TypeError(`${name} must be a positive integer.`);
  }
  if (typeof now !== 'function') throw new TypeError('now must be a function.');

  const entries = new Map();
  let nextCleanupAt = 0;

  function isExpired(entry, timestamp) {
    return entry.expiresAt <= timestamp;
  }

  function cleanup(timestamp) {
    if (timestamp < nextCleanupAt) return;
    for (const [email, entry] of entries) {
      if (isExpired(entry, timestamp)) entries.delete(email);
    }
    nextCleanupAt = timestamp + cleanupIntervalMs;
  }

  function getActiveEntry(email, timestamp) {
    cleanup(timestamp);
    const key = normalizeLoginEmail(email);
    const entry = entries.get(key);
    if (!entry) return { key, entry: undefined };
    if (isExpired(entry, timestamp)) {
      entries.delete(key);
      return { key, entry: undefined };
    }

    // Refresh insertion order so the size cap evicts the least recently used key.
    entries.delete(key);
    entries.set(key, entry);
    return { key, entry };
  }

  function ensureCapacity() {
    if (entries.size < maxEntries) return;
    const oldestEmail = entries.keys().next().value;
    if (oldestEmail !== undefined) entries.delete(oldestEmail);
  }

  return {
    isBlocked(email) {
      const timestamp = now();
      const { entry } = getActiveEntry(email, timestamp);
      return Boolean(entry?.lockUntil && entry.lockUntil > timestamp);
    },

    recordFailure(email) {
      const timestamp = now();
      const { key, entry } = getActiveEntry(email, timestamp);
      if (entry?.lockUntil && entry.lockUntil > timestamp) return;

      const withinWindow = entry && entry.windowExpiresAt > timestamp;
      const failures = withinWindow ? entry.failures + 1 : 1;
      const windowExpiresAt = withinWindow ? entry.windowExpiresAt : timestamp + failureWindowMs;
      const lockUntil = failures >= failureLimit ? timestamp + lockoutDurationMs : undefined;
      const expiresAt = Math.max(windowExpiresAt, lockUntil ?? 0);

      if (!entry) ensureCapacity();
      entries.delete(key);
      entries.set(key, { failures, windowExpiresAt, lockUntil, expiresAt });
    },

    reset(email) {
      cleanup(now());
      entries.delete(normalizeLoginEmail(email));
    },

    get size() {
      cleanup(now());
      return entries.size;
    },
  };
}
