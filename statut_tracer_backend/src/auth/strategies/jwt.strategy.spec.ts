import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service.js';
import { JwtStrategy } from './jwt.strategy.js';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let prismaMock: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    const configMock = {
      getOrThrow: vi.fn().mockReturnValue('test-jwt-secret-key'),
    } as unknown as ConfigService;

    prismaMock = {
      user: {
        findUnique: vi.fn(),
      },
    };

    strategy = new JwtStrategy(configMock, prismaMock as unknown as PrismaService);
  });

  it('returns AuthenticatedUser loaded from database', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      tenantId: 'tenant-1',
      email: 'owner@shop.com',
      role: 'OWNER',
    });

    const user = await strategy.validate({
      sub: 'user-1',
      tenantId: 'tenant-1',
      email: 'owner@shop.com',
      role: 'OWNER',
    });

    expect(user).toEqual({
      userId: 'user-1',
      tenantId: 'tenant-1',
      email: 'owner@shop.com',
      role: 'OWNER',
    });
  });

  it('throws UnauthorizedException when user no longer exists', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    await expect(
      strategy.validate({
        sub: 'deleted-user',
        tenantId: 'tenant-1',
        email: 'owner@shop.com',
        role: 'OWNER',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
