# AI-Native System Design の導入：設計

## 全体像

3 つの層で導入します。

| 層 | 置き場所 | 役割 |
|---|---|---|
| ルール | `.kiro/steering/ai-native-design.md` | AI が常に従う開発の前提。原則文書 `docs/ai-native-system-design-principles.md` を参照する |
| 書く場所 | `docs/capabilities/` | Capability 定義の雛形・進め方・一覧・定義例 |
| 土台のコード | `backend/src/common/problem/` | エラー応答（Problem Details）・相関ID・入力検証 |

既存の `swagger-guidelines.md` のエラー応答の書き方は、`ProblemDetailsDto` とエラーコードを使う形に更新します。古い書き方が残ると AI がそちらに従うためです。

## 正本の分担

- 型・必須・enum・最大長・HTTP Status：OpenAPI（DTO と Swagger デコレーター）
- 業務上の意味・副作用・確認の要否・戻し方・再試行の可否：Capability 定義
- 両者は operationId（＝ Capability ID）と Schema 参照（`#/components/schemas/XxxDto`）で結び付ける

## エラー応答

RFC 9457 の標準メンバーに、判断用の拡張メンバーを加えます。

| メンバー | 種類 | 内容 |
|---|---|---|
| `type` | 標準 | `urn:problem-type:<code を小文字ケバブにしたもの>` |
| `title` / `status` / `detail` / `instance` | 標準 | `instance` はリクエストのパス |
| `code` | 拡張 | 大文字スネークケースの安定したコード。`ProblemException` が形式を検査する |
| `retryable` | 拡張 | 同じ要求をそのまま再送してよいか |
| `userFixable` | 拡張 | 利用者が入力や操作を変えれば解決できるか |
| `suggestedAction` | 拡張 | 次に推奨する行動 |
| `correlationId` | 拡張 | `X-Correlation-Id` と同じ値 |
| `errors` | 拡張 | `VALIDATION_FAILED` のときの項目ごとの理由 |

### 判断

- `type` に外部 URL を使わず URN にした。派生プロジェクトごとにドメインが違い、URL を引ける保証がないため
- `ProblemException` 以外の `HttpException` はステータスごとの既定コードにする。業務上の意味を持つエラーは `ProblemException` で専用コードを付ける
- 5xx の `HttpException` と想定外の例外は `detail` を返さない。内部事情（接続文字列など）の漏えいを防ぐため。ログには相関ID付きでスタックを残す
- 受け取る `X-Correlation-Id` は `[A-Za-z0-9._-]{1,100}` に制限する。ログへの不正な文字列の混入を防ぐため
- 組み込みは `setupProblemDetails(app)` 1 つにまとめ、main.ts とテストの両方から呼ぶ

## フロントエンド

テンプレートの画面はまだ API を呼んでいませんが、派生プロジェクトで AI が最初に API を呼ぶ画面を作るとき、手本になるのは steering です。
そのため、steering と小さな土台を先に用意します。

| 置き場所 | 内容 |
|---|---|
| `.kiro/steering/angular-guidelines.md` | HTTP のエラー処理の例を `ApiError` に変更。「AI-Native な画面の作り方」（業務ルールを画面に書かない、変更前に状態を見せる、High/Critical は確認、エラーの見せ方、二重実行の防止、空状態の説明、非信頼文字列の表示、文言）を追加 |
| `.kiro/steering/angular-gemini-guidelines.md` | API を呼ぶサービスは Capability 1つにつきメソッド1つ、業務ルールを書かない |
| `frontend/src/app/core/api/api-error.ts` | `ProblemDetails` の型と `toApiError()`。Problem Details 以外の応答（通信断、プロキシのエラーページ）も `ApiError` にそろえる |
| `frontend/src/app/core/api/form-errors.ts` | `applyServerFieldErrors()`。`VALIDATION_FAILED` の `errors` をフォームの項目に反映する |

### 判断

- 通信断（status 0）は `retryable: false` にした。要求がサーバーに届いたか分からず、登録・更新を再送すると二重になりうるため
- Problem Details 以外の 502 / 503 / 504 だけを `retryable: true` にした。バックエンドの既定と合わせるため
- `provideHttpClient()` は入れない。テンプレートの画面は API を呼ばないため。steering に「使い始めるときに追加する」と書く
- `ProblemDetails` の型は手で書いた（正本はバックエンドの `ProblemDetailsDto`）。OpenAPI からの型生成は、API を呼ぶ機能が増えてから検討する
