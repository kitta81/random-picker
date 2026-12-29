import { expect, test } from '@playwright/test';

test('タイトルと初期表示が表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'ランダム選択ツール' })).toBeVisible();
  await expect(page.getByLabel('候補数', { exact: true })).toHaveText('候補 0 件（重複 0 件・最長 0 文字・最短 0 文字・平均 0.0 文字）');
  await expect(page.getByRole('button', { name: '抽選する' })).toBeDisabled();
});

test('候補を入力して抽選でき、候補は再読み込みしても残る', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('候補', { exact: true }).fill('りんご\nみかん\nばなな');
  await expect(page.getByLabel('候補数', { exact: true })).toHaveText('候補 3 件（重複 0 件・最長 3 文字・最短 3 文字・平均 3.0 文字）');
  await page.getByRole('button', { name: '抽選する' }).click();
  await expect(page.getByLabel('抽選結果')).toContainText(/りんご|みかん|ばなな/);

  await page.reload();
  await expect(page.getByLabel('候補', { exact: true })).toHaveValue('りんご\nみかん\nばなな');
});

test('クリアで候補が空になる', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('候補', { exact: true }).fill('A\nB');
  await page.getByRole('button', { name: 'クリア' }).click();
  await expect(page.getByLabel('候補', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('候補数', { exact: true })).toHaveText('候補 0 件（重複 0 件・最長 0 文字・最短 0 文字・平均 0.0 文字）');
});
