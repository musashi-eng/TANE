# Changelog

このファイルには、プロジェクトの重要な変更がすべて記録されます。

フォーマットは[Keep a Changelog](https://keepachangelog.com/ja/1.0.0/)に基づいており、
このプロジェクトは[セマンティックバージョニング](https://semver.org/lang/ja/)に準拠しています。

## [Unreleased]

### 変更
- Angular 20 → 22 へアップグレード（Zoneless + Signals は維持）
- NestJS 11 → 12 へアップグレード
- バックエンドのテスト基盤を Jest から Vitest へ移行（フロントエンドと統一）
- TypeScript: フロント 5.9 / バック 6、@types/node を 24 系へ更新
- GitHub Actions のアクションを Node.js 24 で動く版へ更新（`actions/checkout@v7`、`actions/setup-node@v7`、`aws-actions/configure-aws-credentials@v6`）
- 本番デプロイのリリース作成を、アーカイブ済みの `actions/create-release@v1` から `gh release create` へ置き換え（`set-output` の非推奨警告を解消）

### 修正
- 実行時に使う NestJS パッケージ（`@nestjs/common` など6つ）が `devDependencies` に入っていて、本番イメージで backend が起動しなかったのを `dependencies` へ戻した

### 削除
- ng-zorro-antd を廃止（プロジェクト独自のデザインシステムを利用する方針へ）

### 追加
- AI-Native System Design を開発の前提として導入
  - 考え方の文書 `docs/ai-native-system-design-principles.md`
  - 常時読み込みの steering `.kiro/steering/ai-native-design.md`
  - Capability 定義の雛形・書き方・一覧 `docs/capabilities/`、サンプル Tasks の定義例
- バックエンドのエラー応答を RFC 9457 Problem Details に統一（`backend/src/common/problem/`）
  - `code` / `retryable` / `userFixable` / `suggestedAction` / `correlationId` を返す
  - 入力検証エラーは `VALIDATION_FAILED` と項目ごとの理由 `errors`
  - 相関ID（`X-Correlation-Id`）を全リクエストに付与
- サンプル Tasks に `TasksService` を追加し、業務ルールを Controller から分離
- フロントエンドに Problem Details を扱う土台を追加（`frontend/src/app/core/api/`）
  - `toApiError()`：HTTP のエラーを `ApiError` にそろえる（通信断やプロキシのエラーページも含む）
  - `applyServerFieldErrors()`：`VALIDATION_FAILED` の項目ごとの理由をフォームに反映する
- `angular-guidelines.md` に「AI-Native な画面の作り方」を追加し、HTTP エラー処理の例を `ApiError` を使う形に変更
- 初回リリースに向けた準備

### 変更（AI-Native 導入に伴う）
- サンプル Tasks の `GET /tasks/:id` は、存在しない ID で `TASK_NOT_FOUND`（404）、UUID でない ID で `VALIDATION_FAILED`（400）を返すようにした（従来は常に固定値を返していた）
- サンプル Tasks の各操作に operationId（Capability ID）を付与

## [1.0.0] - 2025-11-21

### 追加
- Angular 20 (Zoneless + Signals) フロントエンド
- NestJS 11 バックエンド
- PostgreSQL 17 データベース
- Docker + Docker Compose 環境
- GitHub Actions CI/CD
- Swagger/OpenAPI ドキュメント
- ヘルスチェックエンドポイント
- 初期化スクリプト (setup.sh)
- デプロイスクリプト (deploy.sh)
- 環境別設定 (開発・テスト・本番)
- イシュー・PRテンプレート
- 日本語ドキュメント

### 技術スタック
- **フロントエンド**: Angular 20, ng-zorro-antd, TypeScript 5.8
- **バックエンド**: NestJS 11, TypeORM, Swagger
- **データベース**: PostgreSQL 17
- **インフラ**: Docker, GitHub Actions, AWS SSM

[Unreleased]: https://github.com/your-username/your-project-name/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/your-username/your-project-name/releases/tag/v1.0.0
