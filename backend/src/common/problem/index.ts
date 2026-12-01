import type { INestApplication } from '@nestjs/common';
import { correlationIdMiddleware } from './correlation-id.middleware';
import { ProblemDetailsFilter } from './problem-details.filter';
import { createValidationPipe } from './validation';

export * from './correlation-id.middleware';
export * from './problem-details.dto';
export * from './problem-details.filter';
export * from './problem.exception';
export * from './validation';

/**
 * エラー応答の仕組み（相関ID・入力検証・Problem Details）をアプリに組み込む
 *
 * main.ts とテストの両方から呼ぶことで、本番と同じエラー応答をテストで確認できる。
 */
export function setupProblemDetails(app: INestApplication): void {
  app.use(correlationIdMiddleware);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
}
