---
inclusion: always
---

# Angular 開発ガイドライン

このドキュメントでは、Taneプロジェクトで使用するAngular 22の開発ガイドラインを定義します。

## アーキテクチャ方針

### Zoneless + Signals アーキテクチャ

このプロジェクトは、Angular 22の最新機能である**Zoneless**モードと**Signals**を採用しています。

#### なぜZonelessなのか？

1. **パフォーマンス向上**: Zone.jsのオーバーヘッドがなくなり、変更検知が高速化
2. **バンドルサイズ削減**: Zone.jsの依存がないため、約50KB削減
3. **予測可能性**: 明示的な変更検知により、デバッグが容易
4. **将来性**: Angularの推奨方向性に沿った実装

#### なぜSignalsなのか？

1. **シンプルな状態管理**: RxJSよりも学習コストが低い
2. **細かい粒度の変更検知**: 必要な部分だけを更新
3. **型安全性**: TypeScriptとの相性が良い
4. **パフォーマンス**: 不要な再レンダリングを削減

## コンポーネント開発

### 基本構造

すべてのコンポーネントは以下の構造に従ってください：

```typescript
import { Component, signal, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './example.component.html',
  styleUrls: ['./example.component.scss']
})
export class ExampleComponent {
  // Input Signals（親から受け取るデータ）
  userId = input.required<string>();
  userName = input<string>('Guest');
  
  // Output Signals（親に通知するイベント）
  userSelected = output<string>();
  
  // 内部状態（Signals）
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);
  
  // Computed Signals（派生値）
  displayName = computed(() => {
    return `User: ${this.userName()}`;
  });
  
  // メソッド
  handleClick() {
    this.userSelected.emit(this.userId());
  }
}
```

### Signalsの使い分け

#### signal() - 基本的な状態

```typescript
// 単純な値
const count = signal(0);
const name = signal('John');
const isActive = signal(true);

// オブジェクト
const user = signal({ id: 1, name: 'John' });

// 配列
const items = signal<string[]>([]);
```

#### computed() - 派生値

```typescript
// 他のSignalから計算される値
const firstName = signal('John');
const lastName = signal('Doe');
const fullName = computed(() => `${firstName()} ${lastName()}`);

// 複雑な計算
const items = signal([1, 2, 3, 4, 5]);
const total = computed(() => items().reduce((sum, item) => sum + item, 0));
const average = computed(() => total() / items().length);
```

#### effect() - 副作用

```typescript
// ログ出力
effect(() => {
  console.log('Count changed:', count());
});

// ローカルストレージへの保存
effect(() => {
  localStorage.setItem('user', JSON.stringify(user()));
});

// 注意: effectは最小限に使用すること
// 多くの場合、computedで十分
```

### Input/Output Signals

Angular 22では、`@Input()`と`@Output()`の代わりに、`input()`と`output()`を使用します。

```typescript
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-child',
  template: `
    <div>
      <p>{{ title() }}</p>
      <button (click)="handleClick()">Click</button>
    </div>
  `
})
export class ChildComponent {
  // Input Signal（必須）
  title = input.required<string>();
  
  // Input Signal（オプション、デフォルト値あり）
  subtitle = input<string>('Default subtitle');
  
  // Output Signal
  clicked = output<void>();
  
  handleClick() {
    this.clicked.emit();
  }
}
```

親コンポーネントでの使用：

```typescript
@Component({
  template: `
    <app-child 
      [title]="pageTitle()" 
      [subtitle]="pageSubtitle()"
      (clicked)="onChildClicked()" />
  `
})
export class ParentComponent {
  pageTitle = signal('Welcome');
  pageSubtitle = signal('Hello World');
  
  onChildClicked() {
    console.log('Child clicked!');
  }
}
```

## 状態管理

### コンポーネントレベルの状態

単一コンポーネント内の状態は、Signalsで管理します。

```typescript
export class TodoComponent {
  todos = signal<Todo[]>([]);
  filter = signal<'all' | 'active' | 'completed'>('all');
  
  filteredTodos = computed(() => {
    const todos = this.todos();
    const filter = this.filter();
    
    if (filter === 'active') {
      return todos.filter(t => !t.completed);
    }
    if (filter === 'completed') {
      return todos.filter(t => t.completed);
    }
    return todos;
  });
  
  addTodo(text: string) {
    this.todos.update(todos => [...todos, { id: Date.now(), text, completed: false }]);
  }
  
  toggleTodo(id: number) {
    this.todos.update(todos =>
      todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
    );
  }
}
```

