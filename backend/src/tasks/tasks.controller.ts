import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProblemDetailsDto, paramProblem } from '../common/problem';
import { CreateTaskDto, TaskDto } from './dto';
import { TasksService } from './tasks.service';

/**
 * タスク管理用のコントローラー（サンプル実装）
 *
 * REST API の入口だけを担当し、業務ルールは TasksService（Capability）に置く。
 * 各操作の意味・副作用・エラーは docs/capabilities/task/ を参照。
 */
@ApiTags('Tasks')
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  @ApiOperation({
    operationId: 'task.list',
    summary: 'タスク一覧取得',
    description:
      '全てのタスクを作成日時の古い順に取得します。副作用はありません（Capability: task.list）',
  })
  @ApiResponse({
    status: 200,
    description: 'タスク一覧取得成功',
    type: [TaskDto],
  })
  @ApiResponse({
    status: 500,
    description: 'サーバーエラー（INTERNAL_ERROR）',
    type: ProblemDetailsDto,
  })
  findAll(): TaskDto[] {
    return this.tasksService.list();
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'task.get',
    summary: 'タスク詳細取得',
    description:
      '指定されたIDのタスクを取得します。副作用はありません（Capability: task.get）',
  })
  @ApiResponse({ status: 200, description: 'タスク取得成功', type: TaskDto })
  @ApiResponse({
    status: 400,
    description: 'ID が UUID 形式ではありません（VALIDATION_FAILED）',
    type: ProblemDetailsDto,
  })
  @ApiResponse({
    status: 404,
    description: 'タスクが見つかりません（TASK_NOT_FOUND）',
    type: ProblemDetailsDto,
  })
  @ApiResponse({
    status: 500,
    description: 'サーバーエラー（INTERNAL_ERROR）',
    type: ProblemDetailsDto,
  })
  findOne(
    @Param('id', new ParseUUIDPipe({ exceptionFactory: paramProblem('id') }))
    id: string,
  ): TaskDto {
    return this.tasksService.get(id);
  }

  @Post()
  @ApiOperation({
    operationId: 'task.create',
    summary: 'タスク作成',
    description:
      '新しいタスクを作成します。同じ内容を再送すると別のタスクがもう1件作られます（冪等ではありません）（Capability: task.create）',
  })
  @ApiResponse({ status: 201, description: 'タスク作成成功', type: TaskDto })
  @ApiResponse({
    status: 400,
    description: 'バリデーションエラー（VALIDATION_FAILED）',
    type: ProblemDetailsDto,
  })
  @ApiResponse({
    status: 500,
    description: 'サーバーエラー（INTERNAL_ERROR）',
    type: ProblemDetailsDto,
  })
  create(@Body() createTaskDto: CreateTaskDto): TaskDto {
    return this.tasksService.create(createTaskDto);
  }
}
