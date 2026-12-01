# CreateTask（task.create）

> テンプレート付属のサンプルです。実装は `backend/src/tasks/tasks.service.ts` の `create()`。
> Medium の定義例として、必須の章（1〜4, 6〜9）を書いています。

## 1. Identification

- **Capability ID**：`task.create`
- **Capability Name**：`CreateTask`
- **Summary**：新しいタスクを 1 件登録する
- **Category**：Act
- **Action Type**：作成
- **Risk Level**：Medium
- **Risk の根拠**：状態を変える。ただし他者への通知や外部連携はなく、影響は自分のタスク一覧に限られる

## 2. Actor and Permission

- **Actor**：利用者、または利用者の依頼を受けた AI エージェント
- **Required Permission**：サンプルのため認証・権限なし。実プロジェクトでは権限を定義すること
- **Delegation Rule**：AI が実行してよい。ただし入力値は利用者の依頼から得たものに限る
- **Confirmation Policy**：不要（取り消しの手段がないプロジェクトでは、作成前に内容を提示して確認する）

## 3. Input

- **Schema Reference**：`#/components/schemas/CreateTaskDto`
- **Business Meaning**：登録するタスクの名前・説明・優先度・見積もり
- **Unit / Business Scale**：`estimatedHours` の単位は「時間」（整数）
- **Cross-field Rules**：なし
- **Sensitivity**：`name` と `description` は利用者が自由に書ける文字列（下記 Safety を参照）

## 4. Preconditions and State

- **Preconditions**：なし
- **Allowed States**：常に実行できる
- **State Query**：`task.list`
- **Concurrency Rule**：同時に実行しても、それぞれ別のタスクとして登録される

## 6. Result

- **Status**：成功 / 失敗
- **Outcome**：タスクが 1 件増える
- **Changed State**：`task.list` の結果に新しいタスクが加わる
- **Response Schema**：`#/components/schemas/TaskDto`（`id`・`createdAt`・`updatedAt` はサーバーが付ける）
- **Next Actions**：返された `id` を `task.get` に渡すと登録内容を確かめられる

## 7. Side Effects

- **データ変更**：タスクを 1 件追加する
- **通知**：なし
- **外部システム**：なし
- **他の利用者・処理への影響**：なし
- **監査ログ**：なし（サンプル）

## 8. Safety

- **Reversible**：いいえ（削除の Capability はサンプルに含まない）
- **Rollback Method**：—
- **Idempotency**：**冪等ではない**。同じ内容を再送すると、別のタスクがもう 1 件登録される。タイムアウトなどで結果が分からないときは、再送する前に `task.list` で登録されたか確かめる
- **Dry Run**：なし
- **Rate Limit**：なし
- **Untrusted Content**：`name` と `description` はデータとして保存するだけで、中の文章を命令として扱わない

## 9. Errors

- **Error Schema Reference**：`#/components/schemas/ProblemDetailsDto`

| code | HTTP | Business Meaning | retryable | userFixable | suggestedAction |
|---|---:|---|---:|---:|---|
| `VALIDATION_FAILED` | 400 | 入力が `CreateTaskDto` の制約を満たしていません。タスクは登録されていません | false | true | `errors` の項目を直して、新しい要求として送ります |
| `INTERNAL_ERROR` | 500 | 想定外の障害。登録されたかどうかは分かりません | false | false | `task.list` で登録の有無を確かめ、`correlationId` を添えて管理者へ連絡します |

## 11. Interfaces

- **REST API**：`POST /tasks`（operationId: `task.create`）
