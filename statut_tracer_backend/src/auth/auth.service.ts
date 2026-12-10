import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PlanType } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { AuthenticatedUser } from '../common/types/authenticated-user.type.js';
import { isPrismaUniqueConstraintError } from '../common/utils/prisma-errors.util.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthProfileDto, AuthResponseDto } from './dto/auth-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { JwtPayload } from './strategies/jwt.strategy.js';

const BCRYPT_SALT_ROUNDS = 10;
// Precomputed hash so unknown-email login attempts still execute bcrypt.compare in constant time.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-constant-time-guard', BCRYPT_SALT_ROUNDS);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_SALT_ROUNDS);

    try {
      const { user, tenant } = await this.prisma.$transaction(async (tx) => {
        const createdTenant = await tx.tenant.create({
          data: {
            name: dto.shopName,
            plan: PlanType.FREE,
          },
        });

        const createdUser = await tx.user.create({
          data: {
            tenantId: createdTenant.id,
            email: dto.email,
            passwordHash,
            role: 'OWNER',
          },
        });

        return { user: createdUser, tenant: createdTenant };
      });

      const accessToken = await this.issueAccessToken(user);
      return this.toAuthResponse(accessToken, user, tenant);
    } catch (error: unknown) {
      if (isPrismaUniqueConstraintError(error)) {
        throw new ConflictException('Email already in use');
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { tenant: true },
    });

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.issueAccessToken(user);
    return this.toAuthResponse(accessToken, user, user.tenant);
  }

  async getProfile(authUser: AuthenticatedUser): Promise<AuthProfileDto> {
    const user = await this.prisma.user.findFirst({
      where: {
        id: authUser.userId,
        tenantId: authUser.tenantId,
      },
      include: { tenant: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
      tenant: {
        id: user.tenant.id,
        name: user.tenant.name,
        plan: user.tenant.plan,
      },
    };
  }

  private async issueAccessToken(user: {
    id: string;
    tenantId: string;
    email: string;
    role: string;
  }): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
    };
    return this.jwtService.signAsync(payload);
  }

  private toAuthResponse(
    accessToken: string,
    user: { id: string; email: string; role: string; tenantId: string },
    tenant: { id: string; name: string; plan: PlanType },
  ): AuthResponseDto {
    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
      tenant: {
        id: tenant.id,
        name: tenant.name,
        plan: tenant.plan,
      },
    };
  }
}