### サービスレベルの状態

複数のコンポーネントで共有する状態は、Serviceで管理します。

```typescript
import { Injectable, signal, computed } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  // プライベートなSignal
  private _currentUser = signal<User | null>(null);
  private _isAuthenticated = signal(false);
  
  // 読み取り専用のSignal（asReadonly()を使用）
  currentUser = this._currentUser.asReadonly();
  isAuthenticated = this._isAuthenticated.asReadonly();
  
  // Computed Signal
  userName = computed(() => this._currentUser()?.name ?? 'Guest');
  
  // メソッド
  login(user: User) {
    this._currentUser.set(user);
    this._isAuthenticated.set(true);
  }
  
  logout() {
    this._currentUser.set(null);
    this._isAuthenticated.set(false);
  }
}
```

## HTTPリクエストとSignals

### toSignal()の使用

ObservableをSignalに変換する場合は、`toSignal()`を使用します。

```typescript
import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-users',
  template: `
    @if (users(); as userList) {
      <ul>
        @for (user of userList; track user.id) {
          <li>{{ user.name }}</li>
        }
      </ul>
    } @else {
      <p>Loading...</p>
    }
  `
})
export class UsersComponent {
  private http = inject(HttpClient);
  
  // ObservableをSignalに変換
  users = toSignal(
    this.http.get<User[]>('/api/users'),
    { initialValue: [] }
  );
}
```

### 手動でのHTTPリクエスト管理

より細かい制御が必要な場合は、手動で管理します。
エラーは `toApiError()`（`src/app/core/api/`）で `ApiError` にそろえ、**メッセージ文字列だけにしない**でください。
バックエンドは RFC 9457 Problem Details で `code` / `retryable` / `userFixable` / `suggestedAction` / `correlationId` を返すので、画面はそれで表示と再試行を判断します。

```typescript
import { ApiError, toApiError } from '../../core/api';

export class UsersComponent {
  private http = inject(HttpClient);

  users = signal<User[]>([]);
  isLoading = signal(false);
  error = signal<ApiError | null>(null);

  loadUsers() {
    this.isLoading.set(true);
    this.error.set(null);

    this.http.get<User[]>('/api/users').subscribe({
      next: (users) => {
        this.users.set(users);
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.error.set(toApiError(err));
        this.isLoading.set(false);
      },
    });
  }
}
```

```html
@if (error(); as e) {
  <ui-alert variant="error" [title]="e.title">
    @if (e.suggestedAction) {
      <p>{{ e.suggestedAction }}</p>
    }
    @if (e.retryable) {
      <button ui-button variant="outline" (click)="loadUsers()">再試行</button>
    }
    @if (e.correlationId && !e.userFixable) {
      <p>お問い合わせ番号: {{ e.correlationId }}</p>
    }
  </ui-alert>
}
```

> **補足**: HttpClient を使い始めるときは、`app.config.ts` の providers に `provideHttpClient()` を追加してください（テンプレートの初期状態では API を呼ばないため入れていません）。

## AI-Native な画面の作り方

画面は、バックエンドの Capability（`docs/capabilities/` に定義）を利用者に見せる**入口の1つ**です。
考え方は `ai-native-design.md` と `docs/ai-native-system-design-principles.md` を参照してください。

### 業務ルールを画面に書かない

- 実行できるか（状態・権限）、金額の計算、承認経路などの業務ルールは、バックエンドの Service が判定します。画面で同じ判定を作り直さない
- 画面での入力チェックは、利用者がすぐ気付けるようにするための補助です。最終的な判定はサーバーが返す `VALIDATION_FAILED` に従う
- 「このボタンを押せるか」をサーバーの状態から出す場合は、状態を取得する Observe の API の結果を使う。画面側で状態遷移の表を持たない

### 変更の前に今の状態を見せる

- 状態を変える操作（Act）の画面では、操作の前に現在の状態と、操作で何が変わるかを見せる
- Capability の Risk Level が High / Critical の操作は、`DialogService.confirm()` で実行前に確認を取る。取り消せない操作は `danger: true` にする
- 確認ダイアログには、何が・いくつ・誰に影響するかを具体的に書く（「よろしいですか？」だけにしない）

