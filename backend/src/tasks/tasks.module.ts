import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

/**
 * タスク管理モジュール
 */
@Module({
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
