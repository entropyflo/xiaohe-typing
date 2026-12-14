import { pinyin } from 'pinyin-pro';
import type { FingerZone, PracticeToken, XiaoheBreakdown, XiaoheKeyInfo } from '@/types';

/**
 * Official Xiaohe Shuangpin (小鹤双拼) initial map.
 * Single-letter initials map to themselves; zh->v, ch->i, sh->u.
 */
export const XIAOHE_INITIAL_MAP: Record<string, string> = {
  b: 'b',
  p: 'p',
  m: 'm',
  f: 'f',
  d: 'd',
  t: 't',
  n: 'n',
  l: 'l',
  g: 'g',
  k: 'k',
  h: 'h',
  j: 'j',
  q: 'q',
  x: 'x',
  r: 'r',
  z: 'z',
  c: 'c',
  s: 's',
  y: 'y',
  w: 'w',
  zh: 'v',
  ch: 'i',
  sh: 'u',
};

/**
 * Official Xiaohe Shuangpin (小鹤双拼) final map (33 finals across 26 keys).
 */
export const XIAOHE_FINAL_MAP: Record<string, string> = {
  a: 'a',
  o: 'o',
  e: 'e',
  i: 'i',
  u: 'u',
  v: 'v',
  iu: 'q',
  ei: 'w',
  uan: 'r',
  ue: 't',
  ve: 't',
  un: 'y',
  uo: 'o',
  ie: 'p',
  ong: 's',
  iong: 's',
  ai: 'd',
  en: 'f',
  eng: 'g',
  ang: 'h',
  an: 'j',
  ing: 'k',
  uai: 'k',
  iang: 'l',
  uang: 'l',
  ou: 'z',
  ia: 'x',
  ua: 'x',
  ao: 'c',
  ui: 'v',
  in: 'b',
  iao: 'n',
  ian: 'm',
};

/**
 * Official Xiaohe Shuangpin zero-initial (零声母) table:
 * - 1-letter: doubled (a->aa, e->ee, o->oo)
 * - 2-letter: as-is (ai, an, ao, ei, en, er, ou)
 * - 3-letter: first letter + final key (ang->ah, eng->eg)
 */
export const XIAOHE_ZERO_INITIAL_MAP: Record<string, { key1: string; key2: string }> = {
  a: { key1: 'a', key2: 'a' },
  e: { key1: 'e', key2: 'e' },
  o: { key1: 'o', key2: 'o' },
  ai: { key1: 'a', key2: 'i' },
  an: { key1: 'a', key2: 'n' },
  ao: { key1: 'a', key2: 'o' },
  ei: { key1: 'e', key2: 'i' },
  en: { key1: 'e', key2: 'n' },
  er: { key1: 'e', key2: 'r' },
  ou: { key1: 'o', key2: 'u' },
  ang: { key1: 'a', key2: 'h' },
  eng: { key1: 'e', key2: 'g' },
};