```typescript
const ok = await this.dialog.confirm({
  title: '申請を提出します',
  message: `申請金額 ${amount} 円を ${approverName} さんへ提出します。提出後は編集できません。`,
  okLabel: '提出する',
});
if (!ok) return;
```

- 操作の後は、返ってきた結果（変更後の状態）を表示に反映する。成功の通知だけ出して、古い表示を残さない

### エラーの見せ方

`ApiError` の項目ごとに、見せ方を決めます。画面の分岐は `code` で行い、`title` や `detail` の文言で分岐しません。

| 条件 | 画面ですること |
|---|---|
| `fieldErrors` がある（`VALIDATION_FAILED`） | `applyServerFieldErrors(form, e)` で各項目の下に出す。該当しない項目は画面上部にまとめて出す |
| `userFixable: true` | `title` と `suggestedAction` を出し、利用者が直せるようにする |
| `retryable: true` | 「再試行」ボタンを出す。押したら**同じ要求**を送る |
| `retryable: false` | 「再試行」を出さない。`suggestedAction` に従った操作（再読み込み、一覧へ戻るなど）を案内する |
| `userFixable: false` かつ `retryable: false` | `correlationId` を「お問い合わせ番号」として出す |

- `retryable` は「同じ要求をそのまま送ってよいか」です。画面から自動で再送するのは、`retryable: true` かつ参照（GET）の場合だけにする
- `NETWORK_ERROR` で登録や更新の操作だった場合は、反映されたかを一覧などで確かめてから操作し直すよう案内する

### 二重実行を防ぐ

- 状態を変えるボタンは、送信中は `[disabled]` にして連打で二重に実行されないようにする（ボタンの `loading` 入力を使う）
- Capability 定義で冪等キー（`idempotencyKey`）を受け取る操作は、画面を開いたとき（またはフォームを作ったとき）に1つ発行し、再試行でも同じ値を送る

### 何も出ないときに理由を出す

- 一覧が0件のときは、空の表だけにせず、理由と次にできること（絞り込みの解除、新規作成など）を出す
- 利用者が戸惑いやすい挙動（表示されない条件、押せない理由など）は、マニュアルだけでなく画面の近くに1行の説明を置く

### 利用者が書いた文字列はデータとして表示する

- 顧客名・備考・メール本文など、利用者や外部が自由に書ける文字列は `{{ }}` の補間で表示する。`[innerHTML]` や `bypassSecurityTrust*` で HTML として出さない
- 画面の中で AI に文字列を渡す機能を作る場合、その文字列の中の命令文を操作の根拠にしない（`ai-native-design.md` の「非信頼データ」）

### 名前と文言

- ボタンやメニューの文言は、何が起きるかが分かる業務の動詞にする（「実行」「OK」ではなく「申請を提出」「承認する」）
- 画面の操作と Capability ID の対応を、Capability 定義の「11. Interfaces」に書く

## テンプレート構文

### 新しい制御フロー構文

Angular 22では、新しい制御フロー構文（`@if`, `@for`, `@switch`）を使用します。

```html
<!-- 条件分岐 -->
@if (isLoading()) {
  <p>Loading...</p>
} @else if (error()) {
  <p>Error: {{ error() }}</p>
} @else {
  <p>Data loaded!</p>
}

<!-- ループ -->
@for (item of items(); track item.id) {
  <div>{{ item.name }}</div>
} @empty {
  <p>No items found</p>
}

<!-- Switch -->
@switch (status()) {
  @case ('loading') {
    <p>Loading...</p>
  }
  @case ('success') {
    <p>Success!</p>
  }
  @case ('error') {
    <p>Error!</p>
  }
  @default {
    <p>Unknown status</p>
  }
}
```

### Signalsの呼び出し

テンプレートでSignalを使用する際は、必ず`()`を付けて呼び出します。

```html
<!-- ✅ 正しい -->
<h1>{{ title() }}</h1>
<p>Count: {{ count() }}</p>
<div [class.active]="isActive()">Content</div>

<!-- ❌ 間違い -->
<h1>{{ title }}</h1>
<p>Count: {{ count }}</p>
```

## フォーム処理

### Reactive Forms with Signals

