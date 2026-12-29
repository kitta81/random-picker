# ランダム選択ツール 設計書

この文書は、ランダム選択ツールの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/random-picker/`）から配信される。バックエンドはない
- React + TypeScript + Mantine。独自CSSは持たない
- PWA 対応（vite-plugin-pwa、自動更新）
- バージョン管理と CHANGELOG 生成は release-please（既定の `GITHUB_TOKEN` 方式、PEM・シークレットなし）、デプロイは GitHub Actions から gh-pages ブランチへ自動

## 2. ファイル配置

- `src/main.tsx` / `src/App.tsx`: エントリポイントと画面全体
- `src/domain/types.ts`: 型定義（候補1件の型と、結果＋抽選日時を持つ履歴1件の型 `HistoryEntry`）
- `src/domain/logic.ts`: 純粋関数（候補の解析 `parseCandidates`、重複除去 `dedupeCandidates`（初出順を保つ）、重複件数 `countDuplicateCandidates`（候補総数から重複除去後の件数を引いた値）、正規化 `normalizeCandidates`、抽選 `pickRandom`、当選候補を除く抽選 `pickRandomExcluding`（同名の重複行も全て除き、候補一覧は変えない）、履歴追加 `addToHistory`（結果と抽選日時ISO文字列の `HistoryEntry` を先頭に追加。日時なしの既存履歴は `drawnAt: null`）と保持件数 `HISTORY_LIMIT = 10`、最古日時 `oldestHistoryDate`（日時なし・不正な日時は除外）と日時表示 `formatHistoryDateTime`、履歴内出現回数 `countInHistory`、最頻出候補 `mostFrequentInHistory`（同数は最も新しく出た候補を優先）、候補の最長文字数 `maxCandidateLength`・最短文字数 `minCandidateLength`・平均文字数 `averageCandidateLength`（コードポイント数、平均は小数第1位に四捨五入、候補0件では0）、履歴の検索絞り込み `filterHistory`（部分一致・大文字小文字を区別しない、表示だけに効きCSVコピーとクリアは全件対象。検索欄は候補入力欄とラベルが競合しないよう明示id `history-search` を付ける）、候補のシャッフル `shuffleCandidates`（Fisher-Yates、集合と元の配列は変えない）、履歴のCSV整形 `formatHistoryAsCsv`（ヘッダー「順位,結果」＋新しい順、RFC 4180 形式のエスケープ）、候補一覧のCSV整形 `formatCandidatesAsCsv`（ヘッダー「番号,候補」＋入力順、重複もそのまま））。抽選の乱数は差し替え可能にしてテストする。抽選履歴は `App` の state で新しい順に持ち、保存しない。「履歴をクリア」は履歴 state だけを空にし、候補・結果・保存データには触れない
- `src/domain/storage.ts`: localStorage への候補の保存・読み込み
- `src/components/ResultCard.tsx`: 抽選結果の表示部品。結果があるときは履歴内出現回数（`App` が `countInHistory` で数えて渡す）も表示する。結果があるときは「結果をコピー」ボタンを出し、`navigator.clipboard.writeText` で結果文字列だけをコピーする。コピー済み表示はコピーした結果と現在の結果が一致するときだけ出し、再抽選で結果が変わると自動で戻る。失敗時・クリップボード無効時は例外を握りつぶして表示を変えない
- `src/components/CandidatesCsvCopyButton.tsx`: 候補一覧のCSVコピーボタン。`formatCandidatesAsCsv` で整形したテキストを書き込む。候補0件では無効化し、成否表示はコピーした候補一覧の内容に紐付け、候補が変わると自動で戻る
- `src/components/HistoryCsvCopyButton.tsx`: 抽選履歴のCSVコピーボタン。`formatHistoryAsCsv` で整形したテキストを `navigator.clipboard.writeText` で書き込む。成否表示はコピーした履歴の内容に紐付け、履歴が変わると自動で戻る。Clipboard API が無い環境でも失敗表示にする
- テストは対象モジュールの隣に同居させる

## 3. 保存

- キーは `random-picker-candidates`、形式は `{ version: 1, candidates }`（`SCHEMA_VERSION = 1`）
- 読み込み時は壊れたデータ・未知バージョンを空候補として扱う（spec.md「保存仕様」）
- 保存に失敗しても抽選自体は続けられるよう、例外は握りつぶす

## 4. テンプレートとしての利用

- このリポジトリは todo-app テンプレート由来の系譜（character-counter を土台）で生成したアプリであり、テンプレート自体ではない。新しいアプリは todo-app から生成すること
- テンプレート利用ガイドは [template.md](template.md) を参照

## 5. TypeScript のサイドバイサイド構成

- パッケージ名 `typescript` の実体は互換パッケージ `@typescript/typescript6`（typescript-eslint が使う）、TS 7 本体は `@typescript/native` alias で `tsc` を提供する（dependabot.yml のコメント参照）
