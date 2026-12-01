# TANE - Template for Angular NestJS Environment

**TANE**は、Angular 22 + NestJS 12 + PostgreSQLのフルスタックTypeScriptアプリケーションを素早く立ち上げるためのテンプレートリポジトリです。

プロジェクトの「種（たね）」という意味を込めて、新しいプロジェクトの出発点として使用できます。

## 🚀 技術スタック

### フロントエンド
- **Angular 22** - Zoneless + Signals アーキテクチャ
- **デザインシステム** - プロジェクト独自のUIを配置（UIライブラリ非依存）
- **Font Awesome** - アイコン（@fortawesome/angular-fontawesome）
- **TypeScript 5.9** - 型安全な開発
- **RxJS 7** - リアクティブプログラミング
- **Vitest** - テストフレームワーク

### バックエンド
- **NestJS 12** - スケーラブルなNode.jsフレームワーク
- **TypeORM** - TypeScript ORM
- **Swagger/OpenAPI** - API ドキュメント自動生成
- **class-validator** - バリデーション
- **TypeScript 6** - 型安全な開発
- **Vitest** - テストフレームワーク

### データベース
- **PostgreSQL 17** - リレーショナルデータベース
- **日本語ロケール対応** - Asia/Tokyoタイムゾーン

### インフラ
- **Docker + Docker Compose** - コンテナ化
- **GitHub Actions** - CI/CD
- **AWS SSM** - デプロイ自動化

## ✨ 機能

- ✅ Zoneless + Signals による高速なAngular 22
- ✅ NestJS 12 による堅牢なバックエンド
- ✅ Swagger UIによるインタラクティブなAPIドキュメント
- ✅ Docker環境による簡単なセットアップ
- ✅ 環境別設定（開発・テスト・本番）
- ✅ GitHub Actionsによる自動CI/CD
- ✅ ヘルスチェック機能
- ✅ AI-Native System Design を前提にした開発の仕組み（Capability 定義・Problem Details エラー応答）
- ✅ 日本語ドキュメント

## 🧭 開発の前提：AI-Native System Design

このテンプレートから作るシステムは、**AI・新人・運用担当者が推測に頼らず安全に使えること**を前提に設計します。
考え方は [AI-Native System Design Principles](docs/ai-native-system-design-principles.md) にまとめています。

機能を作るときの流れは次のとおりです。

1. 画面や API を作る前に、**Capability**（何ができるか・入力・状態・結果・副作用・制約・エラー）を `docs/capabilities/<領域>/<capability-id>.md` に定義する（雛形と書き方は [docs/capabilities/](docs/capabilities/README.md)）
2. 型・必須・enum などは OpenAPI（DTO と Swagger デコレーター）を正本にし、Capability 定義には業務上の意味を書く
3. 業務ルールは Service に置き、Controller・画面・AI Tool は同じ Service を呼ぶ
4. 業務エラーは `ProblemException` で安定したエラーコードを付けて投げる。API は RFC 9457 Problem Details（`code` / `retryable` / `userFixable` / `suggestedAction` / `correlationId` 付き）で返す
5. 最後に「新人テスト」と「AI テスト」：定義だけで、確認の要否と再試行の可否を判断できるか確かめる

Kiro を使う場合は `.kiro/steering/ai-native-design.md` が常に読み込まれるので、この流れに沿って設計・実装されます。
サンプルの `backend/src/tasks/` と `docs/capabilities/task/` が、実装と定義を対応させた例です。

## 🎯 このテンプレートの使い方

### 1. テンプレートからリポジトリを作成

GitHubで「**Use this template**」ボタンをクリックして、新しいリポジトリを作成します。

### 2. リポジトリをクローン

```bash
git clone https://github.com/your-username/your-project-name.git
cd your-project-name
```

### 3. デザインシステムの認証設定（GitHub Packages）

このテンプレートは UI 部品を `@musashi-eng/design-system`（GitHub Packages 配布）から
取得します。install 前に、フロントエンドに認証設定を置いてください。

```bash
cd frontend
cp .npmrc.example .npmrc                 # 認証設定の雛形をコピー（.npmrc は .gitignore 済み）
export NODE_AUTH_TOKEN=$(gh auth token)  # GitHub トークンを環境変数に（read:packages 権限が必要）
cd ..
```

> **補足**: `gh` CLI を使っていない場合は、`read:packages` 権限を持つ
> Personal Access Token を発行し、`NODE_AUTH_TOKEN` に設定してください。
> 生のトークンを `.npmrc` に直書きしないでください（環境変数参照が既定です）。

### 4. 初期化スクリプトを実行

```bash
./scripts/setup.sh
```

このスクリプトは以下を自動的に実行します：
- プロジェクト名の置換
- 環境変数ファイル（.env）の生成
- JWT_SECRETの自動生成
- Dockerコンテナの起動
- 依存パッケージのインストール
- データベースのマイグレーション
- ヘルスチェック

