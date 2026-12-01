import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  RequestWithCorrelationId,
  resolveCorrelationId,
} from './correlation-id.middleware';
import { ProblemDetailsDto } from './problem-details.dto';
import { ProblemException, ProblemOptions } from './problem.exception';

/** Problem Details のメディアタイプ（RFC 9457） */
export const PROBLEM_CONTENT_TYPE = 'application/problem+json';

/** ProblemException 以外の HttpException を、どのコードとして返すか */
type DefaultProblem = Omit<ProblemOptions, 'status' | 'detail' | 'errors'>;

/**
 * HTTP ステータスごとの既定の問題
 *
 * 業務上の意味を持つエラーは、ここに頼らず ProblemException で専用のコードを付けること。
 */
const DEFAULT_PROBLEMS: Record<number, DefaultProblem> = {
  400: {
    code: 'BAD_REQUEST',
    title: '要求の形式が正しくありません',
    retryable: false,
    userFixable: true,
    suggestedAction: '要求の内容を確認して、新しい要求として送ってください',
  },
  401: {
    code: 'UNAUTHENTICATED',
    title: '認証が必要です',
    retryable: false,
    userFixable: false,
    suggestedAction: 'サインインしてから再度実行してください',
  },
  403: {
    code: 'PERMISSION_DENIED',
    title: '実行する権限がありません',
    retryable: false,
    userFixable: false,
    suggestedAction: '権限を確認し、必要なら管理者へ依頼してください',
  },
  404: {
    code: 'NOT_FOUND',
    title: '対象が見つかりません',
    retryable: false,
    userFixable: true,
    suggestedAction: '指定した ID やパスを確認してください',
  },
  405: {
    code: 'METHOD_NOT_ALLOWED',
    title: 'この操作には対応していません',
    retryable: false,
    userFixable: true,
    suggestedAction: 'API ドキュメントで利用できる操作を確認してください',
  },
  409: {
    code: 'CONFLICT',
    title: '現在の状態と競合しています',
    retryable: false,
    userFixable: false,
    suggestedAction:
      '最新の状態を取得し、内容を判断し直してから新しい要求を送ってください',
  },
  413: {
    code: 'PAYLOAD_TOO_LARGE',
    title: '要求が大きすぎます',
    retryable: false,
    userFixable: true,
    suggestedAction: 'データを小さくして送ってください',
  },
  422: {
    code: 'UNPROCESSABLE',
    title: '内容を処理できません',
    retryable: false,
    userFixable: true,
    suggestedAction: '入力内容を確認してください',
  },
  429: {
    code: 'RATE_LIMITED',
    title: '短時間に要求が多すぎます',
    retryable: true,
    userFixable: false,
    suggestedAction: 'しばらく待ってから同じ要求を再送してください',
  },
  500: {
    code: 'INTERNAL_ERROR',
    title: 'サーバーで想定外のエラーが発生しました',
    retryable: false,
    userFixable: false,
    suggestedAction: 'correlationId を添えて管理者へ連絡してください',
  },
  502: {
    code: 'BAD_GATEWAY',
    title: '連携先から正しい応答がありませんでした',
    retryable: true,
    userFixable: false,
    suggestedAction: 'しばらく待ってから同じ要求を再送してください',
  },
  503: {
    code: 'SERVICE_UNAVAILABLE',
    title: '一時的に利用できません',
    retryable: true,
    userFixable: false,
    suggestedAction: 'しばらく待ってから同じ要求を再送してください',
  },
  504: {
    code: 'GATEWAY_TIMEOUT',
    title: '連携先の応答が時間内にありませんでした',
    retryable: true,
    userFixable: false,
    suggestedAction: '処理が完了していないか状態を確認してから再送してください',
  },
};

/** 一覧にないステータスの既定値 */
function fallbackProblem(status: number): DefaultProblem {
  if (status >= 500) {
    return { ...DEFAULT_PROBLEMS[500], code: `HTTP_${status}` };
  }
  return {
    code: `HTTP_${status}`,
    title: '要求を処理できませんでした',
    retryable: false,
    userFixable: false,
    suggestedAction: '要求の内容と現在の状態を確認してください',
  };
}

/** code から type の URI を作る（例: TASK_NOT_FOUND -> urn:problem-type:task-not-found） */
export function problemTypeOf(code: string): string {
  return `urn:problem-type:${code.toLowerCase().replace(/_/g, '-')}`;
}

/** HttpException の応答本文から、人が読める説明を取り出す */
function detailOf(exception: HttpException): string | undefined {
  const body = exception.getResponse();
  if (typeof body === 'string') return body;
  if (body && typeof body === 'object' && 'message' in body) {
    const message = (body as { message: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return undefined;
}

/**
 * すべての例外を RFC 9457 Problem Details で返すフィルター
 *
 * - ProblemException：渡された code / retryable / userFixable などをそのまま返す
 * - その他の HttpException：ステータスごとの既定のコードで返す
 * - それ以外（想定外の例外）：500 INTERNAL_ERROR。内部のメッセージやスタックは返さず、ログにだけ残す
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<RequestWithCorrelationId>();
    const res = http.getResponse<Response>();

    // ミドルウェアを通らなかった場合でも相関IDを必ず付ける
    const correlationId = req.correlationId ?? resolveCorrelationId(undefined);
    const body = this.toProblem(
      exception,
      req.originalUrl ?? req.url,
      correlationId,
    );

    if (body.status >= 500) {
      this.logger.error(
        `[${correlationId}] ${body.code} ${req.method} ${req.originalUrl ?? req.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    res
      .status(body.status)
      .setHeader('X-Correlation-Id', correlationId)
      .type(PROBLEM_CONTENT_TYPE)
      .send(JSON.stringify(body));
  }

  private toProblem(
    exception: unknown,
    instance: string,
    correlationId: string,
  ): ProblemDetailsDto {
    if (exception instanceof ProblemException) {
      const p = exception.problem;
      return this.build(p, instance, correlationId);
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const base = DEFAULT_PROBLEMS[status] ?? fallbackProblem(status);
      // 5xx の HttpException は内部事情を含みうるので detail を返さない
      const detail = status >= 500 ? undefined : detailOf(exception);
      return this.build({ ...base, status, detail }, instance, correlationId);
    }

    const status = HttpStatus.INTERNAL_SERVER_ERROR;
    return this.build(
      { ...DEFAULT_PROBLEMS[status], status },
      instance,
      correlationId,
    );
  }

  private build(
    p: ProblemOptions,
    instance: string,
    correlationId: string,
  ): ProblemDetailsDto {
    const body: ProblemDetailsDto = {
      type: problemTypeOf(p.code),
      title: p.title,
      status: p.status,
      instance,
      code: p.code,
      retryable: p.retryable,
      userFixable: p.userFixable,
      correlationId,
    };
    if (p.detail !== undefined) body.detail = p.detail;
    if (p.suggestedAction !== undefined)
      body.suggestedAction = p.suggestedAction;
    if (p.errors !== undefined) body.errors = p.errors;
    return body;
  }
}
