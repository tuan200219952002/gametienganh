import { CefrLevel, QuestionKind, QuizQuestion, VocabEntry } from './types';
import { FINISHER_WORDS, VOCAB_BANK } from './vocabData';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistractors(
  pool: VocabEntry[],
  target: VocabEntry,
  count: number,
  keyFn: (v: VocabEntry) => string
): VocabEntry[] {
  const targetKey = keyFn(target).toLowerCase();
  const candidates = shuffle(
    pool.filter((v) => v.word !== target.word && keyFn(v).toLowerCase() !== targetKey)
  );
  const picked: VocabEntry[] = [];
  const used = new Set<string>([targetKey]);
  for (const c of candidates) {
    const k = keyFn(c).toLowerCase();
    if (!used.has(k)) {
      used.add(k);
      picked.push(c);
      if (picked.length === count) break;
    }
  }
  return picked;
}

/**
 * Persistent per-CEFR-level non-repeating shuffle-bag deck.
 * Guarantees that every word in a level's pool is drawn once before any word repeats,
 * across consecutive questions, stages, and retries. Also avoids repeating the last
 * several words across bag refill boundaries.
 */
export class QuizDeckManager {
  private bags: Partial<Record<CefrLevel, VocabEntry[]>> = {};
  private recentWords: Partial<Record<CefrLevel, string[]>> = {};
  private seenWordsStorageKey = 'vocab_arena_seen_v2';
  private kindCursor: Partial<Record<CefrLevel, number>> = {};
  private finisherBags: Partial<Record<CefrLevel, { word: string; meaning: string }[]>> = {};

  constructor() {
    this.loadSeenFromStorage();
  }

