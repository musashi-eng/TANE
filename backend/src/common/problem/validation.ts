import { HttpStatus, ValidationError, ValidationPipe } from '@nestjs/common';
import { ValidationErrorItemDto } from './problem-details.dto';
import { ProblemException } from './problem.exception';

/** class-validator の結果を、項目パスごとの理由に平らにする */
export function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): ValidationErrorItemDto[] {
  const items: ValidationErrorItemDto[] = [];
  for (const error of errors) {
    const field = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;
    const messages = Object.values(error.constraints ?? {});
    if (messages.length > 0) {
      items.push({ field, messages });
    }
    if (error.children && error.children.length > 0) {
      items.push(...flattenValidationErrors(error.children, field));
    }
  }
  return items;
}

/** 入力検証に失敗したときの例外（VALIDATION_FAILED） */
export function validationProblem(errors: ValidationError[]): ProblemException {
  const items = flattenValidationErrors(errors);
  return new ProblemException({
    status: HttpStatus.BAD_REQUEST,
    code: 'VALIDATION_FAILED',
    title: '入力が制約を満たしていません',
    detail: `${items.length} 件の項目に問題があります`,
    retryable: false,
    userFixable: true,
    suggestedAction:
      'errors に示した項目を直して、新しい要求として送ってください',
    errors: items,
  });
}

/**
 * アプリ全体で使う ValidationPipe
 *
 * 検証エラーを VALIDATION_FAILED の Problem Details として返す。
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true, // DTOに定義されていないプロパティを削除
    forbidNonWhitelisted: true, // 不正なプロパティがある場合エラー
    transform: true, // 型変換を自動で行う
    exceptionFactory: validationProblem,
  });
}

/**
 * パスやクエリの1項目が不正なときの例外（VALIDATION_FAILED）
 *
 * ParseUUIDPipe などの exceptionFactory に渡して使う。
 *   @Param('id', new ParseUUIDPipe({ exceptionFactory: paramProblem('id') }))
 */
export function paramProblem(
  field: string,
): (message: string) => ProblemException {
  return (message: string) =>
    new ProblemException({
      status: HttpStatus.BAD_REQUEST,
      code: 'VALIDATION_FAILED',
      title: '入力が制約を満たしていません',
      detail: '1 件の項目に問題があります',
      retryable: false,
      userFixable: true,
      suggestedAction:
        'errors に示した項目を直して、新しい要求として送ってください',
      errors: [{ field, messages: [message] }],
    });
}