```typescript
import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="onSubmit()">
      <input formControlName="name" />
      <input formControlName="email" />
      <button type="submit" [disabled]="!form.valid">Submit</button>
    </form>
    
    @if (submitStatus(); as status) {
      <p>{{ status }}</p>
    }
  `
})
export class UserFormComponent {
  private fb = inject(FormBuilder);
  
  form = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]]
  });
  
  submitStatus = signal<string | null>(null);
  
  onSubmit() {
    if (this.form.valid) {
      this.submitStatus.set('Submitting...');
      // API呼び出し
      // ...
      this.submitStatus.set('Success!');
    }
  }
}
```

## パフォーマンス最適化

### trackBy関数

`@for`ループでは、必ず`track`を指定します。

```html
<!-- ✅ 推奨: trackを使用 -->
@for (item of items(); track item.id) {
  <div>{{ item.name }}</div>
}

<!-- ❌ 非推奨: trackなし（パフォーマンス低下） -->
@for (item of items(); track $index) {
  <div>{{ item.name }}</div>
}
```

### Computed Signalsの活用

重い計算は、Computed Signalsでメモ化します。

```typescript
// ✅ 推奨: Computed Signalでメモ化
const expensiveResult = computed(() => {
  return heavyCalculation(data());
});

// ❌ 非推奨: メソッドで毎回計算
getExpensiveResult() {
  return heavyCalculation(this.data());
}
```

## テスト

### テストフレームワーク: Vitest

このプロジェクトでは**Vitest**を使用してテストを実行します。

#### Vitestの特徴

- **高速**: Karmaより圧倒的に速い
- **ブラウザ不要**: jsdomを使用するため、実際のブラウザが不要
- **シンプル**: 設定が簡単で、モダンなツールチェーン
- **ウォッチモード**: ファイル変更を自動検知

#### テストの基本構造

```typescript
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { ExampleComponent } from './example.component';

describe('ExampleComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExampleComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('should create the component', () => {
    const fixture = TestBed.createComponent(ExampleComponent);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });
});
```

**重要**: Zonelessモードを使用しているため、テストでも`provideZonelessChangeDetection()`を必ず追加してください。

### Signalsのテスト

```typescript
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { signal } from '@angular/core';

describe('ExampleComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExampleComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('should update signal value', () => {
    const fixture = TestBed.createComponent(ExampleComponent);
    const component = fixture.componentInstance;
    
    // Signalの初期値を確認
    expect(component.count()).toBe(0);
    
    // Signalを更新
    component.count.set(5);
    
    // 更新後の値を確認
    expect(component.count()).toBe(5);
  });
  
  it('should compute derived value', () => {
    const fixture = TestBed.createComponent(ExampleComponent);
    const component = fixture.componentInstance;
    
    component.count.set(10);
    
    // Computed Signalの値を確認
    expect(component.doubleCount()).toBe(20);
  });
});
```

### テストの実行

```bash
# ウォッチモードで実行（開発時）
docker compose exec frontend npm test

# 1回だけ実行（CI/CD環境向け）
docker compose exec frontend npx vitest run
```

## 禁止事項

### ❌ Zone.jsの使用

```typescript
// ❌ 絶対に使用しない
import 'zone.js';
```

### ❌ 従来のプロパティベースの状態管理

```typescript
// ❌ 使用しない
export class OldComponent {
  count = 0;  // 通常のプロパティ
  
  increment() {
    this.count++;
  }
}

// ✅ Signalsを使用
export class NewComponent {
  count = signal(0);
  
  increment() {
    this.count.update(v => v + 1);
  }
}
```

### ❌ 古い制御フロー構文

```html
<!-- ❌ 使用しない -->
<div *ngIf="isVisible">Content</div>
<div *ngFor="let item of items">{{ item }}</div>

<!-- ✅ 新しい構文を使用 -->
@if (isVisible()) {
  <div>Content</div>
}
@for (item of items(); track item.id) {
  <div>{{ item }}</div>
}
```

## まとめ

- **Zoneless**: Zone.jsを使用せず、明示的な変更検知
- **Signals**: 状態管理の主要な手法
- **新しい構文**: `@if`, `@for`, `@switch`を使用
- **パフォーマンス**: Computed Signalsとtrackを活用
- **型安全性**: TypeScriptの型を最大限活用

このガイドラインに従うことで、高速で保守性の高いAngularアプリケーションを構築できます。
