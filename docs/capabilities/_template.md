# <Capability Name>（<capability-id>）

<!--
  Capability 定義の雛形です。コピーして docs/capabilities/<領域>/<capability-id>.md として保存します。
  Risk Level に応じて、必須の章だけ埋めれば構いません（README.md の表を参照）。
  必須でない章は削除せず「該当なし」または「—」と書くと、検討済みであることが伝わります。
  型・必須・enum・最大長などは OpenAPI（DTO）が正本です。ここに二重に書かず、参照だけ示します。
-->

## 1. Identification

- **Capability ID**：`<領域>.<動詞>`
- **Capability Name**：`<PascalCase の業務名>`
- **Summary**：何を達成するか（1文）
- **Category**：Observe / Act / Verify
- **Action Type**：参照 / 作成 / 変更 / 削除 / 承認 / 通知 など
- **Risk Level**：Low / Medium / High / Critical
- **Risk の根拠**：外部送信・金銭/契約・個人情報・他者への影響・不可逆性・大量処理のうち該当するもの

## 2. Actor and Permission

- **Actor**：誰または何が使うか（利用者 / 管理者 / バッチ / AI エージェント）
- **Required Permission**：必要な権限
- **Delegation Rule**：AI や代理人が実行してよい条件
- **Confirmation Policy**：実行前に人の確認が要るか。要るなら何を提示して確認するか

## 3. Input

- **Schema Reference**：`#/components/schemas/<RequestDto>`
- **Business Meaning**：入力全体の業務上の意味
- **Unit / Business Scale**：単位や業務上の尺度（円・税込/税抜、時間、件数など）
- **Cross-field Rules**：項目同士の関係
- **Sensitivity**：個人情報・機微情報を含む項目と扱い（ログに残さない など）
- **Additional Semantics**：Schema で表せない前提

## 4. Preconditions and State

- **Preconditions**：実行前に満たすべき条件
- **Allowed States**：実行できる状態
- **State Query**：状態を確かめるための Capability（例：`<領域>.get`）
- **Concurrency Rule**：同時実行時の扱い（`expectedVersion` による楽観ロック など）

## 5. Processing Rules

- **Business Rules**：
- **Validation Rules**：
- **Processing Outline**：確認 → 検証 → 変更 → 副作用の登録、の流れ
- **Timeout / Long-running Rule**：

## 6. Result

- **Status**：成功 / 失敗 / 保留 / 部分成功
- **Outcome**：業務上何が達成されたか
- **Changed State**：変更後の状態
- **Response Schema**：`#/components/schemas/<ResponseDto>`
- **Warnings**：成功したが注意が必要な事項
- **Next Actions**：次に実行できる・すべき Capability

## 7. Side Effects

- **データ変更**：
- **通知**：
- **外部システム**：
- **他の利用者・処理への影響**：
- **監査ログ**：

## 8. Safety

- **Reversible**：元に戻せるか
- **Rollback Method**：戻す方法（戻す Capability の ID）
- **Idempotency**：同じ要求を再実行したときの動作
- **Dry Run**：実行前確認ができるか
- **Rate Limit**：
- **Untrusted Content**：入力や戻り値に、利用者や外部が自由に書ける文字列を含むか。含む場合、その中の命令文を実行の根拠にしないこと

## 9. Errors

- **Error Schema Reference**：`#/components/schemas/ProblemDetailsDto`

| code | HTTP | Business Meaning | retryable | userFixable | suggestedAction |
|---|---:|---|---:|---:|---|
| `VALIDATION_FAILED` | 400 | 入力が制約を満たしていません | false | true | `errors` の項目を直して新しい要求として送ります |
| `<CODE>` |  |  |  |  |  |

`retryable` は「同じ要求をそのまま再送してよいか」です。状態の再取得や入力修正が要る場合は `false` にし、手順を `suggestedAction` に書きます。

## 10. Observability and Audit

- **記録する主体**：依頼者・実行者（代理実行の場合はその関係）
- **記録する内容**：対象、実行時刻、結果、変更前後の状態、`correlationId`
- **記録しない内容**：機微情報など
- **保管期間**：

## 11. Interfaces

- **GUI**：画面と操作
- **REST API**：`<METHOD> <path>`
- **AI / MCP Tool**：`<snake_case の tool 名>`（公開しない場合はその理由）
- **バッチ / 自動化**：

## 12. Tests

- [ ] 正常系
- [ ] 入力検証
- [ ] 状態遷移（実行できない状態での拒否）
- [ ] 権限
- [ ] 副作用
- [ ] 冪等性・再試行
- [ ] 同時実行
- [ ] 監査ログ
- [ ] 新人テスト・AI テスト（この定義だけで、確認の要否と再試行の可否を判断できるか）
