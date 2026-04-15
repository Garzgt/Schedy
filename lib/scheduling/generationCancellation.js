// lib/scheduling/generationCancellation.js
// ============================================================
// IN-MEMORY GENERATION CANCELLATION REGISTRY
// Tracks active generation runs and cancellation requests.
// ============================================================

const REGISTRY_KEY = '__schedyGenerationCancellationRegistry';
const ENTRY_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_ENTRIES = 1000;

function getRegistry() {
  if (!globalThis[REGISTRY_KEY]) {
    globalThis[REGISTRY_KEY] = new Map();
  }

  return globalThis[REGISTRY_KEY];
}

function now() {
  return Date.now();
}

function cleanupRegistry() {
  const registry = getRegistry();
  const cutoff = now() - ENTRY_TTL_MS;

  for (const [runId, entry] of registry.entries()) {
    if ((entry?.updatedAt || 0) < cutoff) {
      registry.delete(runId);
    }
  }

  if (registry.size <= MAX_ENTRIES) return;

  const sorted = [...registry.entries()].sort(
    (left, right) => (left[1]?.updatedAt || 0) - (right[1]?.updatedAt || 0)
  );

  const removeCount = registry.size - MAX_ENTRIES;
  for (let index = 0; index < removeCount; index += 1) {
    const runId = sorted[index]?.[0];
    if (runId) {
      registry.delete(runId);
    }
  }
}

function normalizeRunId(runId) {
  if (typeof runId !== 'string') return '';
  return runId.trim();
}

function getOrCreateEntry(runId) {
  const registry = getRegistry();
  const normalizedRunId = normalizeRunId(runId);
  if (!normalizedRunId) return null;

  const existing = registry.get(normalizedRunId);
  if (existing) return existing;

  const timestamp = now();
  const created = {
    runId: normalizedRunId,
    status: 'pending',
    cancelRequested: false,
    startedAt: null,
    finishedAt: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    metadata: {},
  };

  registry.set(normalizedRunId, created);
  return created;
}

export function registerGenerationRun(runId, metadata = {}) {
  cleanupRegistry();

  const entry = getOrCreateEntry(runId);
  if (!entry) return null;

  const timestamp = now();
  entry.status = entry.cancelRequested ? 'cancel_requested' : 'running';
  entry.startedAt = entry.startedAt || timestamp;
  entry.finishedAt = null;
  entry.updatedAt = timestamp;
  entry.metadata = {
    ...(entry.metadata || {}),
    ...(metadata || {}),
  };

  return { ...entry };
}

export function requestGenerationRunCancel(runId) {
  cleanupRegistry();

  const entry = getOrCreateEntry(runId);
  if (!entry) return null;

  const timestamp = now();
  entry.cancelRequested = true;

  if (!entry.status || ['pending', 'running'].includes(entry.status)) {
    entry.status = 'cancel_requested';
  }

  entry.updatedAt = timestamp;

  return { ...entry };
}

export function isGenerationRunCancelRequested(runId) {
  cleanupRegistry();

  const normalizedRunId = normalizeRunId(runId);
  if (!normalizedRunId) return false;

  const entry = getRegistry().get(normalizedRunId);
  return Boolean(entry?.cancelRequested);
}

export function completeGenerationRun(runId, status = 'completed', metadata = {}) {
  cleanupRegistry();

  const entry = getOrCreateEntry(runId);
  if (!entry) return null;

  const timestamp = now();
  entry.status = status;
  entry.finishedAt = timestamp;
  entry.updatedAt = timestamp;

  if (status === 'cancelled') {
    entry.cancelRequested = true;
  }

  entry.metadata = {
    ...(entry.metadata || {}),
    ...(metadata || {}),
  };

  return { ...entry };
}

export function getGenerationRun(runId) {
  cleanupRegistry();

  const normalizedRunId = normalizeRunId(runId);
  if (!normalizedRunId) return null;

  const entry = getRegistry().get(normalizedRunId);
  return entry ? { ...entry } : null;
}
