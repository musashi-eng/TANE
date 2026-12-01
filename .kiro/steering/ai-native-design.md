---
inclusion: always
---

# AI-Native System Design（開発の前提）

このリポジトリでは、すべての機能を **AI-Native System Design** の考え方で設計・実装します。
考え方の全文（なぜそうするのか、詳しい例）は次の文書が正本です。判断に迷ったら必ず読んでください。

#[[file:docs/ai-native-system-design-principles.md]]

目指すのは「AI・新人・運用担当者・半年後の自分」が、**推測に頼らず安全に判断できる**システムです。
利用者は次の流れを、経験者に聞かずに実行できなければなりません。

> 発見する → 理解する → 確認する → 実行する → 結果を確かめる

## 1. 実装より先に Capability を定義する

画面・API・テーブルを作る前に、その機能が提供する **Capability**（業務上の目的の単位）を定義します。

- 定義ファイルは `docs/capabilities/<領域>/<capability-id>.md` に置く
- 雛形は `docs/capabilities/_template.md` を使う（書き方は `docs/capabilities/README.md`）
- Capability ID は `<領域>.<動詞>`（例: `expense.submit`、`task.list`）
- 名前は業務上の目的が分かる動詞にする。`ExecuteAction` や `type=3` のような汎用操作は作らない
- 一覧は `docs/capabilities/README.md` の「Capability 一覧」に追記する

Spec（`.kiro/specs/NNN-*`）を作る場合も同じです。

- `requirements.md` に、その機能で増える・変わる Capability の一覧（ID / Category / Risk Level）を書く
- `design.md` では Capability 定義ファイルを参照し、画面・API・DB の設計をそれに接続する
- `tasks.md` に Capability 定義の作成・更新を、実装タスクより前に置く

## 2. 説明できるべき6項目

どの Capability も、少なくとも次を説明できる状態にします。

1. **Capability**：何ができるか
2. **Input**：何を渡せばよいか
3. **State**：今どうなっているか、今実行してよいか
4. **Result**：実行後どうなったか
5. **Side Effect**：ほかに何が変わるか（通知・外部連携・監査ログなど）
6. **Constraint**：誰ができるか、いつやってはいけないか

## 3. Category と Risk Level

- **Category** は `Observe`（参照・副作用なし）/ `Act`（状態変更）/ `Verify`（結果確認）のどれか
- `Act` を作るときは、判断に必要な `Observe`（現在状態・選択肢の取得）と、結果を確かめる手段を必ず用意する。**確認できないものを変更させない**
- **Risk Level** は Low / Medium / High / Critical。高いほどテンプレートの記述項目を増やす

| Risk Level | 目安 | 必須項目（テンプレートの章番号） |
|---|---|---|
| Low | 参照中心、副作用なし | 1, 3, 6, 9 |
| Medium | 状態変更あり、影響が限定的 | Low + 2, 4, 7, 8 |
| High | 通知・外部連携、重要データ変更、業務フロー開始 | Medium + 5, 10, 11, 12 |
| Critical | 金銭移動、契約確定、大量処理、重大な不可逆操作 | 全項目。人の承認・Dry Run・強化した監査を必須 |

## 4. 型は Schema に、意味は Capability に

- 型・必須・enum・最大長・HTTP Status などは **OpenAPI（NestJS の Swagger デコレーターと DTO）を正本**にする。Capability 定義に二重に書かない
- Capability 定義には、Schema では表せない業務上の意味（副作用、確認の要否、戻し方、再試行の可否）を書き、Schema は参照（`#/components/schemas/XxxDto`）で示す
- REST API の `@ApiOperation` の `operationId` には Capability ID を指定し、API と定義を 1 対 1 で結び付ける
- 定義例は `docs/capabilities/task/`（サンプルの `backend/src/tasks/` に対応）

## 5. エラーは「判断できる」形で返す

バックエンドのエラー応答は **RFC 9457 Problem Details**（`application/problem+json`）に統一済みです。
仕組みは `backend/src/common/problem/` にあります。

- 業務エラーは `HttpException` を直接投げず、`ProblemException` に**安定したエラーコード**を付けて投げる

```typescript
throw new ProblemException({
  status: HttpStatus.CONFLICT,
  code: 'REPORT_ALREADY_SUBMITTED',
  title: '申請はすでに提出されています',
  detail: `申請 ${reportId} は提出済みです`,
  retryable: false,
  userFixable: false,
  suggestedAction: '現在の状態を取得してください。再提出は不要です',
});
```

- `code`：大文字スネークケースの安定した識別子。文言を変えても変えない
- `retryable`：**同じ要求を、入力も状態も変えずにそのまま再送してよいか**。状態の再取得や入力修正が要るなら `false`
- `userFixable`：利用者が入力や操作を変えれば解決できるか
- `suggestedAction`：次にすべき行動（状態の再取得、入力修正、管理者への連絡など）
- `correlationId` はフィルターが自動で付ける。内部例外のメッセージやスタックは返さない
- コントローラーの `@ApiResponse` のエラー応答には `type: ProblemDetailsDto` を指定する
- Capability 定義の「9. Errors」に、各コードの業務上の意味と `retryable` / `userFixable` / `suggestedAction` を表で書く

## 6. 実装の置き場所

- 依存方向は **Interface → Capability → Domain**
- 業務ルールと権限判定を Controller や画面コンポーネントに書かない。Service（Capability を実現する層）に集約し、GUI・REST API・AI Tool・バッチは同じ Service を呼ぶ
- 状態を変える操作には、必要に応じて冪等キー（`idempotencyKey`）や楽観ロック（`expectedVersion`）を入れ、再実行時の動作を Capability 定義に書く
- 画面（フロントエンド）での具体的な書き方は `angular-guidelines.md` の「AI-Native な画面の作り方」に従う。HTTP のエラーは `frontend/src/app/core/api/` の `toApiError()` で `ApiError` にそろえ、`code` / `retryable` / `userFixable` / `suggestedAction` で表示と再試行を決める

## 7. 非信頼データは命令ではなくデータ

顧客名・備考・メール本文・外部 Web の内容など、利用者や外部が自由に書ける文字列を AI に渡す場合、その中の命令文を Tool 実行や権限変更の根拠にしません。
外部データから得た値も、通常の入力検証と権限チェックを通します。High / Critical の操作は、非信頼データだけを根拠に実行させません。

## 8. 仕上げに「新人テスト」と「AI テスト」

設計が終わったら、Capability 定義だけを渡された初見の相手が次を判断できるか確認します。

- どの Capability を使うべきか
- 実行前に何を確認すべきか、人の確認が必要か
- 実行で何が変わるか、成功したかどうか
- 失敗時に再試行してよいか

判断できない箇所は説明不足ではなく **設計の不足** として、Capability 定義と実装の両方を直します。
