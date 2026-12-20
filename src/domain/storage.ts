import { normalizeCandidates } from './logic';
import type { Candidate } from './types';

/**
 * 候補一覧を localStorage に保存する（spec.md「保存仕様」参照）。
 * 抽選結果は保存しない。
 */
export const CANDIDATES_KEY = 'random-picker-candidates';
export const SCHEMA_VERSION = 1;

interface StoredCandidates {
  version: number;
  candidates: Candidate[];
}

export function loadCandidates(): Candidate[] {
  try {
    const raw = localStorage.getItem(CANDIDATES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<StoredCandidates>;
    if (parsed.version !== SCHEMA_VERSION) return [];
    return normalizeCandidates(parsed.candidates);
  } catch {
    return [];
  }
}

export function saveCandidates(candidates: Candidate[]): void {
  const stored: StoredCandidates = {
    version: SCHEMA_VERSION,
    candidates: normalizeCandidates(candidates),
  };
  try {
    localStorage.setItem(CANDIDATES_KEY, JSON.stringify(stored));
  } catch {
    // 保存できなくても抽選自体は続けられるので握りつぶす
  }
}
