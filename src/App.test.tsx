import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { CANDIDATES_KEY, SCHEMA_VERSION } from './domain/storage';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    // コピー用テストで差し替えた navigator.clipboard をテスト間で持ち越さない
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
  });

  it('タイトルと初期表示が出る', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'ランダム選択ツール' })).toBeInTheDocument();
    expect(screen.getByLabelText('候補')).toHaveValue('');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 0 件');
    expect(screen.getByRole('button', { name: '抽選する' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'クリア' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '重複を除去' })).toBeDisabled();
    expect(screen.getByText('候補を入力して「抽選する」を押してください')).toBeInTheDocument();
  });

  it('候補を入力すると件数が更新され、抽選で結果が表示される', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'りんご{enter}みかん{enter}ばなな');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 3 件');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('ばなな');
  });

  it('空行は候補に数えない', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}{enter}B');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 2 件');
  });

  it('候補は localStorage に保存され、再表示時に復元される', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await user.type(screen.getByLabelText('候補'), 'りんご{enter}みかん');
    expect(JSON.parse(localStorage.getItem(CANDIDATES_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      candidates: ['りんご', 'みかん'],
    });
    first.unmount();
    render(<App />);
    expect(screen.getByLabelText('候補')).toHaveValue('りんご\nみかん');
  });

  it('抽選するたびに履歴へ新しい順に追加される', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    expect(screen.queryByLabelText('抽選履歴')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByLabelText('抽選履歴')).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('B');
    expect(items[1]).toHaveTextContent('A');
  });

  it('クリアで候補と結果が空になる', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('A');
    await user.click(screen.getByRole('button', { name: 'クリア' }));
    expect(screen.getByLabelText('候補')).toHaveValue('');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 0 件');
    expect(screen.getByText('候補を入力して「抽選する」を押してください')).toBeInTheDocument();
    expect(screen.queryByLabelText('抽選履歴')).not.toBeInTheDocument();
  });
  it('重複を除去すると初出順を保って重複だけが消え、件数と保存が更新される', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B{enter}A{enter}C{enter}B');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 5 件');
    await user.click(screen.getByRole('button', { name: '重複を除去' }));
    expect(screen.getByLabelText('候補')).toHaveValue('A\nB\nC');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 3 件');
    expect(JSON.parse(localStorage.getItem(CANDIDATES_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      candidates: ['A', 'B', 'C'],
    });
    // 重複がなくなったら無効化される
    expect(screen.getByRole('button', { name: '重複を除去' })).toBeDisabled();
  });
  it('当選候補を除いて再抽選すると、別の候補が結果と履歴に入り、候補一覧は変わらない', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}A{enter}B');
    expect(
      screen.queryByRole('button', { name: '当選候補を除いて再抽選' }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('A');
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '当選候補を除いて再抽選' }));
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('B');
    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('B');
    expect(items[1]).toHaveTextContent('A');
    // 候補一覧と保存データは変わらない
    expect(screen.getByLabelText('候補')).toHaveValue('A\nA\nB');
    expect(JSON.parse(localStorage.getItem(CANDIDATES_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      candidates: ['A', 'A', 'B'],
    });
  });

  it('当選候補しかないときは除いて再抽選が無効化される', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}A');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByRole('button', { name: '当選候補を除いて再抽選' })).toBeDisabled();
  });

  it('抽選結果をコピーでき、結果が変わると表示が戻る', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    // 未抽選ではコピーボタンが出ない
    expect(screen.queryByRole('button', { name: '結果をコピー' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    await user.click(screen.getByRole('button', { name: '結果をコピー' }));
    expect(writeText).toHaveBeenCalledWith('A');
    expect(screen.getByRole('button', { name: 'コピーしました' })).toBeInTheDocument();
    // 再抽選で結果が変わると表示が戻る
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('B');
    expect(screen.getByRole('button', { name: '結果をコピー' })).toBeInTheDocument();
  });

  it('コピーに失敗しても結果は変わらず、ボタン表示も変わらない', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    await user.click(screen.getByRole('button', { name: '結果をコピー' }));
    expect(screen.getByRole('button', { name: '結果をコピー' })).toBeInTheDocument();
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('A');
  });

  it('クリップボードが使えない環境でも落ちず、ボタン表示は変わらない', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    await user.click(screen.getByRole('button', { name: '結果をコピー' }));
    expect(screen.getByRole('button', { name: '結果をコピー' })).toBeInTheDocument();
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('A');
  });

  it('履歴をクリアすると履歴だけが消え、候補と結果は残る', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    // 履歴がないときはボタンが出ない
    expect(screen.queryByRole('button', { name: '抽選履歴をクリア' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: '抽選履歴をクリア' }));
    expect(screen.queryByLabelText('抽選履歴')).not.toBeInTheDocument();
    // 候補と結果と保存データは変わらない
    expect(screen.getByLabelText('候補')).toHaveValue('A\nB');
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('B');
    expect(JSON.parse(localStorage.getItem(CANDIDATES_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      candidates: ['A', 'B'],
    });

    // クリア後の抽選で履歴が1件から再開する
    random.mockReturnValue(0);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('A');
  });
  it('候補をシャッフルすると並びが入れ替わり、集合と件数は変わらない', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    const shuffle = screen.getByRole('button', { name: '候補をシャッフル' });
    expect(shuffle).toBeDisabled();
    await user.type(screen.getByLabelText('候補'), 'A');
    expect(shuffle).toBeDisabled();
    await user.type(screen.getByLabelText('候補'), '{enter}B{enter}C');
    expect(shuffle).toBeEnabled();
    await user.click(shuffle);
    expect(screen.getByLabelText('候補')).toHaveValue('B\nC\nA');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 3 件');
    expect(JSON.parse(localStorage.getItem(CANDIDATES_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      candidates: ['B', 'C', 'A'],
    });
  });
  it('抽選履歴をCSVコピーでき、履歴が変わると表示が戻る', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    expect(screen.queryByRole('button', { name: '抽選履歴をCSVコピー' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    const copyButton = screen.getByRole('button', { name: '抽選履歴をCSVコピー' });
    expect(copyButton).toHaveAttribute('aria-live', 'polite');
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith('順位,結果\n1,B\n2,A');
    expect(
      await screen.findByRole('button', { name: '抽選履歴をCSVコピーしました' }),
    ).toBeInTheDocument();
    // 再抽選で履歴が変わると表示が戻る
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByRole('button', { name: '抽選履歴をCSVコピー' })).toBeInTheDocument();
  });

  it('抽選履歴のCSVコピーに失敗したら失敗を表示する', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    await user.click(screen.getByRole('button', { name: '抽選履歴をCSVコピー' }));
    expect(
      await screen.findByRole('button', { name: '抽選履歴をCSVコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('クリップボードが使えない環境ではCSVコピーも失敗を表示する', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    await user.click(screen.getByRole('button', { name: '抽選履歴をCSVコピー' }));
    expect(
      await screen.findByRole('button', { name: '抽選履歴をCSVコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('抽選結果の履歴内出現回数が表示され、再抽選と履歴クリアで更新される', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    // 未抽選では表示しない
    expect(screen.queryByText(/履歴内出現回数:/)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByText('履歴内出現回数: 1回')).toBeInTheDocument();
    // 同じ結果が再び出ると増える
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByText('履歴内出現回数: 2回')).toBeInTheDocument();
    // 別の結果が出ると、その結果の回数になる
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByLabelText('抽選結果')).toHaveTextContent('B');
    expect(screen.getByText('履歴内出現回数: 1回')).toBeInTheDocument();
    // 履歴をクリアすると0回になる
    await user.click(screen.getByRole('button', { name: '抽選履歴をクリア' }));
    expect(screen.getByText('履歴内出現回数: 0回')).toBeInTheDocument();
  });

  it('候補一覧をCSVコピーでき、候補が変わると表示が戻る', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    // 候補0件では無効化
    expect(screen.getByRole('button', { name: '候補一覧をCSVコピー' })).toBeDisabled();
    await user.type(screen.getByLabelText('候補'), 'A{enter}B{enter}A');
    const copyButton = screen.getByRole('button', { name: '候補一覧をCSVコピー' });
    expect(copyButton).toBeEnabled();
    expect(copyButton).toHaveAttribute('aria-live', 'polite');
    await user.click(copyButton);
    expect(writeText).toHaveBeenCalledWith('番号,候補\n1,A\n2,B\n3,A');
    expect(
      await screen.findByRole('button', { name: '候補一覧をCSVコピーしました' }),
    ).toBeInTheDocument();
    // 候補が変わると表示が戻る
    await user.type(screen.getByLabelText('候補'), '{enter}C');
    expect(screen.getByRole('button', { name: '候補一覧をCSVコピー' })).toBeInTheDocument();
  });

  it('候補一覧のCSVコピーに失敗したら失敗を表示する', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '候補一覧をCSVコピー' }));
    expect(
      await screen.findByRole('button', { name: '候補一覧をCSVコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('クリップボードが使えない環境では候補CSVコピーも失敗を表示する', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '候補一覧をCSVコピー' }));
    expect(
      await screen.findByRole('button', { name: '候補一覧をCSVコピーできませんでした' }),
    ).toBeInTheDocument();
  });

  it('抽選履歴を検索文字列で絞り込め、CSVコピーは全件を対象にする', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'Apple{enter}banana');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    await user.type(screen.getByLabelText('履歴を検索'), 'app');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent('Apple');
    // 絞り込み中でもCSVコピーは履歴全件
    await user.click(screen.getByRole('button', { name: '抽選履歴をCSVコピー' }));
    expect(writeText).toHaveBeenCalledWith('順位,結果\n1,banana\n2,Apple');
    await user.clear(screen.getByLabelText('履歴を検索'));
    await user.type(screen.getByLabelText('履歴を検索'), 'zzz');
    expect(screen.getByText('検索に一致する履歴はありません')).toBeInTheDocument();
  });

  it('候補の最長・最短・平均文字数が候補件数の横に表示される', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByLabelText('候補数')).toHaveTextContent(
      '候補 0 件（重複 0 件・最長 0 文字・最短 0 文字・平均 0.0 文字）',
    );
    await user.type(screen.getByLabelText('候補'), 'A{enter}りんご{enter}みかん');
    expect(screen.getByLabelText('候補数')).toHaveTextContent(
      '候補 3 件（重複 0 件・最長 3 文字・最短 1 文字・平均 2.3 文字）',
    );
    await user.type(screen.getByLabelText('候補'), '{enter}ばななな');
    expect(screen.getByLabelText('候補数')).toHaveTextContent(
      '候補 4 件（重複 0 件・最長 4 文字・最短 1 文字・平均 2.8 文字）',
    );
  });

  it('候補の重複件数が候補件数の横に表示され、入力に追従する', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}A{enter}B{enter}A');
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 4 件（重複 2 件・');
    await user.click(screen.getByRole('button', { name: '重複を除去' }));
    expect(screen.getByLabelText('候補数')).toHaveTextContent('候補 2 件（重複 0 件・');
  });

  it('抽選履歴の最頻出候補が表示され、検索絞り込みの影響を受けない', async () => {
    const user = userEvent.setup();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByText('最頻出候補: A（1回）')).toBeInTheDocument();
    random.mockReturnValue(0.99);
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    // AとBが同数1回ずつ。最も新しく出たBを優先する
    expect(screen.getByText('最頻出候補: B（1回）')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(screen.getByText('最頻出候補: B（2回）')).toBeInTheDocument();
    await user.type(screen.getByLabelText('履歴を検索'), 'A');
    expect(screen.getByText('最頻出候補: B（2回）')).toBeInTheDocument();
  });

  it('抽選履歴の最古日時が表示される', async () => {
    const user = userEvent.setup();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    render(<App />);
    await user.type(screen.getByLabelText('候補'), 'A{enter}B');
    await user.click(screen.getByRole('button', { name: '抽選する' }));
    expect(
      screen.getByText(/最古の抽選日時: \d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}/),
    ).toBeInTheDocument();
  });
});
