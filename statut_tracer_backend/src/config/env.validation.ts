import 'reflect-metadata';
import { plainToInstance, Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, Max, Min, validateSync } from 'class-validator';

export class EnvironmentVariables {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  JWT_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_EXPIRES_IN: string = '7d';

  @IsString()
  @IsNotEmpty()
  UPLOAD_DIR: string = './uploads';
}

export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
  const withDefaults: Record<string, unknown> = {
    PORT: config.PORT ?? 3000,
    JWT_EXPIRES_IN: config.JWT_EXPIRES_IN ?? '7d',
    UPLOAD_DIR: config.UPLOAD_DIR ?? './uploads',
    ...config,
  };

  // Treat empty strings for defaulted vars as unset
  if (withDefaults.PORT === '') withDefaults.PORT = 3000;
  if (withDefaults.JWT_EXPIRES_IN === '') withDefaults.JWT_EXPIRES_IN = '7d';
  if (withDefaults.UPLOAD_DIR === '') withDefaults.UPLOAD_DIR = './uploads';

  const validatedConfig = plainToInstance(EnvironmentVariables, withDefaults, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const details = errors
      .map((err) => Object.values(err.constraints ?? {}).join(', '))
      .filter(Boolean)
      .join('; ');
    throw new Error(`Environment validation failed: ${details}`);
  }

  return validatedConfig;
}
