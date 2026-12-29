import type { Candidate, HistoryEntry } from './types';

/**
 * 入力テキストを候補一覧に変換する。
 * 1行1候補とし、前後の空白を取り除き、空行は候補に含めない。
 * 重複行はそのまま残す（重複分だけ当選確率が上がる）。
 */
export function parseCandidates(text: string): Candidate[] {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** 重複を取り除いた候補一覧を返す。初出の順序を保ち、元の配列は変更しない。 */
export function dedupeCandidates(candidates: Candidate[]): Candidate[] {
  return [...new Set(candidates)];
}

/**
 * 候補の重複件数を返す。候補総数から重複除去後の件数を引いた値で、
 * 「重複を除去」で減る件数と一致する。重複がなければ0。
 */
export function countDuplicateCandidates(candidates: Candidate[]): number {
  return candidates.length - dedupeCandidates(candidates).length;
}

/** 候補一覧を入力欄のテキストに戻す（1行1候補）。 */
export function candidatesToText(candidates: Candidate[]): string {
  return candidates.join('\n');
}

/**
 * 保存データ等から来た未知の値を候補一覧に正規化する。
 * 文字列の配列でない場合は空配列、要素は前後空白を除き空文字を落とす。
 */
export function normalizeCandidates(value: unknown): Candidate[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

/**
 * 候補からランダムに1つ選ぶ。候補が空なら null。
 * random はテスト用に差し替え可能で、0以上1未満を返す想定。
 * 範囲外の値が来ても候補の範囲内に収める。
 */
export function pickRandom(
  candidates: Candidate[],
  random: () => number = Math.random,
): Candidate | null {
  if (candidates.length === 0) return null;
  const index = Math.min(
    candidates.length - 1,
    Math.max(0, Math.floor(random() * candidates.length)),
  );
  return candidates[index] ?? null;
}

/**
 * 指定した候補（同名の重複行も含めて全て）を除いてランダムに1つ選ぶ。
 * 除外後に候補が残らなければ null。候補一覧自体は変更しない。
 */
export function pickRandomExcluding(
  candidates: Candidate[],
  excluded: Candidate,
  random: () => number = Math.random,
): Candidate | null {
  return pickRandom(
    candidates.filter((candidate) => candidate !== excluded),
    random,
  );
}

/** 抽選履歴の保持件数（直近この件数まで）。 */
export const HISTORY_LIMIT = 10;

/**
 * 抽選結果を日時付きで履歴の先頭に追加し、直近 HISTORY_LIMIT 件までに切り詰める。
 * drawnAt を省略した場合は現在日時を記録する。null を渡すと日時なしになる。
 * 元の配列は変更しない。履歴は保存しない（画面表示のみ）。
 */
export function addToHistory(
  history: HistoryEntry[],
  result: Candidate | null,
  drawnAt: string | null = new Date().toISOString(),
): HistoryEntry[] {
  if (result === null) return history;
  return [{ result, drawnAt }, ...history].slice(0, HISTORY_LIMIT);
}

/**
 * 履歴の中で最も古い抽選日時（ISO文字列）を返す。
 * 日時なし（null）・不正な日時の既存履歴は計算から除外し、
 * 日時を持つ履歴がなければ null を返す。
 */
export function oldestHistoryDate(history: HistoryEntry[]): string | null {
  let oldest: string | null = null;
  let oldestTime = Number.POSITIVE_INFINITY;
  for (const entry of history) {
    if (entry.drawnAt === null) continue;
    const time = Date.parse(entry.drawnAt);
    if (Number.isNaN(time) || time >= oldestTime) continue;
    oldest = entry.drawnAt;
    oldestTime = time;
  }
  return oldest;
}

/** 抽選日時（ISO文字列）を「YYYY/MM/DD HH:mm:ss」形式で表示する。 */
export function formatHistoryDateTime(iso: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

/**
 * 抽選履歴の中で、対象と同名の結果が何件あるかを数える。
 * 履歴に含まれなければ0を返す。元の配列は変更しない。
 */
export function countInHistory(history: HistoryEntry[], target: Candidate): number {
  return history.filter((entry) => entry.result === target).length;
}

/**
 * 抽選履歴の中で最も多く出た候補とその回数を返す。履歴が空なら null。
 * 同数の場合は、履歴（新しい順）の中で最も新しく出た候補を優先する。
 * 元の配列は変更しない。
 */
export function mostFrequentInHistory(
  history: HistoryEntry[],
): { result: Candidate; count: number } | null {
  if (history.length === 0) return null;
  const counts = new Map<Candidate, number>();
  for (const entry of history) {
    counts.set(entry.result, (counts.get(entry.result) ?? 0) + 1);
  }
  const maxCount = Math.max(...counts.values());
  const newest = history.find((entry) => counts.get(entry.result) === maxCount);
  return newest ? { result: newest.result, count: maxCount } : null;
}

/**
 * 候補の中で最も長いものの文字数を返す。候補が空なら0。
 * 文字数はコードポイント数で数え、絵文字などのサロゲートペアも1文字とする。
 */
export function maxCandidateLength(candidates: Candidate[]): number {
  return candidates.reduce((max, candidate) => Math.max(max, [...candidate].length), 0);
}

/**
 * 候補の中で最も短いものの文字数を返す。候補が空なら0。
 * 文字数はコードポイント数で数え、絵文字などのサロゲートペアも1文字とする。
 */
export function minCandidateLength(candidates: Candidate[]): number {
  if (candidates.length === 0) return 0;
  return candidates.reduce(
    (min, candidate) => Math.min(min, [...candidate].length),
    Number.POSITIVE_INFINITY,
  );
}

/**
 * 候補の文字数の平均を小数第1位に四捨五入して返す。候補が空なら0。
 * 文字数はコードポイント数で数え、絵文字などのサロゲートペアも1文字とする。
 */
export function averageCandidateLength(candidates: Candidate[]): number {
  if (candidates.length === 0) return 0;
  const total = candidates.reduce((sum, candidate) => sum + [...candidate].length, 0);
  return Math.round((total / candidates.length) * 10) / 10;
}

/**
 * 抽選履歴を検索文字列で絞り込む。部分一致で、大文字小文字は区別しない。
 * 空文字（空白のみ含む）では全件を返す。元の配列は変更しない。
 */
export function filterHistory(history: HistoryEntry[], query: string): HistoryEntry[] {
  const normalized = query.trim().toLowerCase();
  if (normalized === '') return [...history];
  return history.filter((entry) => entry.result.toLowerCase().includes(normalized));
}

/**
 * 候補の並び順をランダムに入れ替えた新しい配列を返す（Fisher-Yates）。
 * 重複行も含め候補の集合は変えず、元の配列も変更しない。
 * random はテスト用に差し替え可能で、0以上1未満を返す想定。
 * 範囲外の値が来ても候補の範囲内に収める。
 */
export function shuffleCandidates(
  candidates: Candidate[],
  random: () => number = Math.random,
): Candidate[] {
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.max(0, Math.floor(random() * (i + 1))));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * CSVの1セル分に整形する。カンマ・ダブルクォート・改行を含む値は
 * ダブルクォートで囲み、値中のダブルクォートは二重化する（RFC 4180）。
 */
function escapeCsvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * 抽選履歴（新しい順）をCSV形式のテキストにする。
 * ヘッダーは「順位,結果」で、順位は新しい順に1から振る。
 * 履歴が空ならヘッダーだけを返す。
 */
export function formatHistoryAsCsv(history: HistoryEntry[]): string {
  const rows = history.map((entry, index) => [String(index + 1), entry.result]);
  return [['順位', '結果'], ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * 候補一覧（入力順）をCSV形式のテキストにする。
 * ヘッダーは「番号,候補」で、番号は入力順に1から振る。重複行もそのまま含む。
 * 候補が空ならヘッダーだけを返す。
 */
export function formatCandidatesAsCsv(candidates: Candidate[]): string {
  const rows = candidates.map((entry, index) => [String(index + 1), entry]);
  return [['番号', '候補'], ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
