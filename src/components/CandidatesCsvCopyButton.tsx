import { Button } from '@mantine/core';
import { useState } from 'react';
import { formatCandidatesAsCsv } from '../domain/logic';
import type { Candidate } from '../domain/types';

interface Props {
  candidates: Candidate[];
}

/** 候補一覧（入力順）をCSV形式でコピーするボタン。候補0件では無効化する。 */
export function CandidatesCsvCopyButton({ candidates }: Props) {
  // コピー結果の表示は、その候補一覧をコピーしたときだけ出す（候補が変わると自動的に戻る）
  const [copyState, setCopyState] = useState<{ candidatesKey: string; ok: boolean } | null>(null);
  const candidatesKey = JSON.stringify(candidates);
  const copied = copyState && copyState.candidatesKey === candidatesKey ? copyState.ok : null;

  const handleCopy = async () => {
    try {
      // 非セキュアなコンテキスト等では Clipboard API 自体が無い
      if (!navigator.clipboard) throw new Error('Clipboard API is not supported');
      await navigator.clipboard.writeText(formatCandidatesAsCsv(candidates));
      setCopyState({ candidatesKey, ok: true });
    } catch {
      setCopyState({ candidatesKey, ok: false });
    }
  };

  const ariaLabel =
    copied === null
      ? '候補一覧をCSVコピー'
      : copied
        ? '候補一覧をCSVコピーしました'
        : '候補一覧をCSVコピーできませんでした';

  return (
    <Button
      variant="light"
      size="sm"
      onClick={handleCopy}
      disabled={candidates.length === 0}
      aria-live="polite"
      aria-label={ariaLabel}
    >
      {copied === null
        ? '候補をCSVコピー'
        : copied
          ? '候補CSVをコピーしました'
          : '候補CSVをコピーできませんでした'}
    </Button>
  );
}
