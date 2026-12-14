import { BUILTIN_ARTICLES, DRILL_GROUPS, HIGH_FREQ_WORDS } from '@/data/builtinCorpus';
import { textToTokens } from '@/core/xiaohe';
import type { CustomTextItem, EndCondition, PracticeToken } from '@/types';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Compute target Hanzi count based on endCondition.
 * For timed modes, generate generous buffer so fast typists never run out.
 */
export function getTargetCharCount(endCondition: EndCondition): number {
  if (endCondition.type === 'time') {
    // Even at 180 CPM, 120s is 360 chars -> buffer 420 chars for 120s, 220 for 60s, 130 for 30s
    return Math.max(120, Math.round(endCondition.seconds * 3.5));
  }
  return endCondition.count; // 0 means full article
}

export function buildDrillTokens(
  drillGroupId: string,
  endCondition: EndCondition,
  customFocusKeys?: string[]
): { title: string; tokens: PracticeToken[] } {
  const targetChars = getTargetCharCount(endCondition) || 40;

  // If user manually selected specific keys to drill
  if (customFocusKeys && customFocusKeys.length > 0) {
    const keySet = new Set(customFocusKeys.map((k) => k.toLowerCase()));
    const pool = Array.from(
      new Set([
        ...HIGH_FREQ_WORDS,
        ...DRILL_GROUPS.flatMap((g) => g.words),
      ])
    );

    const matched = pool.filter((word) => {
      const tokens = textToTokens(word);
      return tokens.some(
        (t) => t.xiaohe && (keySet.has(t.xiaohe.key1) || keySet.has(t.xiaohe.key2))
      );
    });

    const source = matched.length > 0 ? matched : HIGH_FREQ_WORDS;
    const text = repeatShuffledWordsToLength(source, targetChars);
    return {
      title: `自定义键位专项 (${customFocusKeys.map((k) => k.toUpperCase()).join(' ')})`,
      tokens: textToTokens(text),
    };
  }

  const group = DRILL_GROUPS.find((g) => g.id === drillGroupId) ?? DRILL_GROUPS[0];
  const text = repeatShuffledWordsToLength(group.words, targetChars);
  return {
    title: group.name,
    tokens: textToTokens(text),
  };
}

export function buildWordsTokens(endCondition: EndCondition): {
  title: string;
  tokens: PracticeToken[];
} {
  const targetChars = getTargetCharCount(endCondition) || 60;
  const text = repeatShuffledWordsToLength(HIGH_FREQ_WORDS, targetChars);
  return {
    title: '高频词组连打',
    tokens: textToTokens(text),
  };
}

export function buildArticleTokens(
  articleId: string,
  endCondition: EndCondition
): { title: string; tokens: PracticeToken[] } {
  const article =
    BUILTIN_ARTICLES.find((a) => a.id === articleId) ?? BUILTIN_ARTICLES[0];
  let tokens = textToTokens(article.content);

  if (endCondition.type === 'time') {
    const needed = getTargetCharCount(endCondition);
    if (tokens.length < needed) {
      // Append other articles seamlessly so timed mode never runs out
      const others = shuffle(BUILTIN_ARTICLES.filter((a) => a.id !== article.id));
      let combined = article.content;
      for (const other of others) {
        combined += other.content;
        if (combined.length >= needed + 30) break;
      }
      tokens = textToTokens(combined);
    }
  } else if (endCondition.count > 0) {
    tokens = sliceByHanziCount(tokens, endCondition.count);
  }

  return {
    title: article.title,
    tokens,
  };
}

export function buildCustomTextTokens(
  item: CustomTextItem,
  endCondition: EndCondition
): { title: string; tokens: PracticeToken[] } {
  let tokens = textToTokens(item.content);
  if (endCondition.type === 'time') {
    const needed = getTargetCharCount(endCondition);
    if (tokens.length > 0 && tokens.length < needed) {
      let combined = item.content;
      while (combined.length < needed + 20) {
        combined += item.content;
      }
      tokens = textToTokens(combined);
    }
  } else if (endCondition.count > 0) {
    tokens = sliceByHanziCount(tokens, endCondition.count);
  }
  return {
    title: item.title || '自定义文本',
    tokens,
  };
}

export function repeatShuffledWordsToLength(words: string[], targetChars: number): string {
  const result: string[] = [];
  let len = 0;
  let safety = 0;
  while (len < targetChars && safety < 40) {
    safety++;
    const batch = shuffle(words);
    for (const w of batch) {
      result.push(w);
      len += w.length;
      if (len >= targetChars) break;
    }
  }
  return result.join('');
}

function sliceByHanziCount(tokens: PracticeToken[], hanziLimit: number): PracticeToken[] {
  const out: PracticeToken[] = [];
  let hanziCount = 0;
  for (const t of tokens) {
    out.push(t);
    if (t.kind === 'hanzi') {
      hanziCount++;
      if (hanziCount >= hanziLimit) break;
    }
  }
  return out;
}
