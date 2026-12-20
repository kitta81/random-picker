import { beforeEach, describe, expect, it } from 'vitest';
import { CANDIDATES_KEY, SCHEMA_VERSION, loadCandidates, saveCandidates } from './storage';

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('保存キーは random-picker-candidates', () => {
    expect(CANDIDATES_KEY).toBe('random-picker-candidates');
  });

  it('未保存なら空配列を返す', () => {
    expect(loadCandidates()).toEqual([]);
  });

  it('保存した候補を読み戻せる', () => {
    saveCandidates(['りんご', 'みかん']);
    expect(loadCandidates()).toEqual(['りんご', 'みかん']);
    const raw = localStorage.getItem(CANDIDATES_KEY);
    expect(JSON.parse(raw ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      candidates: ['りんご', 'みかん'],
    });
  });

  it('保存時に候補を正規化する', () => {
    saveCandidates([' A ', '']);
    expect(loadCandidates()).toEqual(['A']);
  });

  it('壊れたJSONは空配列として扱う', () => {
    localStorage.setItem(CANDIDATES_KEY, '{broken');
    expect(loadCandidates()).toEqual([]);
  });

  it('未知のバージョンは空配列として扱う', () => {
    localStorage.setItem(
      CANDIDATES_KEY,
      JSON.stringify({ version: SCHEMA_VERSION + 1, candidates: ['A'] }),
    );
    expect(loadCandidates()).toEqual([]);
  });

  it('候補が配列でない保存データは空配列として扱う', () => {
    localStorage.setItem(
      CANDIDATES_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, candidates: 'A' }),
    );
    expect(loadCandidates()).toEqual([]);
  });
});
