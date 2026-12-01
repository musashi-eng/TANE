import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { CORRELATION_ID_HEADER, setupProblemDetails } from './common/problem';

/**
 * アプリケーションのエントリーポイント
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // エラー応答の仕組み（相関ID・入力検証・RFC 9457 Problem Details）
  // 業務エラーは ProblemException で投げる（.kiro/steering/ai-native-design.md 参照）
  setupProblemDetails(app);

  // CORS設定（開発環境用）
  // 相関IDをブラウザ側のコードからも読めるようにする
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:4200',
    credentials: true,
    exposedHeaders: [CORRELATION_ID_HEADER],
  });

  // グローバルプレフィックス（オプション）
  // app.setGlobalPrefix('api');

  // Swagger設定（開発環境でのみ有効化）
  if (process.env.NODE_ENV !== 'production') {
    try {
      const config = new DocumentBuilder()
        .setTitle('Tane API')
        .setDescription('タスク管理アプリケーションのバックエンドAPI')
        .setVersion('1.0')
        .build();

      const document = SwaggerModule.createDocument(app, config);
      SwaggerModule.setup('api', app, document);

      console.log('📚 Swagger UI: http://localhost:3000/api');
    } catch (error) {
      console.error('❌ Swagger initialization failed:', error);
      // アプリケーションは継続
    }
  } else {
    console.log('ℹ️  Swagger is disabled in production environment');
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
}

bootstrap();
