import { HttpErrorResponse } from '@angular/common/http';

/**
 * 入力検証エラーの項目ごとの理由（バックエンドの ValidationErrorItemDto と同じ形）
 */
export interface ValidationErrorItem {
  /** 検証に失敗した項目のパス（ネストした項目はドット区切り） */
  field: string;
  /** その項目が満たしていない制約の説明 */
  messages: string[];
}

/**
 * バックエンドが返すエラー応答（RFC 9457 Problem Details と拡張メンバー）
 *
 * 正本はバックエンドの ProblemDetailsDto（backend/src/common/problem/problem-details.dto.ts）。
 */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance: string;
  /** 安定したエラーコード。画面の分岐はこの値で行う（title や detail の文言で分岐しない） */
  code: string;
  /** 同じ要求を、入力も状態も変えずにそのまま再送してよいか */
  retryable: boolean;
  /** 利用者が入力や操作を変えれば解決できるか */
  userFixable: boolean;
  /** 次に推奨する行動 */
  suggestedAction?: string;
  /** 問い合わせとログを紐付ける識別子 */
  correlationId: string;
  /** 入力検証エラーの項目ごとの理由（code が VALIDATION_FAILED のときだけ） */
  errors?: ValidationErrorItem[];
}

/**
 * 画面で扱うエラー
 *
 * サーバーが Problem Details を返さなかった場合（通信断、プロキシのエラーページなど）も
 * この形にそろえるので、画面は常に同じ項目で表示と再試行を判断できる。
 */
export interface ApiError {
  /** HTTP ステータス。通信できなかった場合は 0 */
  status: number;
  /** 安定したエラーコード */
  code: string;
  /** 利用者に見せる短い説明 */
  title: string;
  /** 利用者に見せる補足 */
  detail?: string;
  /** 同じ要求をそのまま再送してよいか。true のときだけ「再試行」を出す */
  retryable: boolean;
  /** 利用者が入力や操作で直せるか */
  userFixable: boolean;
  /** 次に推奨する行動。利用者に見せる */
  suggestedAction?: string;
  /** 問い合わせ用の識別子。分からない場合は undefined */
  correlationId?: string;
  /** 項目ごとの入力エラー。field をキーにした形 */
  fieldErrors: Record<string, string[]>;
}

/** 値が Problem Details の形をしているか */
export function isProblemDetails(value: unknown): value is ProblemDetails {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v['code'] === 'string' &&
    typeof v['title'] === 'string' &&
    typeof v['status'] === 'number' &&
    typeof v['retryable'] === 'boolean' &&
    typeof v['userFixable'] === 'boolean'
  );
}

/** 項目ごとの入力エラーを field をキーにした形にする */
function toFieldErrors(errors: ValidationErrorItem[] | undefined): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const item of errors ?? []) {
    result[item.field] = [...(result[item.field] ?? []), ...item.messages];
  }
  return result;
}

/**
 * 例外を画面で扱うエラー（ApiError）にそろえる
 *
 * HttpClient の error コールバックや catchError で受け取った値をそのまま渡す。
 *
 * - Problem Details が返っていればその内容を使う
 * - 通信できなかった（status 0）場合は NETWORK_ERROR。要求が届いたか分からないため retryable は false
 * - Problem Details 以外の応答は、ステータスから判断した既定値を使う
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof HttpErrorResponse) {
    if (isProblemDetails(error.error)) {
      const p = error.error;
      return {
        status: p.status,
        code: p.code,
        title: p.title,
        detail: p.detail,
        retryable: p.retryable,
        userFixable: p.userFixable,
        suggestedAction: p.suggestedAction,
        correlationId: p.correlationId,
        fieldErrors: toFieldErrors(p.errors),
      };
    }

    const correlationId = error.headers?.get('X-Correlation-Id') ?? undefined;

    if (error.status === 0) {
      return {
        status: 0,
        code: 'NETWORK_ERROR',
        title: 'サーバーに接続できませんでした',
        retryable: false,
        userFixable: false,
        suggestedAction:
          '通信環境を確認してください。登録や更新の操作だった場合は、反映されたかを確かめてから操作し直してください',
        correlationId,
        fieldErrors: {},
      };
    }

    const isTemporary = [502, 503, 504].includes(error.status);
    return {
      status: error.status,
      code: `HTTP_${error.status}`,
      title: error.status >= 500 ? 'サーバーでエラーが発生しました' : '要求を処理できませんでした',
      retryable: isTemporary,
      userFixable: false,
      suggestedAction: isTemporary
        ? 'しばらく待ってから、もう一度お試しください'
        : '解決しない場合は、管理者へ連絡してください',
      correlationId,
      fieldErrors: {},
    };
  }

  // HTTP 以外の例外（画面のコードの不具合など）
  return {
    status: 0,
    code: 'CLIENT_ERROR',
    title: '画面で想定外のエラーが発生しました',
    retryable: false,
    userFixable: false,
    suggestedAction: '画面を再読み込みしてください。解決しない場合は管理者へ連絡してください',
    fieldErrors: {},
  };
}
