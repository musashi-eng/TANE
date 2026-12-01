import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

/** 相関IDを受け渡すヘッダー名 */
export const CORRELATION_ID_HEADER = 'X-Correlation-Id';

/** 呼び出し側から受け取ってよい相関IDの形式（ログを汚さないよう文字種と長さを制限する） */
const ACCEPTABLE_ID = /^[A-Za-z0-9._-]{1,100}$/;

/** Request に相関IDを持たせるための型 */
export type RequestWithCorrelationId = Request & { correlationId?: string };

/**
 * 相関IDを決める
 *
 * 呼び出し側が形式に合う X-Correlation-Id を付けてきたらそれを使い、
 * なければ（または形式が不正なら）新しく発行する。
 */
export function resolveCorrelationId(incoming: unknown): string {
  if (typeof incoming === 'string' && ACCEPTABLE_ID.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

/**
 * 相関IDミドルウェア
 *
 * すべてのリクエストに相関IDを付け、レスポンスヘッダーにも返す。
 * エラー応答の correlationId と同じ値になるので、問い合わせとログを紐付けられる。
 */
export function correlationIdMiddleware(
  req: RequestWithCorrelationId,
  res: Response,
  next: NextFunction,
): void {
  const id = resolveCorrelationId(req.header(CORRELATION_ID_HEADER));
  req.correlationId = id;
  res.setHeader(CORRELATION_ID_HEADER, id);
  next();
}
