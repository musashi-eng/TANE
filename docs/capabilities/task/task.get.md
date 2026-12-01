# GetTask（task.get）

> テンプレート付属のサンプルです。実装は `backend/src/tasks/tasks.service.ts` の `get()`。

## 1. Identification

- **Capability ID**：`task.get`
- **Capability Name**：`GetTask`
- **Summary**：ID を指定して 1 件のタスクを取得する
- **Category**：Observe（`task.create` の結果を確かめる Verify としても使う）
- **Action Type**：参照
- **Risk Level**：Low
- **Risk の根拠**：参照のみで副作用がない

## 3. Input

- **Schema Reference**：パスパラメーター `id`（UUID）
- **Business Meaning**：取得したいタスクの ID。`task.list` または `task.create` の結果から得る
- **Additional Semantics**：UUID 形式でない値は、存在確認の前に `VALIDATION_FAILED` で拒否する

## 6. Result

- **Status**：成功 / 失敗
- **Outcome**：指定したタスクの現在の内容を取得できる
- **Response Schema**：`#/components/schemas/TaskDto`
- **Next Actions**：—

## 9. Errors

- **Error Schema Reference**：`#/components/schemas/ProblemDetailsDto`

| code | HTTP | Business Meaning | retryable | userFixable | suggestedAction |
|---|---:|---|---:|---:|---|
| `VALIDATION_FAILED` | 400 | `id` が UUID 形式ではありません | false | true | `errors` を見て ID を直します |
| `TASK_NOT_FOUND` | 404 | その ID のタスクは存在しません | false | true | `task.list` で正しい ID を確認します |
| `INTERNAL_ERROR` | 500 | 想定外の障害 | false | false | `correlationId` を添えて管理者へ連絡します |

## 11. Interfaces

- **REST API**：`GET /tasks/{id}`（operationId: `task.get`）
