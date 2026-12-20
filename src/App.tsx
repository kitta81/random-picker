import {
  Button,
  Container,
  Group,
  MantineProvider,
  Stack,
  Text,
  Textarea,
  Title,
} from '@mantine/core';
import { useEffect, useMemo, useState } from 'react';
import { ResultCard } from './components/ResultCard';
import { candidatesToText, parseCandidates, pickRandom } from './domain/logic';
import { loadCandidates, saveCandidates } from './domain/storage';

export default function App() {
  const [text, setText] = useState(() => candidatesToText(loadCandidates()));
  const [result, setResult] = useState<string | null>(null);

  const candidates = useMemo(() => parseCandidates(text), [text]);

  useEffect(() => {
    saveCandidates(candidates);
  }, [candidates]);

  function handlePick() {
    setResult(pickRandom(candidates));
  }

  function handleClear() {
    setText('');
    setResult(null);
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
          <Text c="dimmed" size="sm" aria-label="候補数">
            候補 {candidates.length} 件
          </Text>

          <Group grow>
            <Button onClick={handlePick} disabled={candidates.length === 0}>
              抽選する
            </Button>
            <Button variant="default" onClick={handleClear} disabled={text === ''}>
              クリア
            </Button>
          </Group>

          <ResultCard result={result} />
        </Stack>
      </Container>
    </MantineProvider>
  );
}
