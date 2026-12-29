import { describe, expect, it } from 'vitest';
import {
  addToHistory,
  countInHistory,
  candidatesToText,
  countDuplicateCandidates,
  dedupeCandidates,
  filterHistory,
  formatCandidatesAsCsv,
  formatHistoryAsCsv,
  HISTORY_LIMIT,
  averageCandidateLength,
  maxCandidateLength,
  minCandidateLength,
  mostFrequentInHistory,
  formatHistoryDateTime,
  normalizeCandidates,
  oldestHistoryDate,
  parseCandidates,
  pickRandom,
  pickRandomExcluding,
  shuffleCandidates,
} from './logic';

const entry = (result: string, drawnAt: string | null = null) => ({ result, drawnAt });

describe('parseCandidates', () => {
  it('1行1候補として読み、前後の空白を取り除く', () => {
    expect(parseCandidates('  りんご \nみかん\t\n ばなな')).toEqual(['りんご', 'みかん', 'ばなな']);
  });

  it('空行と空白だけの行は候補に含めない', () => {
    expect(parseCandidates('A\n\n  \nB\n')).toEqual(['A', 'B']);
  });

  it('CRLFとCRの改行でも区切る', () => {
    expect(parseCandidates('A\r\nB\rC')).toEqual(['A', 'B', 'C']);
  });

  it('空テキストは空配列になる', () => {
    expect(parseCandidates('')).toEqual([]);
  });

  it('重複行はそのまま残す', () => {
    expect(parseCandidates('A\nA\nB')).toEqual(['A', 'A', 'B']);
  });
});

describe('candidatesToText', () => {
  it('候補を改行区切りのテキストに戻す', () => {
    expect(candidatesToText(['りんご', 'みかん'])).toBe('りんご\nみかん');
    expect(candidatesToText([])).toBe('');
  });
});

describe('normalizeCandidates', () => {
  it('文字列配列を整えて返す', () => {
    expect(normalizeCandidates([' A ', '', 'B'])).toEqual(['A', 'B']);
  });

  it('文字列でない要素を落とす', () => {
    expect(normalizeCandidates(['A', 1, null, 'B'])).toEqual(['A', 'B']);
  });

  it('配列でない値は空配列になる', () => {
    expect(normalizeCandidates('A')).toEqual([]);
    expect(normalizeCandidates(null)).toEqual([]);
    expect(normalizeCandidates(undefined)).toEqual([]);
  });
});

describe('pickRandom', () => {
  it('候補が空なら null を返す', () => {
    expect(pickRandom([], () => 0)).toBeNull();
  });

  it('乱数に応じて候補を選ぶ', () => {
    const candidates = ['A', 'B', 'C'];
    expect(pickRandom(candidates, () => 0)).toBe('A');
    expect(pickRandom(candidates, () => 0.5)).toBe('B');
    expect(pickRandom(candidates, () => 0.99)).toBe('C');
  });

  it('乱数が範囲外でも候補の範囲内に収める', () => {
    const candidates = ['A', 'B'];
    expect(pickRandom(candidates, () => 1)).toBe('B');
    expect(pickRandom(candidates, () => -0.5)).toBe('A');
  });

  it('候補が1つならそれを返す', () => {
    expect(pickRandom(['A'])).toBe('A');
  });
});

describe('addToHistory', () => {
  it('新しい結果を日時付きで先頭に追加し、元の配列を変更しない', () => {
    const history = [entry('A', '2026-12-28T00:00:00.000Z')];
    expect(addToHistory(history, 'B', '2026-12-28T01:00:00.000Z')).toEqual([
      entry('B', '2026-12-28T01:00:00.000Z'),
      entry('A', '2026-12-28T00:00:00.000Z'),
    ]);
    expect(history).toEqual([entry('A', '2026-12-28T00:00:00.000Z')]);
  });

  it('日時を渡さない場合は現在日時を記録する', () => {
    const next = addToHistory([], 'A');
    expect(next[0]?.result).toBe('A');
    expect(Number.isNaN(Date.parse(next[0]?.drawnAt ?? ''))).toBe(false);
  });

  it('結果が null のときは履歴を変えない', () => {
    const history = [entry('A')];
    expect(addToHistory(history, null)).toBe(history);
  });

  it('直近10件まで保持し、古いものを落とす', () => {
    const history = Array.from({ length: HISTORY_LIMIT }, (_, i) => entry(`候補${i}`));
    const next = addToHistory(history, '最新', null);
    expect(next).toHaveLength(HISTORY_LIMIT);
    expect(next[0]).toEqual(entry('最新'));
    expect(next.map((e) => e.result)).not.toContain(`候補${HISTORY_LIMIT - 1}`);
  });
});

describe('dedupeCandidates', () => {
  it('重複を取り除き、初出の順序を保つ', () => {
    expect(dedupeCandidates(['A', 'B', 'A', 'C', 'B'])).toEqual(['A', 'B', 'C']);
  });

  it('重複がなければそのまま返す', () => {
    expect(dedupeCandidates(['A', 'B'])).toEqual(['A', 'B']);
    expect(dedupeCandidates([])).toEqual([]);
  });

  it('元の配列を変更しない', () => {
    const candidates = ['A', 'A'];
    dedupeCandidates(candidates);
    expect(candidates).toEqual(['A', 'A']);
  });
});

