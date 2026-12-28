/** 抽選の候補1件。候補は入力欄の1行に対応する。 */
export type Candidate = string;

/**
 * 抽選履歴の1件。drawnAt は抽選日時のISO文字列。
 * 日時記録の追加前に作られた既存履歴は日時なし（null）として扱う。
 */
export interface HistoryEntry {
  result: Candidate;
  drawnAt: string | null;
}
