const HISTORY_KEY = 'devasurendra_costing_history_v1';
const DRAFT_KEY = 'devasurendra_costing_draft_v1';
const BILL_SEQ_KEY = 'devasurendra_bill_seq_v1';
const RESET_FLAG_KEY = 'devasurendra_reset_bill0_v1';

// One-time reset so existing browsers clear old history and start bill numbering at A 0000000
try {
  if (typeof localStorage !== 'undefined' && !localStorage.getItem(RESET_FLAG_KEY)) {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(BILL_SEQ_KEY);
    localStorage.removeItem(DRAFT_KEY);
    localStorage.setItem(RESET_FLAG_KEY, '1');
  }
} catch {
  // Ignore storage errors
}

export function formatBillNumber(seq) {
  const num = Math.max(0, Math.floor(Number(seq) || 0));
  return `A ${String(num).padStart(7, '0')}`;
}

export function parseBillSeq(billNumber) {
  if (!billNumber) return null;
  const m = String(billNumber).trim().match(/^A\s*(\d+)$/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function getNextBillNumber() {
  let storedSeq = 0;
  try {
    const raw = localStorage.getItem(BILL_SEQ_KEY);
    if (raw !== null && raw !== '') {
      const parsed = parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 0) storedSeq = parsed;
    }
  } catch {
    storedSeq = 0;
  }

  const history = loadHistory();
  let maxHistorySeq = -1;
  for (const item of history) {
    const seq = parseBillSeq(item.billNumber);
    if (seq !== null && seq > maxHistorySeq) maxHistorySeq = seq;
  }

  return formatBillNumber(Math.max(storedSeq, maxHistorySeq + 1));
}

export function advanceBillSequence(usedBillNumber) {
  const usedSeq = parseBillSeq(usedBillNumber);
  if (usedSeq === null) return;
  try {
    const raw = localStorage.getItem(BILL_SEQ_KEY);
    const current = raw !== null && raw !== '' ? parseInt(raw, 10) || 0 : 0;
    localStorage.setItem(BILL_SEQ_KEY, String(Math.max(current, usedSeq + 1)));
  } catch {
    // Ignore storage errors
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveToHistory(entry) {
  const history = loadHistory();
  const billNumber = entry.billNumber || getNextBillNumber();
  const record = {
    id: entry.id || `cost_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
    ...entry,
    billNumber,
    state: { ...(entry.state || {}), billNumber },
  };

  const existingIdx = history.findIndex(
    (item) => (entry.id && item.id === entry.id) || (item.billNumber && item.billNumber === billNumber)
  );
  if (existingIdx >= 0) {
    record.id = history[existingIdx].id;
    history[existingIdx] = record;
  } else {
    history.unshift(record);
  }

  const trimmed = history.slice(0, 500);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // If image data exceeds quota, retry without images on older/current entries
    const fallback = trimmed.map((item, i) =>
      i === 0 ? { ...item, state: { ...item.state, imageDataUrl: null } } : item
    );
    localStorage.setItem(HISTORY_KEY, JSON.stringify(fallback));
  }
  advanceBillSequence(billNumber);
  return record;
}

export function deleteFromHistory(id) {
  const history = loadHistory().filter((item) => item.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  return history;
}

export function clearAllHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(BILL_SEQ_KEY);
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function replaceHistory(records) {
  const trimmed = Array.isArray(records) ? records.slice(0, 500) : [];
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    const fallback = trimmed.map((item) => ({
      ...item,
      state: { ...(item.state || {}), imageDataUrl: null },
    }));
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(fallback));
    } catch {
      // Ignore storage errors
    }
  }
  for (const item of trimmed) {
    if (item.billNumber) advanceBillSequence(item.billNumber);
  }
  return trimmed;
}

export function setStoredBillSeq(seq) {
  const n = Math.max(0, Math.floor(Number(seq) || 0));
  try {
    const raw = localStorage.getItem(BILL_SEQ_KEY);
    const current = raw !== null && raw !== '' ? parseInt(raw, 10) || 0 : 0;
    localStorage.setItem(BILL_SEQ_KEY, String(Math.max(current, n)));
  } catch {
    // Ignore storage errors
  }
}

export function saveDraft(mode, state) {
  try {
    const drafts = loadAllDrafts();
    drafts[mode] = state;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
  } catch {
    // Ignore storage quota errors on draft autosave
  }
}

export function loadAllDrafts() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