describe('countDuplicateCandidates（候補の重複件数）', () => {
  it('重複除去で減る件数を返す', () => {
    expect(countDuplicateCandidates(['A', 'A', 'B'])).toBe(1);
    expect(countDuplicateCandidates(['A', 'A', 'A'])).toBe(2);
    expect(countDuplicateCandidates(['A', 'B', 'A', 'C', 'B'])).toBe(2);
  });

  it('重複がなければ0、候補が空でも0を返す', () => {
    expect(countDuplicateCandidates(['A', 'B'])).toBe(0);
    expect(countDuplicateCandidates([])).toBe(0);
  });
});

describe('pickRandomExcluding', () => {
  it('除外した候補以外から選ぶ', () => {
    expect(pickRandomExcluding(['A', 'B', 'C'], 'A', () => 0)).toBe('B');
    expect(pickRandomExcluding(['A', 'B', 'C'], 'C', () => 0.99)).toBe('B');
  });

  it('同名の重複行も全て除外する', () => {
    expect(pickRandomExcluding(['A', 'A', 'B'], 'A', () => 0)).toBe('B');
  });

  it('除外後に候補が残らなければ null を返す', () => {
    expect(pickRandomExcluding(['A', 'A'], 'A', () => 0)).toBeNull();
    expect(pickRandomExcluding([], 'A', () => 0)).toBeNull();
  });

  it('除外対象が候補にない場合は通常の抽選になる', () => {
    expect(pickRandomExcluding(['A', 'B'], 'Z', () => 0)).toBe('A');
  });
});

describe('shuffleCandidates', () => {
  it('乱数に応じて候補の並びを入れ替え、集合は変えない', () => {
    expect(shuffleCandidates(['A', 'B', 'C'], () => 0)).toEqual(['B', 'C', 'A']);
    expect([...shuffleCandidates(['A', 'B', 'C', 'A'], () => 0.5)].sort()).toEqual([
      'A',
      'A',
      'B',
      'C',
    ]);
  });

  it('元の配列を変更せず、空・1件はそのまま返す', () => {
    const original = ['A', 'B', 'C'];
    shuffleCandidates(original, () => 0);
    expect(original).toEqual(['A', 'B', 'C']);
    expect(shuffleCandidates([], () => 0)).toEqual([]);
    expect(shuffleCandidates(['A'], () => 0)).toEqual(['A']);
  });

  it('乱数が範囲外でも候補の範囲内に収める', () => {
    expect([...shuffleCandidates(['A', 'B', 'C'], () => 1)].sort()).toEqual(['A', 'B', 'C']);
  });
});

describe('formatHistoryAsCsv', () => {
  it('ヘッダー行と履歴全件を新しい順に順位付きでCSVにする', () => {
    expect(formatHistoryAsCsv([entry('B'), entry('A')])).toBe(
      ['順位,結果', '1,B', '2,A'].join('\n'),
    );
  });

  it('カンマ・ダブルクォート・改行を含む値はクォートして二重化する', () => {
    expect(formatHistoryAsCsv([entry('a,b"c\nd')])).toBe('順位,結果\n1,"a,b""c\nd"');
  });

  it('履歴が空ならヘッダーだけを返す', () => {
    expect(formatHistoryAsCsv([])).toBe('順位,結果');
  });
});

describe('countInHistory', () => {
  it('履歴の中で対象と同名の件数を数える', () => {
    expect(countInHistory([entry('A'), entry('B'), entry('A')], 'A')).toBe(2);
    expect(countInHistory([entry('A'), entry('B'), entry('A')], 'B')).toBe(1);
  });

  it('履歴にない対象や空の履歴では0を返す', () => {
    expect(countInHistory([entry('A'), entry('B')], 'Z')).toBe(0);
    expect(countInHistory([], 'A')).toBe(0);
  });
});

describe('formatCandidatesAsCsv', () => {
  it('ヘッダー行と候補全件を入力順に番号付きでCSVにする（重複もそのまま）', () => {
    expect(formatCandidatesAsCsv(['A', 'B', 'A'])).toBe(
      ['番号,候補', '1,A', '2,B', '3,A'].join('\n'),
    );
  });

  it('カンマ・ダブルクォート・改行を含む値はクォートして二重化する', () => {
    expect(formatCandidatesAsCsv(['a,b"c\nd'])).toBe('番号,候補\n1,"a,b""c\nd"');
  });

  it('候補が空ならヘッダーだけを返す', () => {
    expect(formatCandidatesAsCsv([])).toBe('番号,候補');
  });
});