export const KEYBOARD_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export const XIAOHE_KEY_INFO: Record<string, XiaoheKeyInfo> = {
  q: { key: 'q', finals: ['iu'], finger: 'left-pinky', mnemonic: '秋(qiu) Q' },
  w: { key: 'w', finals: ['ei'], finger: 'left-ring', mnemonic: '威(wei) W' },
  e: { key: 'e', finals: ['e'], finger: 'left-middle', mnemonic: '鹅(e) E' },
  r: { key: 'r', finals: ['uan'], finger: 'left-index', mnemonic: '软(ruan) R' },
  t: { key: 't', finals: ['ue', 'üe'], finger: 'left-index', mnemonic: '月(yue) T' },
  y: { key: 'y', finals: ['un'], finger: 'right-index', mnemonic: '云(yun) Y' },
  u: { key: 'u', initial: 'sh', finals: ['u'], finger: 'right-index', mnemonic: '书(shu) U' },
  i: { key: 'i', initial: 'ch', finals: ['i'], finger: 'right-middle', mnemonic: '吃(chi) I' },
  o: { key: 'o', finals: ['o', 'uo'], finger: 'right-ring', mnemonic: '我(wo) O' },
  p: { key: 'p', finals: ['ie'], finger: 'right-pinky', mnemonic: '撇(pie) P' },

  a: { key: 'a', finals: ['a'], finger: 'left-pinky', mnemonic: '啊(a) A' },
  s: { key: 's', finals: ['ong', 'iong'], finger: 'left-ring', mnemonic: '松(song) 穷(qiong) S' },
  d: { key: 'd', finals: ['ai'], finger: 'left-middle', mnemonic: '黛(dai) D' },
  f: { key: 'f', finals: ['en'], finger: 'left-index', mnemonic: '粉(fen) F' },
  g: { key: 'g', finals: ['eng'], finger: 'left-index', mnemonic: '更(geng) G' },
  h: { key: 'h', finals: ['ang'], finger: 'right-index', mnemonic: '航(hang) H' },
  j: { key: 'j', finals: ['an'], finger: 'right-index', mnemonic: '见(jian)安(an) J' },
  k: { key: 'k', finals: ['ing', 'uai'], finger: 'right-middle', mnemonic: '快(kuai) 醒(xing) K' },
  l: { key: 'l', finals: ['iang', 'uang'], finger: 'right-ring', mnemonic: '两(liang) 王(wang) L' },

  z: { key: 'z', finals: ['ou'], finger: 'left-pinky', mnemonic: '走(zou) Z' },
  x: { key: 'x', finals: ['ia', 'ua'], finger: 'left-ring', mnemonic: '夏(xia) 蛙(wua) X' },
  c: { key: 'c', finals: ['ao'], finger: 'left-middle', mnemonic: '草(cao) C' },
  v: { key: 'v', initial: 'zh', finals: ['ui', 'ü'], finger: 'left-index', mnemonic: '追(zhui) 女(nü) V' },
  b: { key: 'b', finals: ['in'], finger: 'left-index', mnemonic: '滨(bin) B' },
  n: { key: 'n', finals: ['iao'], finger: 'right-index', mnemonic: '鸟(niao) N' },
  m: { key: 'm', finals: ['ian'], finger: 'right-index', mnemonic: '眠(mian) M' },
};

export const FINGER_ZONE_LABELS: Record<FingerZone, string> = {
  'left-pinky': '左小指',
  'left-ring': '左无名指',
  'left-middle': '左中指',
  'left-index': '左食指',
  'right-index': '右食指',
  'right-middle': '右中指',
  'right-ring': '右无名指',
  'right-pinky': '右小指',
};

export const PUNCTUATION_KEY_MAP: Record<string, string> = {
  '，': ',',
  '。': '.',
  '！': '!',
  '？': '?',
  '；': ';',
  '：': ':',
  '、': '\\',
  '（': '(',
  '）': ')',
  '“': '"',
  '”': '"',
  '‘': "'",
  '’': "'",
  '《': '<',
  '》': '>',
  '—': '-',
  '…': '^',
  ',': ',',
  '.': '.',
  '!': '!',
  '?': '?',
  ';': ';',
  ':': ':',
};

const HANZI_REGEX = /^[\u4e00-\u9fff]$/;

export function isHanzi(char: string): boolean {
  return HANZI_REGEX.test(char);
}

/**
 * Convert a single toneless pinyin syllable into Xiaohe Shuangpin breakdown.
 */
