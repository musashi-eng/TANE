import { AbstractControl } from '@angular/forms';
import { ApiError } from './api-error';

/** サーバーから返った入力エラーを入れる、フォームのエラーキー */
export const SERVER_ERROR_KEY = 'server';

/**
 * サーバーから返った項目ごとの入力エラー（VALIDATION_FAILED の errors）を、フォームの各項目に反映する
 *
 * 各項目の errors に { server: string[] } を追加する。テンプレートでは
 *   control.errors?.['server']
 * で取り出して表示する。利用者が値を変えると Angular が検証をやり直すので、エラーは自然に消える。
 *
 * @returns フォームに該当する項目が無かったエラー（画面全体のメッセージとして出す）
 */
export function applyServerFieldErrors(
  form: AbstractControl,
  apiError: ApiError,
): Record<string, string[]> {
  const unmatched: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(apiError.fieldErrors)) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), [SERVER_ERROR_KEY]: messages });
      control.markAsTouched();
    } else {
      unmatched[field] = messages;
    }
  }
  return unmatched;
}
