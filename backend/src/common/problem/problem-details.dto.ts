import { ApiProperty } from '@nestjs/swagger';

/**
 * 入力検証エラーの項目ごとの理由
 */
export class ValidationErrorItemDto {
  @ApiProperty({
    description: '検証に失敗した項目のパス（ネストした項目はドット区切り）',
    example: 'estimatedHours',
  })
  field: string;

  @ApiProperty({
    description: 'その項目が満たしていない制約の説明',
    type: [String],
    example: ['estimatedHours must not be greater than 100'],
  })
  messages: string[];
}

/**
 * エラー応答（RFC 9457 Problem Details と、判断に必要な拡張メンバー）
 *
 * type / title / status / detail / instance は RFC 9457 の標準メンバー。
 * code / retryable / userFixable / suggestedAction / correlationId / errors は
 * 利用者（人・AI）が次の行動を決めるためにこのシステムが追加した拡張メンバー。
 */
export class ProblemDetailsDto {
  @ApiProperty({
    description: '問題の種類を表す URI。code と 1 対 1 に対応する',
    example: 'urn:problem-type:task-not-found',
  })
  type: string;

  @ApiProperty({
    description: '問題の種類の短い説明（同じ code なら同じ文言）',
    example: 'タスクが見つかりません',
  })
  title: string;

  @ApiProperty({
    description: 'HTTP ステータスコード',
    example: 404,
  })
  status: number;

  @ApiProperty({
    description: 'この発生に固有の説明',
    example:
      'ID が 123e4567-e89b-12d3-a456-426614174000 のタスクは存在しません',
    required: false,
  })
  detail?: string;

  @ApiProperty({
    description: '問題が発生したリクエストのパス',
    example: '/tasks/123e4567-e89b-12d3-a456-426614174000',
  })
  instance: string;

  @ApiProperty({
    description:
      'アプリケーション固有の安定したエラーコード（大文字スネークケース）。文言が変わってもこの値は変わらない',
    example: 'TASK_NOT_FOUND',
  })
  code: string;

  @ApiProperty({
    description: '同じ要求を、入力も状態も変えずにそのまま再送してよいか',
    example: false,
  })
  retryable: boolean;

  @ApiProperty({
    description: '利用者が入力や操作を変えれば解決できるか',
    example: true,
  })
  userFixable: boolean;

  @ApiProperty({
    description: '次に推奨する行動',
    example: 'タスク一覧を取得して、正しい ID を確認してください',
    required: false,
  })
  suggestedAction?: string;

  @ApiProperty({
    description:
      'ログや問い合わせと紐付ける識別子。レスポンスヘッダー X-Correlation-Id と同じ値',
    example: '6f1c2a9e-3b8d-4c1f-9a7e-2d5b8c0e4f13',
  })
  correlationId: string;

  @ApiProperty({
    description:
      '入力検証エラーの項目ごとの理由（code が VALIDATION_FAILED のときだけ）',
    type: [ValidationErrorItemDto],
    required: false,
  })
  errors?: ValidationErrorItemDto[];
}
