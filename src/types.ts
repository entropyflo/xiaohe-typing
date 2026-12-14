export type ThemeId = 'dark' | 'paper' | 'light' | 'nord';
export type InputMode = 'direct' | 'ime';
export type HintLevel = 'full' | 'smart' | 'blind';
export type ErrorMode = 'strict' | 'flow';
export type PracticeStage = 'drill' | 'words' | 'articles' | 'weakness' | 'custom';
export type SoundPreset = 'thock' | 'clicky' | 'typewriter' | 'off';

export type EndCondition =
  | { type: 'time'; seconds: 30 | 60 | 120 }
  | { type: 'length'; count: 30 | 60 | 0 };

export type FingerZone =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky';

export interface XiaoheKeyInfo {
  key: string;
  initial?: string; // Special compound initial: zh/ch/sh
  finals: string[];
  finger: FingerZone;
  mnemonic: string;
}

export interface XiaoheBreakdown {
  pinyin: string;
  initial: string;
  final: string;
  key1: string;
  key2: string;
  code: string;
  isZeroInitial: boolean;
}

export interface PracticeToken {
  id: number;
  char: string;
  kind: 'hanzi' | 'punctuation' | 'other';
  xiaohe: XiaoheBreakdown | null;
  mappedPunctuationKey?: string;
}

export interface KeyStatRecord {
  hits: number;
  errors: number;
  avgLatencyMs: number;
}

export interface TimelineBucket {
  second: number;
  cpm: number;
  errors: number;
}

export interface SessionRecord {
  id: string;
  timestamp: number;
  stage: PracticeStage;
  title: string;
  inputMode: InputMode;
  cpm: number;
  kps: number;
  accuracy: number;
  durationSec: number;
  charsCompleted: number;
  totalKeystrokes: number;
  errorCount: number;
  timeline: TimelineBucket[];
  keyStats: Record<string, KeyStatRecord>;
  finalStats: Record<string, KeyStatRecord>;
  isPB?: boolean;
}

export interface CustomTextItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
}

export interface UserSettings {
  theme: ThemeId;
  inputMode: InputMode;
  hintLevel: HintLevel;
  errorMode: ErrorMode;
  includePunctuation: boolean;
  soundPreset: SoundPreset;
  soundVolume: number;
  endCondition: EndCondition;
  showFingerZones: boolean;
}

export interface PersistedData {
  version: number;
  settings: UserSettings;
  sessions: SessionRecord[];
  keyStats: Record<string, KeyStatRecord>;
  finalStats: Record<string, KeyStatRecord>;
  customTexts: CustomTextItem[];
}