  private loadSeenFromStorage(): void {
    try {
      const raw = localStorage.getItem(this.seenWordsStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<Record<CefrLevel, string[]>>;
      if (parsed && typeof parsed === 'object') {
        this.recentWords = parsed;
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveSeenToStorage(): void {
    try {
      localStorage.setItem(this.seenWordsStorageKey, JSON.stringify(this.recentWords));
    } catch {
      // ignore storage errors
    }
  }

  private refillBag(level: CefrLevel): VocabEntry[] {
    const pool = VOCAB_BANK[level];
    const recentList = this.recentWords[level] || [];
    const recentSet = new Set(recentList);
    // Prioritize words that haven't been seen recently so they NEVER repeat back-to-back
    const unseen = shuffle(pool.filter((v) => !recentSet.has(v.word)));
    const seen = shuffle(pool.filter((v) => recentSet.has(v.word)));
    const fresh = [...unseen, ...seen];
    this.bags[level] = fresh;
    return fresh;
  }

  public drawEntry(level: CefrLevel): VocabEntry {
    const pool = VOCAB_BANK[level];
    let bag = this.bags[level];
    if (!bag || bag.length === 0) {
      bag = this.refillBag(level);
    }
    const entry = bag.shift()!;
    const recent = this.recentWords[level] || [];
    const maxRecent = Math.max(12, Math.floor(pool.length * 0.7));
    const existingIdx = recent.indexOf(entry.word);
    if (existingIdx !== -1) {
      recent.splice(existingIdx, 1);
    }
    recent.push(entry.word);
    while (recent.length > maxRecent) {
      recent.shift();
    }
    this.recentWords[level] = recent;
    this.saveSeenToStorage();
    return entry;
  }

  public drawQuestion(level: CefrLevel, qNumber: number): QuizQuestion {
    const pool = VOCAB_BANK[level];
    const entry = this.drawEntry(level);
    const cursor = this.kindCursor[level] ?? 0;
    this.kindCursor[level] = cursor + 1;
    return buildQuestionFromEntry(pool, entry, level, qNumber, cursor);
  }

  public drawBatch(level: CefrLevel, count = 20, startIndex = 1): QuizQuestion[] {
    const questions: QuizQuestion[] = [];
    for (let i = 0; i < count; i++) {
      questions.push(this.drawQuestion(level, startIndex + i));
    }
    return questions;
  }

  public drawFinisherWord(level: CefrLevel): { word: string; meaning: string } {
    let bag = this.finisherBags[level];
    if (!bag || bag.length === 0) {
      bag = shuffle(FINISHER_WORDS[level] || FINISHER_WORDS.A1);
      this.finisherBags[level] = bag;
    }
    return bag.shift()!;
  }

  public getRemainingInBag(level: CefrLevel): number {
    return this.bags[level]?.length ?? VOCAB_BANK[level].length;
  }
}

function buildQuestionFromEntry(
  pool: VocabEntry[],
  entry: VocabEntry,
  level: CefrLevel,
  qNumber: number,
  cursor: number
): QuizQuestion {
  const isAdvanced = level === 'B1' || level === 'B2' || level === 'C1';
  const allowedKinds: QuestionKind[] = ['en_vi', 'vi_en', 'ipa_en'];
  if (isAdvanced && entry.blankSentence) {
    allowedKinds.push('fill_blank');
  }
  if (isAdvanced && (entry.synonym || entry.antonym)) {
    allowedKinds.push('syn_ant');
  }

  const kind = allowedKinds[cursor % allowedKinds.length];

  if (kind === 'en_vi') {
    const distractors = pickDistractors(pool, entry, 3, (v) => v.meaning);
    const rawOptions = shuffle([
      { label: entry.meaning, isCorrect: true },
      ...distractors.map((d) => ({ label: d.meaning, isCorrect: false })),
    ]);
    return {
      index: qNumber,
      total: qNumber,
      kind: 'en_vi',
      kindLabel: 'Anh → Việt',
      prompt: entry.word,
      subPrompt: `(${entry.pos}.)`,
      targetWord: entry.word,
      targetIpa: entry.ipa,
      targetMeaning: entry.meaning,
      options: rawOptions,
      correctIndex: rawOptions.findIndex((o) => o.isCorrect),
    };
  }

  if (kind === 'vi_en') {
    const distractors = pickDistractors(pool, entry, 3, (v) => v.word);
    const rawOptions = shuffle([
      { label: entry.word, ipa: entry.ipa, isCorrect: true },
      ...distractors.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false })),
    ]);
    return {
      index: qNumber,
      total: qNumber,
      kind: 'vi_en',
      kindLabel: 'Việt → Anh',
      prompt: entry.meaning,
      subPrompt: `Chọn từ tiếng Anh (${entry.pos}.)`,
      targetWord: entry.word,
      targetIpa: entry.ipa,
      targetMeaning: entry.meaning,
      options: rawOptions,
      correctIndex: rawOptions.findIndex((o) => o.isCorrect),
    };
  }

  if (kind === 'ipa_en') {
    const distractors = pickDistractors(pool, entry, 3, (v) => v.word);
    const rawOptions = shuffle([
      { label: entry.word, ipa: entry.ipa, isCorrect: true },
      ...distractors.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false })),
    ]);
    return {
      index: qNumber,
      total: qNumber,
      kind: 'ipa_en',
      kindLabel: 'Phát âm / IPA → Từ',
      prompt: entry.ipa,
      subPrompt: 'Nghe và chọn từ tiếng Anh đúng',
      targetWord: entry.word,
      targetIpa: entry.ipa,
      targetMeaning: entry.meaning,
      options: rawOptions,
      correctIndex: rawOptions.findIndex((o) => o.isCorrect),
    };
  }

  if (kind === 'fill_blank' && entry.blankSentence) {
    const distractors = pickDistractors(pool, entry, 3, (v) => v.word);
    const rawOptions = shuffle([
      { label: entry.word, ipa: entry.ipa, isCorrect: true },
      ...distractors.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false })),
    ]);
    return {
      index: qNumber,
      total: qNumber,
      kind: 'fill_blank',
      kindLabel: 'Điền từ ngắn',
      prompt: entry.blankSentence,
      subPrompt: `Gợi ý nghĩa: ${entry.meaning}`,
      targetWord: entry.word,
      targetIpa: entry.ipa,
      targetMeaning: entry.meaning,
      options: rawOptions,
      correctIndex: rawOptions.findIndex((o) => o.isCorrect),
    };
  }

  // syn_ant
  const askAntonym = Boolean(entry.antonym && (!entry.synonym || Math.random() < 0.5));
  const relationLabel = askAntonym ? 'Trái nghĩa (Antonym)' : 'Đồng nghĩa (Synonym)';
  const clueWord = askAntonym ? entry.antonym! : entry.synonym!;
  const distractors = pickDistractors(pool, entry, 3, (v) => v.word);
  const rawOptions = shuffle([
    { label: entry.word, ipa: entry.ipa, isCorrect: true },
    ...distractors.map((d) => ({ label: d.word, ipa: d.ipa, isCorrect: false })),
  ]);

  return {
    index: qNumber,
    total: qNumber,
    kind: 'syn_ant',
    kindLabel: askAntonym ? 'Trái nghĩa' : 'Đồng nghĩa',
    prompt: `${relationLabel}: "${clueWord}"`,
    subPrompt: `Chọn từ ${askAntonym ? 'trái nghĩa' : 'đồng nghĩa'} phù hợp`,
    targetWord: entry.word,
    targetIpa: entry.ipa,
    targetMeaning: entry.meaning,
    options: rawOptions,
    correctIndex: rawOptions.findIndex((o) => o.isCorrect),
  };
}
