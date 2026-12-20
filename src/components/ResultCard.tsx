import { Card, Stack, Text } from '@mantine/core';

interface ResultCardProps {
  result: string | null;
}

/** 抽選結果の表示。未抽選のときは案内文を出す。 */
export function ResultCard({ result }: ResultCardProps) {
  return (
    <Card withBorder padding="lg" aria-label="抽選結果">
      <Stack gap="xs" align="center">
        <Text c="dimmed" size="sm">
          結果
        </Text>
        {result === null ? (
          <Text c="dimmed">候補を入力して「抽選する」を押してください</Text>
        ) : (
          <Text size="xl" fw={700} aria-live="polite">
            {result}
          </Text>
        )}
      </Stack>
    </Card>
  );
}
