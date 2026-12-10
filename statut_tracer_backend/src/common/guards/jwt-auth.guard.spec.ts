import { type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const mockContext = {
    getHandler: vi.fn(),
    getClass: vi.fn(),
  } as unknown as ExecutionContext;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns true immediately when @Public() metadata is present', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(true),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('delegates to passport AuthGuard when route is not public', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const guard = new JwtAuthGuard(reflector);
    const basePrototype = Object.getPrototypeOf(JwtAuthGuard.prototype) as InstanceType<
      ReturnType<typeof AuthGuard>
    >;
    const superSpy = vi.spyOn(basePrototype, 'canActivate').mockReturnValue(true);

    expect(guard.canActivate(mockContext)).toBe(true);
    expect(superSpy).toHaveBeenCalledWith(mockContext);
  });
});
