import { HttpException, HttpStatus } from '@nestjs/common';
import { ValidationErrorItemDto } from './problem-details.dto';

/**
 * ProblemException に渡す内容
 *
 * Capability 定義の「9. Errors」に書いた内容と一致させる。
 */
export interface ProblemOptions {
  /** HTTP ステータスコード */
  status: HttpStatus;
  /** 安定したエラーコード（大文字スネークケース。例: TASK_NOT_FOUND） */
  code: string;
  /** 問題の種類の短い説明（同じ code なら同じ文言にする） */
  title: string;
  /** この発生に固有の説明。内部例外のメッセージや機微情報は入れない */
  detail?: string;
  /** 同じ要求を、入力も状態も変えずにそのまま再送してよいか */
  retryable: boolean;
  /** 利用者が入力や操作を変えれば解決できるか */
  userFixable: boolean;
  /** 次に推奨する行動 */
  suggestedAction?: string;
  /** 入力検証エラーの項目ごとの理由 */
  errors?: ValidationErrorItemDto[];
}

/** エラーコードの形式（大文字スネークケース） */
const CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

/**
 * 業務エラーを表す例外
 *
 * HttpException を直接投げる代わりにこれを投げると、
 * ProblemDetailsFilter が RFC 9457 Problem Details の形で返す。
 *
 * 使い方:
 *   throw new ProblemException({
 *     status: HttpStatus.NOT_FOUND,
 *     code: 'TASK_NOT_FOUND',
 *     title: 'タスクが見つかりません',
 *     retryable: false,
 *     userFixable: true,
 *     suggestedAction: 'タスク一覧を取得して、正しい ID を確認してください',
 *   });
 */
export class ProblemException extends HttpException {
  readonly problem: ProblemOptions;

  constructor(problem: ProblemOptions) {
    if (!CODE_PATTERN.test(problem.code)) {
      throw new Error(
        `エラーコードは大文字スネークケースにしてください: ${problem.code}`,
      );
    }
    super(problem.title, problem.status);
    this.problem = problem;
  }
}
