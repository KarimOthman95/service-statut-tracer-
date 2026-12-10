import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { PlanType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let authService: AuthService;
  let prismaMock: {
    $transaction: ReturnType<typeof vi.fn>;
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
    };
  };
  let jwtServiceMock: {
    signAsync: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    prismaMock = {
      $transaction: vi.fn(),
      user: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
      },
    };
    jwtServiceMock = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtServiceMock },
      ],
    }).compile();

    authService = moduleRef.get(AuthService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('register', () => {
    it('creates tenant (FREE) and owner user inside a transaction with hashed password', async () => {
      const txMock = {
        tenant: {
          create: vi.fn().mockResolvedValue({
            id: 'tenant-1',
            name: 'Atelier Central',
            plan: PlanType.FREE,
          }),
        },
        user: {
          create: vi.fn().mockImplementation(async ({ data }) => ({
            id: 'user-1',
            tenantId: data.tenantId,
            email: data.email,
            passwordHash: data.passwordHash,
            role: data.role,
          })),
        },
      };

      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      const result = await authService.register({
        shopName: 'Atelier Central',
        email: 'owner@shop.com',
        password: 'Password123!',
      });

      expect(txMock.tenant.create).toHaveBeenCalledWith({
        data: { name: 'Atelier Central', plan: PlanType.FREE },
      });

      const userCreateArg = txMock.user.create.mock.calls[0][0] as {
        data: { passwordHash: string; email: string; role: string; tenantId: string };
      };
      expect(userCreateArg.data.passwordHash).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', userCreateArg.data.passwordHash)).toBe(true);
      expect(userCreateArg.data.role).toBe('OWNER');

      expect(jwtServiceMock.signAsync).toHaveBeenCalledWith({
        sub: 'user-1',
        tenantId: 'tenant-1',
        email: 'owner@shop.com',
        role: 'OWNER',
      });

      expect(result).toEqual({
        accessToken: 'signed-jwt-token',
        user: {
          id: 'user-1',
          email: 'owner@shop.com',
          role: 'OWNER',
          tenantId: 'tenant-1',
        },
        tenant: {
          id: 'tenant-1',
          name: 'Atelier Central',
          plan: PlanType.FREE,
        },
      });
      expect((result.user as unknown as Record<string, unknown>).passwordHash).toBeUndefined();
    });

    it('throws ConflictException when email already exists (P2002)', async () => {
      prismaMock.$transaction.mockRejectedValue({ code: 'P2002' });

      await expect(
        authService.register({
          shopName: 'Atelier Central',
          email: 'owner@shop.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns accessToken, user, and tenant when credentials are valid', async () => {
      const passwordHash = await bcrypt.hash('Password123!', 10);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        tenantId: 'tenant-1',
        email: 'owner@shop.com',
        passwordHash,
        role: 'OWNER',
        tenant: {
          id: 'tenant-1',
          name: 'Atelier Central',
          plan: PlanType.FREE,
        },
      });

      const result = await authService.login({
        email: 'owner@shop.com',
        password: 'Password123!',
      });

      expect(result.accessToken).toBe('signed-jwt-token');
      expect(result.user.tenantId).toBe('tenant-1');
      expect(result.tenant.name).toBe('Atelier Central');
    });

    it('runs constant-time bcrypt compare and throws UnauthorizedException when email is unknown', async () => {
      const compareSpy = vi.spyOn(bcrypt, 'compare');
      prismaMock.user.findUnique.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'missing@shop.com',
          password: 'Password123!',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(compareSpy).toHaveBeenCalledTimes(1);
    });

    it('throws UnauthorizedException when password does not match', async () => {
      const passwordHash = await bcrypt.hash('Password123!', 10);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        tenantId: 'tenant-1',
        email: 'owner@shop.com',
        passwordHash,
        role: 'OWNER',
        tenant: { id: 'tenant-1', name: 'Atelier Central', plan: PlanType.FREE },
      });

      await expect(
        authService.login({
          email: 'owner@shop.com',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getProfile', () => {
    it('scopes lookup by userId and tenantId and returns sanitized profile', async () => {
      prismaMock.user.findFirst.mockResolvedValue({
        id: 'user-1',
        tenantId: 'tenant-1',
        email: 'owner@shop.com',
        role: 'OWNER',
        tenant: { id: 'tenant-1', name: 'Atelier Central', plan: PlanType.FREE },
      });

      const profile = await authService.getProfile({
        userId: 'user-1',
        tenantId: 'tenant-1',
        email: 'owner@shop.com',
        role: 'OWNER',
      });

      expect(prismaMock.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-1', tenantId: 'tenant-1' },
        include: { tenant: true },
      });
      expect(profile).toEqual({
        user: {
          id: 'user-1',
          email: 'owner@shop.com',
          role: 'OWNER',
          tenantId: 'tenant-1',
        },
        tenant: {
          id: 'tenant-1',
          name: 'Atelier Central',
          plan: PlanType.FREE,
        },
      });
    });

    it('throws UnauthorizedException when user record is missing', async () => {
      prismaMock.user.findFirst.mockResolvedValue(null);

      await expect(
        authService.getProfile({
          userId: 'user-1',
          tenantId: 'tenant-1',
          email: 'owner@shop.com',
          role: 'OWNER',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
