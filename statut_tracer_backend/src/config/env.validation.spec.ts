import { validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const validBase = {
    DATABASE_URL: 'mysql://user:pass@localhost:3306/service_status_tracker',
    JWT_SECRET: 'a-very-secure-secret-key-for-testing',
  };

  it('applies defaults for PORT, JWT_EXPIRES_IN, and UPLOAD_DIR', () => {
    const result = validateEnv(validBase);

    expect(result.PORT).toBe(3000);
    expect(result.JWT_EXPIRES_IN).toBe('7d');
    expect(result.UPLOAD_DIR).toBe('./uploads');
    expect(result.DATABASE_URL).toBe(validBase.DATABASE_URL);
    expect(result.JWT_SECRET).toBe(validBase.JWT_SECRET);
  });

  it('coerces PORT to a number and preserves explicit values', () => {
    const result = validateEnv({
      ...validBase,
      PORT: '4000',
      JWT_EXPIRES_IN: '1d',
      UPLOAD_DIR: './custom-uploads',
    });

    expect(result.PORT).toBe(4000);
    expect(result.JWT_EXPIRES_IN).toBe('1d');
    expect(result.UPLOAD_DIR).toBe('./custom-uploads');
  });

  it('throws when DATABASE_URL or JWT_SECRET is missing', () => {
    expect(() => validateEnv({ JWT_SECRET: 'secret' })).toThrow(/Environment validation failed/);
    expect(() => validateEnv({ DATABASE_URL: validBase.DATABASE_URL })).toThrow(
      /Environment validation failed/,
    );
  });

  it('throws when PORT is out of valid TCP range', () => {
    expect(() => validateEnv({ ...validBase, PORT: '70000' })).toThrow(
      /Environment validation failed/,
    );
  });
});
