import { DEFAULT_SETTINGS } from '../constants';
import { SavedEstimate, ShopSettings } from '../types';

const SETTINGS_KEY = 'devasurendra_jewellery_settings_v1';
const HISTORY_KEY = 'devasurendra_jewellery_history_v1';

export function loadSettings(): ShopSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: ShopSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadHistory(): SavedEstimate[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(estimates: SavedEstimate[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(estimates));
  } catch {
    // Ignore quota errors
  }
}

export function exportBackupJson(settings: ShopSettings, history: SavedEstimate[]): void {
  const payload = {
    app: 'Devasurendra Jewellery Costing',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    history,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jewellery-costing-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