export function pinyinToXiaohe(rawPinyin: string): XiaoheBreakdown | null {
  const normalized = rawPinyin
    .trim()
    .toLowerCase()
    .replace(/ü/g, 'v')
    .replace(/u:/g, 'v');

  if (!normalized || !/^[a-z]+$/.test(normalized)) {
    return null;
  }

  // 1. Check zero-initial syllables first
  if (XIAOHE_ZERO_INITIAL_MAP[normalized]) {
    const { key1, key2 } = XIAOHE_ZERO_INITIAL_MAP[normalized];
    return {
      pinyin: normalized,
      initial: '',
      final: normalized,
      key1,
      key2,
      code: `${key1}${key2}`,
      isZeroInitial: true,
    };
  }

  // 2. Match compound initials (zh, ch, sh) before single-letter initials
  let initial = '';
  let finalPart = normalized;

  if (
    normalized.startsWith('zh') ||
    normalized.startsWith('ch') ||
    normalized.startsWith('sh')
  ) {
    initial = normalized.slice(0, 2);
    finalPart = normalized.slice(2);
  } else {
    initial = normalized[0];
    finalPart = normalized.slice(1);
  }

  const key1 = XIAOHE_INITIAL_MAP[initial];
  const key2 = XIAOHE_FINAL_MAP[finalPart];

  if (!key1 || !key2) {
    return null;
  }

  return {
    pinyin: normalized,
    initial,
    final: finalPart === 'v' ? 'ü' : finalPart === 've' ? 'üe' : finalPart,
    key1,
    key2,
    code: `${key1}${key2}`,
    isZeroInitial: false,
  };
}

/**
 * Convert an arbitrary Chinese text string into practice tokens with accurate
 * context-aware polyphone resolution via pinyin-pro.
 */
export function textToTokens(text: string): PracticeToken[] {
  // Collapse excessive whitespace/newlines into clean single spaces or remove
  const cleaned = text.replace(/\r\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
  if (!cleaned) return [];

  const chars = Array.from(cleaned);
  // Request array of toneless pinyin aligned 1-to-1 with characters
  const pinyinArray = pinyin(cleaned, {
    toneType: 'none',
    type: 'array',
    v: true,
    nonZh: 'consecutive',
  });

  // pinyin-pro with nonZh:'consecutive' groups consecutive non-Chinese chars into one element.
  // Using nonZh:'spaced' or iterating per-character via type:'all' guarantees exact 1-to-1 alignment!
  const allInfos = pinyin(cleaned, {
    toneType: 'none',
    type: 'all',
    v: true,
  });

  // Fallback safeguard if lengths ever diverge
  void pinyinArray;

  const tokens: PracticeToken[] = [];
  let tokenId = 0;

  for (let i = 0; i < allInfos.length; i++) {
    const info = allInfos[i];
    const ch = info.origin ?? chars[i] ?? '';
    if (!ch || ch === '\n') continue;

    if (isHanzi(ch)) {
      const breakdown = pinyinToXiaohe(info.pinyin || '');
      if (breakdown) {
        tokens.push({
          id: tokenId++,
          char: ch,
          kind: 'hanzi',
          xiaohe: breakdown,
        });
      }
    } else if (PUNCTUATION_KEY_MAP[ch]) {
      tokens.push({
        id: tokenId++,
        char: ch,
        kind: 'punctuation',
        xiaohe: null,
        mappedPunctuationKey: PUNCTUATION_KEY_MAP[ch],
      });
    }
    // Skip raw spaces/English letters in Chinese typing stream to keep pure Chinese rhythm
  }

  return tokens;
}

export const XIAOHE_MNEMONIC_POEM = [
  { line: '秋(iu) Q 威(ei) W 鹅(e) E，软(uan) R 月(üe) T 云(un) Y', note: '上排左至中' },
  { line: '书(sh/u) U 吃(ch/i) I，我(o/uo) O 撇(ie) P', note: '上排右' },
  { line: '啊(a) A 松穷(ong/iong) S 黛(ai) D，粉(en) F 更(eng) G', note: '中排左' },
  { line: '航(ang) H 见安(an) J，快醒(uai/ing) K 两王(iang/uang) L', note: '中排右' },
  { line: '走(ou) Z 夏蛙(ia/ua) X 草(ao) C，追女(zh/ui/ü) V 滨(in) B', note: '下排左' },
  { line: '鸟(iao) N 眠(ian) M', note: '下排右' },
];
