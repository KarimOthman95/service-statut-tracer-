import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import express from 'express';

/**
 * Applies shared HTTP pipeline, CORS, static uploads serving, and lifecycle configuration
 * used by both `main.ts` and E2E tests.
 */
export function configureApp(app: INestApplication): INestApplication {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const configService = app.get(ConfigService);
  const uploadDir = resolve(configService.get<string>('UPLOAD_DIR', './uploads'));
  mkdirSync(resolve(uploadDir, 'logos'), { recursive: true });
  app.use('/uploads', express.static(uploadDir));

  app.enableCors();
  app.enableShutdownHooks();
  return app;
}
