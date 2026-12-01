import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ProblemDetails, toApiError } from './api-error';
import { applyServerFieldErrors } from './form-errors';

/** バックエンドが返す Problem Details の例 */
const problem: ProblemDetails = {
  type: 'urn:problem-type:validation-failed',
  title: '入力が制約を満たしていません',
  status: 400,
  detail: '2 件の項目に問題があります',
  instance: '/tasks',
  code: 'VALIDATION_FAILED',
  retryable: false,
  userFixable: true,
  suggestedAction: 'errors に示した項目を直して、新しい要求として送ってください',
  correlationId: 'req-1',
  errors: [
    { field: 'estimatedHours', messages: ['estimatedHours must not be less than 1'] },
    { field: 'unknownField', messages: ['property unknownField should not exist'] },
  ],
};

describe('toApiError', () => {
  it('Problem Details の内容をそのまま使う', () => {
    const e = toApiError(new HttpErrorResponse({ status: 400, error: problem }));

    expect(e).toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
      retryable: false,
      userFixable: true,
      correlationId: 'req-1',
    });
    expect(e.fieldErrors['estimatedHours']).toEqual(['estimatedHours must not be less than 1']);
  });

  it('通信できなかった場合は NETWORK_ERROR で、そのままの再送は勧めない', () => {
    const e = toApiError(new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }));

    expect(e.code).toBe('NETWORK_ERROR');
    expect(e.retryable).toBe(false);
    expect(e.suggestedAction).toBeTruthy();
  });

  it('Problem Details 以外の 503 は一時的な障害として再試行を許す', () => {
    const e = toApiError(
      new HttpErrorResponse({
        status: 503,
        error: '<html>Service Unavailable</html>',
        headers: new HttpHeaders({ 'X-Correlation-Id': 'req-2' }),
      }),
    );

    expect(e.code).toBe('HTTP_503');
    expect(e.retryable).toBe(true);
    expect(e.correlationId).toBe('req-2');
  });

  it('Problem Details 以外の 500 は再試行を許さない', () => {
    const e = toApiError(new HttpErrorResponse({ status: 500, error: 'oops' }));

    expect(e.retryable).toBe(false);
  });

  it('HTTP 以外の例外は CLIENT_ERROR', () => {
    expect(toApiError(new Error('bug')).code).toBe('CLIENT_ERROR');
  });
});

describe('applyServerFieldErrors', () => {
  it('該当する項目に server エラーを入れ、該当しない項目は返す', () => {
    const form = new FormGroup({
      name: new FormControl('週報'),
      estimatedHours: new FormControl(0),
    });

    const unmatched = applyServerFieldErrors(
      form,
      toApiError(new HttpErrorResponse({ status: 400, error: problem })),
    );

    expect(form.get('estimatedHours')?.errors?.['server']).toEqual([
      'estimatedHours must not be less than 1',
    ]);
    expect(form.get('name')?.errors).toBeNull();
    expect(unmatched).toEqual({ unknownField: ['property unknownField should not exist'] });
  });
});
