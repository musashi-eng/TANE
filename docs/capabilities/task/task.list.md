# ListTasks（task.list）

> テンプレート付属のサンプルです。実装は `backend/src/tasks/tasks.service.ts` の `list()`。

## 1. Identification

- **Capability ID**：`task.list`
- **Capability Name**：`ListTasks`
- **Summary**：登録されているタスクを一覧で取得する
- **Category**：Observe
- **Action Type**：参照
- **Risk Level**：Low
- **Risk の根拠**：参照のみで副作用がない。外部送信・金銭・個人情報を扱わない

## 3. Input

- **Schema Reference**：入力なし
- **Business Meaning**：—
- **Additional Semantics**：絞り込み・ページングはサンプルのため未対応。件数が増えるプロジェクトでは追加すること

## 6. Result

- **Status**：成功のみ（0 件のときは空配列）
- **Outcome**：その時点のタスクをすべて取得できる
- **Response Schema**：`TaskDto` の配列（`#/components/schemas/TaskDto`）
- **並び順**：作成日時（`createdAt`）の古い順
- **Next Actions**：詳細を見るなら `task.get`、追加するなら `task.create`

## 9. Errors

- **Error Schema Reference**：`#/components/schemas/ProblemDetailsDto`

| code | HTTP | Business Meaning | retryable | userFixable | suggestedAction |
|---|---:|---|---:|---:|---|
| `INTERNAL_ERROR` | 500 | 想定外の障害 | false | false | `correlationId` を添えて管理者へ連絡します |

## 11. Interfaces

- **REST API**：`GET /tasks`（operationId: `task.list`）
