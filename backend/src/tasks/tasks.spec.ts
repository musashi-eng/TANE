import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { setupProblemDetails } from '../common/problem';
import { TasksModule } from './tasks.module';

/**
 * Feature: ai-native-design, サンプル Capability（task.list / task.get / task.create）
 *
 * docs/capabilities/task/ の定義どおりに動くことを確かめる。
 */
describe('Tasks Capability', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TasksModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    setupProblemDetails(app);
    await app.init();
  });

  afterEach(async () => {
    await app?.close();
  });

  const valid = { name: '週報の作成', priority: 'medium', estimatedHours: 2 };

  it('task.create で作ったタスクを task.get と task.list で確かめられる', async () => {
    const created = await request(app.getHttpServer())
      .post('/tasks')
      .send(valid);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject(valid);

    const got = await request(app.getHttpServer()).get(
      `/tasks/${created.body.id}`,
    );
    expect(got.status).toBe(200);
    expect(got.body.id).toBe(created.body.id);

    const list = await request(app.getHttpServer()).get('/tasks');
    expect(list.body.map((t: { id: string }) => t.id)).toContain(
      created.body.id,
    );
  });

  it('task.create は冪等ではない（同じ内容の再送で別のタスクができる）', async () => {
    const a = await request(app.getHttpServer()).post('/tasks').send(valid);
    const b = await request(app.getHttpServer()).post('/tasks').send(valid);
    expect(a.body.id).not.toBe(b.body.id);
  });

  it('task.create の入力不備は VALIDATION_FAILED で、状態を変えない', async () => {
    const before = await request(app.getHttpServer()).get('/tasks');
    const res = await request(app.getHttpServer())
      .post('/tasks')
      .send({ ...valid, estimatedHours: 0 });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.errors[0].field).toBe('estimatedHours');

    const after = await request(app.getHttpServer()).get('/tasks');
    expect(after.body.length).toBe(before.body.length);
  });

  it('task.get で存在しない ID は TASK_NOT_FOUND', async () => {
    const res = await request(app.getHttpServer()).get(
      '/tasks/00000000-0000-4000-8000-000000000000',
    );

    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      code: 'TASK_NOT_FOUND',
      retryable: false,
      userFixable: true,
    });
    expect(res.body.suggestedAction).toContain('task.list');
  });

  it('task.get で UUID でない ID は VALIDATION_FAILED', async () => {
    const res = await request(app.getHttpServer()).get('/tasks/abc');

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_FAILED');
    expect(res.body.errors[0].field).toBe('id');
  });
});
