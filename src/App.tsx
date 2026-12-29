import {
  Button,
  Card,
  Container,
  Group,
  List,
  MantineProvider,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { CandidatesCsvCopyButton } from './components/CandidatesCsvCopyButton';
import { HistoryCsvCopyButton } from './components/HistoryCsvCopyButton';
import { ResultCard } from './components/ResultCard';
import {
  addToHistory,
  averageCandidateLength,
  candidatesToText,
  countDuplicateCandidates,
  countInHistory,
  dedupeCandidates,
  filterHistory,
  formatHistoryDateTime,
  maxCandidateLength,
  minCandidateLength,
  mostFrequentInHistory,
  oldestHistoryDate,
  parseCandidates,
  pickRandom,
  pickRandomExcluding,
  shuffleCandidates,
} from './domain/logic';
import { loadCandidates, saveCandidates } from './domain/storage';
import type { HistoryEntry } from './domain/types';

export default function App() {
  const [text, setText] = useState(() => candidatesToText(loadCandidates()));
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyQuery, setHistoryQuery] = useState('');

  const candidates = useMemo(() => parseCandidates(text), [text]);
  const deduped = useMemo(() => dedupeCandidates(candidates), [candidates]);
  const duplicateCount = useMemo(() => countDuplicateCandidates(candidates), [candidates]);
  const hasDuplicates = duplicateCount > 0;
  const maxLength = useMemo(() => maxCandidateLength(candidates), [candidates]);
  const minLength = useMemo(() => minCandidateLength(candidates), [candidates]);
  const averageLength = useMemo(() => averageCandidateLength(candidates), [candidates]);
  const visibleHistory = filterHistory(history, historyQuery);
  const oldestDate = oldestHistoryDate(history);
  const mostFrequent = useMemo(() => mostFrequentInHistory(history), [history]);

  useEffect(() => {
    saveCandidates(candidates);
  }, [candidates]);

  function handlePick() {
    const picked = pickRandom(candidates);
    setResult(picked);
    setHistory((prev) => addToHistory(prev, picked));
  }

  const canPickExcluding = result !== null && candidates.some((candidate) => candidate !== result);

  function handlePickExcluding() {
    if (result === null) return;
    const picked = pickRandomExcluding(candidates, result);
    setResult(picked);
    setHistory((prev) => addToHistory(prev, picked));
  }

  function handleShuffle() {
    setText(candidatesToText(shuffleCandidates(candidates)));
  }

  function handleDedupe() {
    setText(candidatesToText(deduped));
  }

  function handleClearHistory() {
    setHistory([]);
    setHistoryQuery('');
  }

  function handleClear() {
    setText('');
    setResult(null);
    setHistory([]);
    setHistoryQuery('');
  }

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>ランダム選択ツール</Title>
            <Text c="dimmed">
              候補を1行に1つずつ入力して「抽選する」を押すと、ランダムに1つ選びます。候補はブラウザの
              localStorage に保存され、再訪時に復元されます。
            </Text>
          </div>

          <Textarea
            label="候補（1行に1つ）"
            aria-label="候補"
            placeholder={'りんご\nみかん\nばなな'}
            rows={8}
            value={text}
            onChange={(event) => setText(event.currentTarget.value)}
          />
          <Group justify="space-between" align="center">
            <Text c="dimmed" size="sm" aria-label="候補数">
              候補 {candidates.length} 件（重複 {duplicateCount} 件・最長 {maxLength} 文字・最短{' '}
              {minLength} 文字・平均 {averageLength.toFixed(1)} 文字）
            </Text>
            <CandidatesCsvCopyButton candidates={candidates} />
          </Group>

          <Group grow>
            <Button onClick={handlePick} disabled={candidates.length === 0}>
              抽選する
            </Button>
            <Button variant="default" onClick={handleShuffle} disabled={candidates.length < 2}>
              候補をシャッフル
            </Button>
            <Button variant="default" onClick={handleDedupe} disabled={!hasDuplicates}>
              重複を除去
            </Button>
            <Button variant="default" onClick={handleClear} disabled={text === ''}>
              クリア
            </Button>
          </Group>

          <ResultCard
            result={result}
            historyCount={result === null ? 0 : countInHistory(history, result)}
          />

          {result !== null && (
            <Button variant="light" onClick={handlePickExcluding} disabled={!canPickExcluding}>
              当選候補を除いて再抽選
            </Button>
          )}

          {history.length > 0 && (
            <Card withBorder padding="lg" aria-label="抽選履歴">
              <Stack gap="xs">
                <Group justify="space-between" align="center">
                  <Text c="dimmed" size="sm">
                    抽選履歴（新しい順・直近{history.length}件）
                  </Text>
                  <Group gap="xs">
                    <HistoryCsvCopyButton history={history} />
                    <Button
                      variant="light"
                      size="sm"
                      onClick={handleClearHistory}
                      aria-label="抽選履歴をクリア"
                    >
                      履歴をクリア
                    </Button>
                  </Group>
                </Group>
                {mostFrequent !== null && (
                  <Text c="dimmed" size="sm">
                    最頻出候補: {mostFrequent.result}（{mostFrequent.count}回）
                  </Text>
                )}
                <Text c="dimmed" size="sm">
                  最古の抽選日時:{' '}
                  {oldestDate === null ? '記録なし' : formatHistoryDateTime(oldestDate)}
                </Text>
                <TextInput
                  id="history-search"
                  label="履歴を検索"
                  placeholder="結果で絞り込み"
                  value={historyQuery}
                  onChange={(event) => setHistoryQuery(event.currentTarget.value)}
                />
                {visibleHistory.length === 0 ? (
                  <Text c="dimmed" size="sm">
                    検索に一致する履歴はありません
                  </Text>
                ) : (
                  <List type="ordered" size="sm">
                    {visibleHistory.map((entry, index) => (
                      <List.Item key={index}>{entry.result}</List.Item>
                    ))}
                  </List>
                )}
              </Stack>
            </Card>
          )}
        </Stack>
      </Container>
    </MantineProvider>
  );
}