### 5. 開発を開始！

セットアップが完了したら、以下のURLにアクセスできます：

- **フロントエンド**: http://localhost:4200
- **バックエンド**: http://localhost:3000
- **Swagger UI**: http://localhost:3000/api
- **PostgreSQL**: localhost:5432

## 📦 環境構築（手動）

初期化スクリプトを使わない場合は、以下の手順で環境を構築できます。

### 前提条件

- Docker Desktop
- Node.js 24以上（ローカル開発の場合）
- Git

### セットアップ手順

1. **環境変数ファイルを作成**

```bash
cp .env.example .env
```

2. **Dockerコンテナを起動**

```bash
docker compose up -d
```

3. **依存パッケージをインストール**

```bash
# フロントエンドのデザインシステム認証設定（初回のみ）
cd frontend && cp .npmrc.example .npmrc && cd ..
export NODE_AUTH_TOKEN=$(gh auth token)   # read:packages 権限が必要

# バックエンド
docker compose exec backend npm install

# フロントエンド
docker compose exec frontend npm install
```

4. **データベースのマイグレーション**

```bash
docker compose exec backend npm run migration:run
```

5. **ヘルスチェック**

```bash
curl http://localhost:3000/health
```

## 🛠️ 開発

### よく使うコマンド

```bash
# コンテナの起動（推奨: GitHub Packages 認証トークンを gh から自動供給）
./scripts/dev.sh

# コンテナの起動（手動）: 先に認証トークンを export しておくこと
export NODE_AUTH_TOKEN=$(gh auth token)
docker compose up -d

# コンテナの停止
docker compose down

# ログの確認
docker compose logs -f

# バックエンドのテスト
docker compose exec backend npm test

# フロントエンドのビルド
docker compose exec frontend npm run build

# Lintチェック
docker compose exec backend npm run lint
docker compose exec frontend npm run lint

# 型チェック
docker compose exec backend npx tsc --noEmit
docker compose exec frontend npx tsc --noEmit
```

### ディレクトリ構造

```
.
├── .github/              # GitHub Actions ワークフロー
├── backend/              # NestJS バックエンド
│   └── src/
│       ├── common/
│       │   └── problem/  # エラー応答（RFC 9457 Problem Details・相関ID）
│       ├── config/       # 設定ファイル
│       ├── database/     # データベース関連
│       ├── health/       # ヘルスチェック
│       ├── swagger/      # Swagger設定
│       └── tasks/        # サンプル機能（Capability 定義例と対応）
├── frontend/             # Angular フロントエンド
│   └── src/
│       └── app/
│           ├── core/     # コアモジュール
│           ├── features/ # 機能モジュール
│           └── shared/   # 共有モジュール
├── docker/               # Dockerファイル
│   ├── backend/
│   ├── frontend/
│   └── postgres/
├── scripts/              # スクリプト
│   ├── setup.sh          # 初期化スクリプト
│   └── deploy.sh         # デプロイスクリプト
└── docs/                 # ドキュメント
    ├── ai-native-system-design-principles.md  # 設計の考え方
    └── capabilities/     # Capability 定義（雛形・一覧・定義例）
```

## 🚢 デプロイ

### テスト環境

```bash
./scripts/deploy.sh test
```

### 本番環境

```bash
./scripts/deploy.sh prod
```

### GitHub Actionsによる自動デプロイ

- **testブランチ**にプッシュ → テスト環境に自動デプロイ
- **mainブランチ**にプッシュ → 本番環境に自動デプロイ

詳細は[デプロイガイド](docs/deployment.md)を参照してください。

## 📚 ドキュメント

- [AI-Native System Design Principles](docs/ai-native-system-design-principles.md)
- [Capability 定義の書き方と一覧](docs/capabilities/README.md)
- [環境構築ガイド](docs/getting-started.md)
- [アーキテクチャ](docs/architecture.md)
- [デプロイガイド](docs/deployment.md)
- [開発ガイド](docs/development.md)
- [コントリビューションガイド](CONTRIBUTING.md)

## 🤝 コントリビューション

コントリビューションを歓迎します！詳細は[CONTRIBUTING.md](CONTRIBUTING.md)を参照してください。

## 📝 ライセンス

このプロジェクトは[MITライセンス](LICENSE)の下で公開されています。

## 🙏 謝辞

このテンプレートは、以下のオープンソースプロジェクトを使用しています：

- [Angular](https://angular.dev/)
- [NestJS](https://nestjs.com/)
- [PostgreSQL](https://www.postgresql.org/)
- [Vitest](https://vitest.dev/)
- [Docker](https://www.docker.com/)

## 📞 サポート

問題が発生した場合は、[イシュー](https://github.com/musashi-eng/TANE/issues)を作成してください。
