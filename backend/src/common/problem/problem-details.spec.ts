import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  INestApplication,
  Module,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { IsInt, Max, Min } from 'class-validator';
import * as fc from 'fast-check';
import request from 'supertest';
import { ProblemException, setupProblemDetails } from './index';

/** 検証用の入力 */
class SampleInput {
  @IsInt()
  @Min(1)
  @Max(10)
  count: number;
}

/** 各種の例外を発生させる検証用コントローラー */
@Controller('probe')
class ProbeController {
  @Get('http/:status')
  http(@Param('status', ParseIntPipe) status: number): never {
    throw new HttpException('内部の事情を含むメッセージ', status);
  }

  @Get('problem')
  problem(): never {
    throw new ProblemException({
      status: HttpStatus.CONFLICT,
      code: 'REPORT_ALREADY_SUBMITTED',
      title: '申請はすでに提出されています',
      detail: '申請 R-1 は提出済みです',
      retryable: false,
      userFixable: false,
      suggestedAction: '現在の状態を取得してください',
    });
  }

  @Get('crash')
  crash(): never {
    throw new Error('DB password=secret で接続に失敗');
  }

  @Post('validate')
  validate(@Body() input: SampleInput): SampleInput {
    return input;
  }
}

@Module({ controllers: [ProbeController] })
class ProbeModule {}

/**
 * Feature: ai-native-design, エラー応答（RFC 9457 Problem Details）
 */
describe('Problem Details エラー応答', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ProbeModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupProblemDetails(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  /**
   * 性質: 任意の 4xx/5xx の HttpException について、
   * 同じ status の Problem Details が、判断に必要なメンバーをすべて持って返る
   */
  it('任意のエラーステータスで、判断に必要なメンバーが揃っている', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 400, max: 599 }), async (status) => {
        const res = await request(app.getHttpServer()).get(
          `/probe/http/${status}`,
        );

        expect(res.status).toBe(status);
        expect(res.headers['content-type']).toContain(
          'application/problem+json',
        );
        expect(res.body.status).toBe(status);
        expect(res.body.code).toMatch(/^[A-Z][A-Z0-9_]*$/);
        expect(res.body.type).toMatch(/^urn:problem-type:[a-z0-9-]+$/);
        expect(typeof res.body.title).toBe('string');
        expect(typeof res.body.retryable).toBe('boolean');
        expect(typeof res.body.userFixable).toBe('boolean');
        expect(res.body.instance).toBe(`/probe/http/${status}`);
        expect(res.body.correlationId).toBeTruthy();
        expect(res.headers['x-correlation-id']).toBe(res.body.correlationId);
        // 5xx は内部事情を返さない
        if (status >= 500) {
          expect(res.body.detail).toBeUndefined();
        }
      }),
      { numRuns: 100 },
    );
  });

  it('ProblemException の内容をそのまま返す', async () => {
    const res = await request(app.getHttpServer()).get('/probe/problem');

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({
      type: 'urn:problem-type:report-already-submitted',
      title: '申請はすでに提出されています',
      status: 409,
      detail: '申請 R-1 は提出済みです',
      code: 'REPORT_ALREADY_SUBMITTED',
      retryable: false,
      userFixable: false,
      suggestedAction: '現在の状態を取得してください',
    });
  });

  it('入力検証エラーは VALIDATION_FAILED と項目ごとの理由を返す', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe/validate')
      .send({ count: 99, extra: 'x' });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.userFixable).toBe(true);
    expect(res.body.retryable).toBe(false);
    const fields = res.body.errors.map((e: { field: string }) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['count', 'extra']));
  });

  it('想定外の例外は INTERNAL_ERROR にし、内部のメッセージを返さない', async () => {
    const res = await request(app.getHttpServer()).get('/probe/crash');

    expect(res.status).toBe(500);
    expect(res.body.code).toBe('INTERNAL_ERROR');
    expect(res.body.retryable).toBe(false);
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(res.body.detail).toBeUndefined();
  });

  it('存在しないパスは NOT_FOUND を返す', async () => {
    const res = await request(app.getHttpServer()).get('/no-such-path');

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
    expect(res.body.userFixable).toBe(true);
  });

  it('形式に合う X-Correlation-Id は引き継ぎ、不正な値は新しく発行する', async () => {
    const ok = await request(app.getHttpServer())
      .get('/probe/problem')
      .set('X-Correlation-Id', 'req-123.abc');
    expect(ok.body.correlationId).toBe('req-123.abc');
    expect(ok.headers['x-correlation-id']).toBe('req-123.abc');

    const bad = await request(app.getHttpServer())
      .get('/probe/problem')
      .set('X-Correlation-Id', 'bad id <script>');
    expect(bad.body.correlationId).not.toBe('bad id <script>');
    expect(bad.body.correlationId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('エラーコードが大文字スネークケースでなければ例外を作れない', () => {
    expect(
      () =>
        new ProblemException({
          status: HttpStatus.BAD_REQUEST,
          code: 'not-snake',
          title: 'x',
          retryable: false,
          userFixable: true,
        }),
    ).toThrow();
  });
});
