# AI-Native System Design の導入

## 概要

`docs/ai-native-system-design-principles.md` の考え方を、TANE から作るすべてのプロジェクトの開発の前提にします。
AI エージェント（Kiro）が派生リポジトリで機能を作るとき、何も指示しなくても Capability を先に定義し、判断できるエラー応答を返す実装になるようにします。

## 目的

- 機能の意味・状態・結果・副作用・制約・エラーを、初見の利用者（AI・新人・運用担当者）が推測なしで判断できるようにする
- 型は OpenAPI、業務上の意味は Capability 定義、という正本の分担を決め、二重管理を避ける
- エラー応答を共通の形式にして、`retryable` などの判断材料を必ず返す

## Capability 一覧（このテンプレートが持つもの）

| ID | Category | Risk Level |
|---|---|---|
| `task.list` | Observe | Low |
| `task.get` | Observe | Low |
| `task.create` | Act | Medium |

## 受入基準

### AC1: 開発の前提がAIに常に伝わる

- [x] `.kiro/steering/ai-native-design.md`（`inclusion: always`）が、原則文書を参照し、Capability 先行・Risk Level・正本の分担・エラー応答・置き場所・非信頼データ・新人テスト/AIテストを定める
- [x] Spec を作るときの requirements / design / tasks への組み込み方を定める

### AC2: Capability を書く場所と雛形がある

- [x] `docs/capabilities/_template.md`（12 章）と `docs/capabilities/README.md`（進め方・Risk Level と必須章・共通エラーコード・一覧）
- [x] サンプル Tasks の定義例（Low 2 件、Medium 1 件）が、実装と一致している

### AC3: エラー応答が RFC 9457 Problem Details に統一されている

- [x] すべての例外が `application/problem+json` で返り、`type` / `title` / `status` / `instance` / `code` / `retryable` / `userFixable` / `correlationId` を持つ
- [x] 入力検証エラーは `VALIDATION_FAILED` と項目ごとの理由 `errors` を返す
- [x] 想定外の例外は `INTERNAL_ERROR` にし、内部のメッセージやスタックを返さない
- [x] `X-Correlation-Id` を引き継ぎ（形式が不正なら新しく発行し）、応答ヘッダーと本文に入れる
- [x] `ProblemDetailsDto` が OpenAPI の components/schemas に載る

### AC4: サンプルが原則に沿っている

- [x] 業務ルールが `TasksService` にあり、Controller は呼ぶだけ
- [x] operationId が Capability ID と一致する
- [x] 存在しない ID は `TASK_NOT_FOUND`、UUID でない ID は `VALIDATION_FAILED`

### AC5: 画面を作るときの手本がある

- [x] `angular-guidelines.md` の HTTP エラー処理の例が、メッセージ文字列でなく `ApiError`（`code` / `retryable` / `userFixable` / `suggestedAction` / `correlationId`）を使う
- [x] 画面に業務ルールを書かない、変更前に状態を見せる、High / Critical は確認、エラーの見せ方、二重実行の防止を steering に書く
- [x] `toApiError()` と `applyServerFieldErrors()` がテストで確かめられている