describe('filterHistory（抽選履歴の検索絞り込み）', () => {
  it('部分一致で絞り込み、大文字小文字を区別しない', () => {
    expect(filterHistory([entry('Apple'), entry('banana'), entry('APPLE pie')], 'app')).toEqual([
      entry('Apple'),
      entry('APPLE pie'),
    ]);
  });

  it('空文字・空白のみでは全件を返し、元の配列は変更しない', () => {
    const history = [entry('A'), entry('B')];
    expect(filterHistory(history, '')).toEqual([entry('A'), entry('B')]);
    expect(filterHistory(history, '  ')).toEqual([entry('A'), entry('B')]);
    expect(history).toEqual([entry('A'), entry('B')]);
  });

  it('検索文字列の前後空白は無視し、一致なしでは空配列を返す', () => {
    expect(filterHistory([entry('りんご'), entry('みかん')], ' りん ')).toEqual([entry('りんご')]);
    expect(filterHistory([entry('りんご')], 'ばなな')).toEqual([]);
  });
});

describe('maxCandidateLength（候補の最長文字数）', () => {
  it('最も長い候補の文字数を返す', () => {
    expect(maxCandidateLength(['A', 'りんご', 'みかん'])).toBe(3);
    expect(maxCandidateLength(['abcd', 'ab'])).toBe(4);
  });

  it('候補が空なら0を返す', () => {
    expect(maxCandidateLength([])).toBe(0);
  });

  it('サロゲートペアの文字は1文字として数える', () => {
    expect(maxCandidateLength(['🍎🍊', 'abc'])).toBe(3);
    expect(maxCandidateLength(['🍎🍊🍇'])).toBe(3);
  });
});

describe('minCandidateLength（候補の最短文字数）', () => {
  it('最も短い候補の文字数を返す', () => {
    expect(minCandidateLength(['A', 'りんご', 'みかん'])).toBe(1);
    expect(minCandidateLength(['abcd', 'ab'])).toBe(2);
  });
  it('候補が空なら0を返す', () => {
    expect(minCandidateLength([])).toBe(0);
  });
  it('サロゲートペアの文字は1文字として数える', () => {
    expect(minCandidateLength(['🍎🍊', 'abc'])).toBe(2);
    expect(minCandidateLength(['🍎'])).toBe(1);
  });
});

describe('oldestHistoryDate（抽選履歴の最古日時）', () => {
  it('日時を持つ履歴の中で最も古い日時を返す', () => {
    const history = [
      entry('B', '2026-12-28T02:00:00.000Z'),
      entry('A', '2026-12-28T01:00:00.000Z'),
    ];
    expect(oldestHistoryDate(history)).toBe('2026-12-28T01:00:00.000Z');
  });

  it('日時なしの既存履歴は計算から除外する', () => {
    const history = [entry('B', '2026-12-28T02:00:00.000Z'), entry('A', null)];
    expect(oldestHistoryDate(history)).toBe('2026-12-28T02:00:00.000Z');
  });

  it('全件日時なし・空・不正な日時のみなら null を返す', () => {
    expect(oldestHistoryDate([entry('A'), entry('B')])).toBeNull();
    expect(oldestHistoryDate([])).toBeNull();
    expect(oldestHistoryDate([entry('A', 'not-a-date')])).toBeNull();
  });
});

describe('formatHistoryDateTime', () => {
  it('日時を年月日時分秒で表示する', () => {
    const iso = new Date(2026, 11, 28, 9, 5, 3).toISOString();
    expect(formatHistoryDateTime(iso)).toBe('2026/12/28 09:05:03');
  });
});

describe('averageCandidateLength（候補の平均文字数）', () => {
  it('文字数の平均を小数第1位に四捨五入して返す', () => {
    expect(averageCandidateLength(['A', 'りんご', 'みかん'])).toBe(2.3);
    expect(averageCandidateLength(['abcd', 'ab'])).toBe(3);
    expect(averageCandidateLength(['a', 'bb'])).toBe(1.5);
  });
  it('候補が空なら0を返す', () => {
    expect(averageCandidateLength([])).toBe(0);
  });
  it('サロゲートペアの文字は1文字として数える', () => {
    expect(averageCandidateLength(['🍎🍊', 'abc'])).toBe(2.5);
  });
});

describe('mostFrequentInHistory（抽選履歴の最頻出候補）', () => {
  it('最も多く出た候補と回数を返す', () => {
    const history = [entry('A'), entry('B'), entry('A'), entry('C'), entry('A')];
    expect(mostFrequentInHistory(history)).toEqual({ result: 'A', count: 3 });
  });
  it('同数の場合は履歴の中で最も新しく出た候補を優先する', () => {
    // 履歴は新しい順。BがAより新しいのでBを返す
    const history = [entry('B'), entry('A'), entry('A'), entry('B')];
    expect(mostFrequentInHistory(history)).toEqual({ result: 'B', count: 2 });
  });
  it('履歴が空なら null を返す', () => {
    expect(mostFrequentInHistory([])).toBeNull();
  });
  it('元の配列を変更しない', () => {
    const history = [entry('A'), entry('B')];
    mostFrequentInHistory(history);
    expect(history).toEqual([entry('A'), entry('B')]);
  });
});
