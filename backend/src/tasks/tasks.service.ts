import { HttpStatus, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ProblemException } from '../common/problem';
import { CreateTaskDto, TaskDto } from './dto';

/**
 * タスクの Capability を実現するサービス（サンプル実装）
 *
 * 業務ルールはここに置き、REST API・画面・AI Tool などの入口は同じメソッドを呼ぶ。
 * 各メソッドの意味・副作用・エラーは docs/capabilities/task/ の定義が正本。
 *
 * サンプルのためデータはメモリ上に持つ（再起動で初期状態に戻る）。
 * 実際のプロジェクトでは TypeORM の Repository に置き換える。
 */
@Injectable()
export class TasksService {
  private readonly tasks = new Map<string, TaskDto>();

  constructor() {
    const seed: TaskDto = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'プロジェクト計画書の作成',
      description: 'Q1のプロジェクト計画書を作成する',
      priority: 'high',
      estimatedHours: 8,
      createdAt: new Date('2025-01-01T00:00:00Z'),
      updatedAt: new Date('2025-01-01T00:00:00Z'),
    };
    this.tasks.set(seed.id, seed);
  }

  /** task.list：タスク一覧を作成日時の古い順に返す */
  list(): TaskDto[] {
    return [...this.tasks.values()].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
  }

  /** task.get：指定した ID のタスクを返す。無ければ TASK_NOT_FOUND */
  get(id: string): TaskDto {
    const task = this.tasks.get(id);
    if (!task) {
      throw new ProblemException({
        status: HttpStatus.NOT_FOUND,
        code: 'TASK_NOT_FOUND',
        title: 'タスクが見つかりません',
        detail: `ID が ${id} のタスクは存在しません`,
        retryable: false,
        userFixable: true,
        suggestedAction:
          'タスク一覧（task.list）を取得して、正しい ID を確認してください',
      });
    }
    return task;
  }

  /** task.create：タスクを作成して返す */
  create(input: CreateTaskDto): TaskDto {
    const now = new Date();
    const task: TaskDto = {
      id: randomUUID(),
      name: input.name,
      description: input.description,
      priority: input.priority,
      estimatedHours: input.estimatedHours,
      createdAt: now,
      updatedAt: now,
    };
    this.tasks.set(task.id, task);
    return task;
  }
}
