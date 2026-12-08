import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  PanelComponent,
  InputComponent,
  TextareaComponent,
  SelectComponent,
  type SelectOption,
  CheckboxComponent,
  SwitchComponent,
  DatePickerComponent,
  MultiSelectComponent,
  type MultiSelectOption,
  MonthPickerComponent,
  DateRangePickerComponent,
  MonthRangePickerComponent,
  FileDropComponent,
  type DateRange,
  InlineEditComponent,
  FormFieldComponent,
  ReadonlyFieldComponent,
} from '@musashi-eng/design-system';

@Component({
  selector: 'app-form-page',
  imports: [
    FormsModule,
    PanelComponent,
    InputComponent,
    TextareaComponent,
    SelectComponent,
    CheckboxComponent,
    SwitchComponent,
    DatePickerComponent,
    MultiSelectComponent,
    MonthPickerComponent,
    DateRangePickerComponent,
    MonthRangePickerComponent,
    FileDropComponent,
    InlineEditComponent,
    FormFieldComponent,
    ReadonlyFieldComponent,
  ],
  templateUrl: './form-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FormPage {
  readonly inputValue = signal('');
  readonly textareaValue = signal('');
  readonly selectValue = signal('');
  readonly dateValue = signal('');
  readonly agreeChecked = signal(false);
  readonly notifyEnabled = signal(true);

  readonly selectOptions: SelectOption[] = [
    { value: 'dev', label: '開発' },
    { value: 'design', label: 'デザイン' },
    { value: 'pm', label: 'プロジェクト管理' },
  ];

  /** 複数選択の選択値 */
  readonly multiValues = signal<string[]>(['A001', 'A003', 'A004', 'A005']);
  /** 複数選択（既定＝すべて表示）の選択値。折り返しが見えるよう多めに選んでおく */
  readonly multiAllValues = signal<string[]>(['A001', 'A002', 'A003', 'A004', 'A005', 'A006']);
  /** 複数選択の選択肢（検索キーに code / kana を使う） */
  readonly multiOptions: MultiSelectOption[] = [
    { value: 'A001', label: '東京商事', code: 'A001', kana: 'トウキョウショウジ' },
    { value: 'A002', label: '大阪物産', code: 'A002', kana: 'オオサカブッサン' },
    { value: 'A003', label: '名古屋商店', code: 'A003', kana: 'ナゴヤショウテン' },
    { value: 'A004', label: '札幌フーズ', code: 'A004', kana: 'サッポロフーズ' },
    { value: 'A005', label: '福岡産業', code: 'A005', kana: 'フクオカサンギョウ' },
    { value: 'A006', label: '仙台トレード', code: 'A006', kana: 'センダイトレード' },
  ];
  readonly multiSearchKeys = ['label', 'code', 'kana'];

  /** 月選択（yyyy-MM） */
  readonly monthValue = signal('2026-11');
  /** 期間選択 */
  readonly dateRange = signal<DateRange>({ start: '2026-11-01', end: '2026-11-30' });
  /** 月の期間選択 */
  readonly monthRange = signal<DateRange>({ start: '2026-04', end: '2026-09' });

  /** ファイルドロップ: 受理したファイル名 */
  readonly acceptedFiles = signal<string[]>([]);
  /** ファイルドロップ: 拒否したファイル名 */
  readonly rejectedFiles = signal<string[]>([]);

  /** 受理ファイルを保持する */
  onFilesSelected(files: File[]): void {
    this.rejectedFiles.set([]);
    this.acceptedFiles.set(files.map((f) => f.name));
  }

  /** 拒否ファイルを保持する */
  onFilesRejected(files: File[]): void {
    this.rejectedFiles.set(files.map((f) => f.name));
  }

  /** その場編集デモ: 商品の一覧（保存は親＝このページが行う） */
  readonly products = signal<DemoProduct[]>([
    { code: 'P001', name: '酢酸 30%' },
    { code: 'P002', name: '精製水 20L' },
    { code: 'P003', name: '中性洗剤 4kg' },
  ]);

  /** 保存中の商品コード（null なら保存中なし） */
  readonly savingCode = signal<string | null>(null);

  /** 商品コードごとの保存エラー */
  readonly saveErrors = signal<Record<string, string>>({});

  /** その場編集デモ（シンプル版）: すぐ保存して閉じる値 */
  readonly simpleNote = signal('今日の作業メモ');

  /** 商品コードの保存エラーを返す */
  saveError(code: string): string {
    return this.saveErrors()[code] ?? '';
  }

  /**
   * 表示名を保存する（デモ）
   *
   * 0.8 秒待ってから保存する。名前に「エラー」を含めると保存に失敗させ、
   * 吹き出しの中にエラーが出て入力が残る様子を確かめられる。
   */
  rename(product: DemoProduct, name: string): void {
    this.savingCode.set(product.code);
    this.saveErrors.update((errors) => ({ ...errors, [product.code]: '' }));

    setTimeout(() => {
      if (name.includes('エラー')) {
        this.saveErrors.update((errors) => ({
          ...errors,
          [product.code]: '保存できませんでした（デモ：名前に「エラー」が含まれています）',
        }));
      } else {
        this.products.update((list) =>
          list.map((p) => (p.code === product.code ? { ...p, name } : p)),
        );
      }
      // saving を false に戻すと、エラーが無ければ吹き出しが自動で閉じる
      this.savingCode.set(null);
    }, 800);
  }
}

/** その場編集デモの商品 */
interface DemoProduct {
  code: string;
  name: string;
}
