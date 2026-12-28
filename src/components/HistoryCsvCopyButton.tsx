import { Button } from '@mantine/core';
import { useState } from 'react';
import { formatHistoryAsCsv } from '../domain/logic';
import type { HistoryEntry } from '../domain/types';

interface Props {
  history: HistoryEntry[];
}

/** 抽選履歴（新しい順）をCSV形式でコピーするボタン。 */
export function HistoryCsvCopyButton({ history }: Props) {
  // コピー結果の表示は、その履歴をコピーしたときだけ出す（履歴が変わると自動的に戻る）
  const [copyState, setCopyState] = useState<{ historyKey: string; ok: boolean } | null>(null);
  const historyKey = JSON.stringify(history);
  const copied = copyState && copyState.historyKey === historyKey ? copyState.ok : null;

  const handleCopy = async () => {
    try {
      // 非セキュアなコンテキスト等では Clipboard API 自体が無い
      if (!navigator.clipboard) throw new Error('Clipboard API is not supported');
      await navigator.clipboard.writeText(formatHistoryAsCsv(history));
      setCopyState({ historyKey, ok: true });
    } catch {
      setCopyState({ historyKey, ok: false });
    }
  };

  const ariaLabel =
    copied === null
      ? '抽選履歴をCSVコピー'
      : copied
        ? '抽選履歴をCSVコピーしました'
        : '抽選履歴をCSVコピーできませんでした';

  return (
    <Button
      variant="light"
      size="sm"
      onClick={handleCopy}
      aria-live="polite"
      aria-label={ariaLabel}
    >
      {copied === null
        ? '履歴をCSVコピー'
        : copied
          ? 'CSVをコピーしました'
          : 'CSVをコピーできませんでした'}
    </Button>
  );
}
