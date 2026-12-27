import { Button, Card, Stack, Text } from '@mantine/core';
import { useState } from 'react';

interface ResultCardProps {
  result: string | null;
  /** 現在の結果が抽選履歴に含まれる件数。未抽選時は表示に使わない。 */
  historyCount: number;
}

/** 抽選結果の表示。未抽選のときは案内文を出す。結果があるときはコピーボタンを出す。 */
export function ResultCard({ result, historyCount }: ResultCardProps) {
  // コピー済み表示は「その結果をコピーしたとき」だけ出す（結果が変わると自動的に戻る）
  const [copiedResult, setCopiedResult] = useState<string | null>(null);
  const copied = result !== null && copiedResult === result;

  const handleCopy = async () => {
    if (result === null) return;
    // 非セキュアなコンテキスト等では navigator.clipboard が無いことがある
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopiedResult(result);
    } catch {
      // コピーできなくても結果は変えない（表示も変えない）
      setCopiedResult(null);
    }
  };

  return (
    <Card withBorder padding="lg" aria-label="抽選結果">
      <Stack gap="xs" align="center">
        <Text c="dimmed" size="sm">
          結果
        </Text>
        {result === null ? (
          <Text c="dimmed">候補を入力して「抽選する」を押してください</Text>
        ) : (
          <>
            <Text size="xl" fw={700} aria-live="polite">
              {result}
            </Text>
            <Text c="dimmed" size="sm" aria-label="履歴内出現回数">
              履歴内出現回数: {historyCount}回
            </Text>
            <Button variant="light" size="sm" onClick={handleCopy}>
              {copied ? 'コピーしました' : '結果をコピー'}
            </Button>
          </>
        )}
      </Stack>
    </Card>
  );
}
