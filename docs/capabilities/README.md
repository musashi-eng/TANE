# Capability 定義

このディレクトリには、システムが提供する **Capability**（業務上の目的の単位）の定義を置きます。
考え方は [AI-Native System Design Principles](../ai-native-system-design-principles.md) を参照してください。

Capability 定義は、要件定義・基本設計・API 設計・AI Tool 設計・テスト設計の共通の土台です。
画面や API を作る前に、ここで「何ができるか・何を渡すか・今実行してよいか・結果と副作用・できないこと・失敗したときの判断」を決めます。

## 置き方

```
docs/capabilities/
├── README.md            # このファイル（書き方と一覧）
├── _template.md         # 雛形
└── <領域>/
    └── <capability-id>.md
```

- **Capability ID** は `<領域>.<動詞>`（例: `task.create`、`expense.submit`）。ファイル名も同じにする
- **Capability Name** は業務上の目的が分かる PascalCase（例: `CreateTask`、`SubmitExpenseReport`）
- 1 ファイル 1 Capability

## 進め方

1. 利用者が達成したいことを、画面名やテーブル名ではなく業務の動詞で書き出す
2. 各 Capability の **Category** を決める
   - `Observe`：状態や候補を取得する。原則として副作用を持たない
   - `Act`：状態を変更する。副作用・確認・権限を明示する
   - `Verify`：操作結果と変更後の状態を確認する
   - `Act` だけを作らず、判断に必要な `Observe` と結果を確かめる手段を用意する
3. **Risk Level** を決める（下の表）
4. 入力より先に、前提条件（どの状態で実行できるか）と結果（実行後どの状態になるか）を決める
5. 副作用と失敗を洗い出し、エラーコードごとに `retryable` / `userFixable` / `suggestedAction` を決める
6. GUI・REST API・AI Tool・バッチへ割り当てる。入口が違っても業務ルールと権限判定は同じ Service に置く
7. 新人テストと AI テストをする（下記）

## Risk Level と必須項目

番号は `_template.md` の章番号です。

| Risk Level | 目安 | 必須の章 |
|---|---|---|
| **Low** | 参照中心、副作用なし | 1, 3, 6, 9 |
| **Medium** | 状態変更あり、影響が限定的 | Low + 2, 4, 7, 8 |
| **High** | 通知・外部連携、重要データ変更、業務フロー開始 | Medium + 5, 10, 11, 12 |
| **Critical** | 金銭移動、契約確定、大量処理、重大な不可逆操作 | 全章を詳細に。人の承認・Dry Run・強化した監査を必須 |

Low だから考えなくてよい、という意味ではありません。記録とレビューの深さをリスクに合わせるための目安です。

## 型は Schema に、意味は Capability に

- 型・必須・enum・最大長・HTTP Status は OpenAPI（NestJS の DTO と Swagger デコレーター）が正本です。Capability 定義には書かず、`#/components/schemas/XxxDto` のように参照します
- Capability 定義には、Schema では表せないこと（業務上の意味、副作用、確認の要否、戻し方、再試行の可否）を書きます
- 開発環境では、正本の OpenAPI を [http://localhost:3000/api-json](http://localhost:3000/api-json) で確認できます

## エラー

API のエラー応答は RFC 9457 Problem Details に統一しています（`backend/src/common/problem/`）。
共通で使うコードは次の 3 つです。業務固有のコードは各 Capability の「9. Errors」に定義します。

| code | HTTP | 意味 | retryable | userFixable |
|---|---:|---|---:|---:|
| `VALIDATION_FAILED` | 400 | 入力が制約を満たしていない。`errors` に項目ごとの理由が入る | false | true |
| `NOT_FOUND` | 404 | 指定した対象やパスが存在しない | false | true |
| `INTERNAL_ERROR` | 500 | 想定外の障害。`correlationId` を添えて管理者へ連絡する | false | false |

## 新人テストと AI テスト

定義が書けたら、この定義ファイルと OpenAPI だけを渡された初見の相手（今日配属された新人、または AI エージェント）が、次を判断できるか確かめます。

- どの Capability を使うべきか
- 実行前に何を確認すべきか、人の確認が必要か
- 実行で何が変わるか、成功したかどうか
- 失敗したとき再試行してよいか、次に何をすべきか

判断できなかった箇所は、説明不足ではなく設計の不足として見直します。

## Capability 一覧

新しい Capability を定義したら、ここに追記します。

| ID | Name | Category | Risk | 定義 |
|---|---|---|---|---|
| `task.list` | ListTasks | Observe | Low | [task/task.list.md](task/task.list.md) |
| `task.get` | GetTask | Observe | Low | [task/task.get.md](task/task.get.md) |
| `task.create` | CreateTask | Act | Medium | [task/task.create.md](task/task.create.md) |

> `task.*` はテンプレート付属のサンプル（`backend/src/tasks/`）に対応する定義例です。派生プロジェクトでサンプルを削除するときは、定義ファイルとこの行も一緒に削除してください。
