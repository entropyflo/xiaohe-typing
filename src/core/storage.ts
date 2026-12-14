import { mergeKeyStats } from '@/core/metrics';
import type {
  CustomTextItem,
  PersistedData,
  SessionRecord,
  UserSettings,
} from '@/types';

const STORAGE_KEY = 'xiaohe_typing_data_v1';
const DATA_VERSION = 1;
const MAX_SESSIONS = 200;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'dark',
  inputMode: 'direct',
  hintLevel: 'full',
  errorMode: 'strict',
  includePunctuation: false,
  soundPreset: 'thock',
  soundVolume: 0.6,
  endCondition: { type: 'length', count: 30 },
  showFingerZones: true,
};

export function createEmptyPersistedData(): PersistedData {
  return {
    version: DATA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    sessions: [],
    keyStats: {},
    finalStats: {},
    customTexts: [],
  };
}

export function loadPersistedData(): PersistedData {
  if (typeof window === 'undefined') return createEmptyPersistedData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyPersistedData();
    const parsed = JSON.parse(raw) as Partial<PersistedData>;
    return {
      version: DATA_VERSION,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      keyStats: parsed.keyStats && typeof parsed.keyStats === 'object' ? parsed.keyStats : {},
      finalStats:
        parsed.finalStats && typeof parsed.finalStats === 'object'
          ? parsed.finalStats
          : {},
      customTexts: Array.isArray(parsed.customTexts) ? parsed.customTexts : [],
    };
  } catch {
    return createEmptyPersistedData();
  }
}

export function savePersistedData(data: PersistedData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordSessionToData(
  data: PersistedData,
  session: SessionRecord
): PersistedData {
  const prevBestCpm = data.sessions.reduce((max, s) => Math.max(max, s.cpm), 0);
  const isPB = session.cpm > prevBestCpm && session.charsCompleted >= 10;
  const enriched: SessionRecord = { ...session, isPB };

  const updated: PersistedData = {
    ...data,
    sessions: [enriched, ...data.sessions].slice(0, MAX_SESSIONS),
    keyStats: mergeKeyStats(data.keyStats, session.keyStats),
    finalStats: mergeKeyStats(data.finalStats, session.finalStats),
  };

  savePersistedData(updated);
  return updated;
}

export function addCustomTextToData(
  data: PersistedData,
  item: Omit<CustomTextItem, 'id' | 'createdAt'>
): { data: PersistedData; item: CustomTextItem } {
  const created: CustomTextItem = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: item.title.trim() || '未命名文章',
    content: item.content.trim(),
    createdAt: Date.now(),
  };
  const updated: PersistedData = {
    ...data,
    customTexts: [created, ...data.customTexts],
  };
  savePersistedData(updated);
  return { data: updated, item: created };
}

export function deleteCustomTextFromData(
  data: PersistedData,
  id: string
): PersistedData {
  const updated: PersistedData = {
    ...data,
    customTexts: data.customTexts.filter((c) => c.id !== id),
  };
  savePersistedData(updated);
  return updated;
}

export function exportDataToJson(data: PersistedData): string {
  return JSON.stringify(data, null, 2);
}

export function importDataFromJson(
  jsonText: string
): { ok: true; data: PersistedData } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(jsonText) as Partial<PersistedData>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: '无效的 JSON 格式' };
    }
    const merged: PersistedData = {
      version: DATA_VERSION,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, MAX_SESSIONS) : [],
      keyStats: parsed.keyStats && typeof parsed.keyStats === 'object' ? parsed.keyStats : {},
      finalStats:
        parsed.finalStats && typeof parsed.finalStats === 'object'
          ? parsed.finalStats
          : {},
      customTexts: Array.isArray(parsed.customTexts) ? parsed.customTexts : [],
    };
    savePersistedData(merged);
    return { ok: true, data: merged };
  } catch {
    return { ok: false, error: 'JSON 解析失败，请检查文件内容' };
  }
}
