import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PlanType, TicketStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../common/types/authenticated-user.type.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { FREE_PLAN_MAX_ACTIVE_TICKETS } from '../tickets/tickets.service.js';
import type {
  TenantOverviewDto,
  TenantSettingsResponseDto,
} from './dto/tenant-response.dto.js';
import type { UpdateTenantSettingsDto } from './dto/update-tenant-settings.dto.js';
import type { UpgradePlanDto } from './dto/upgrade-plan.dto.js';

export const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;

const ALLOWED_LOGO_MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
};

export interface UploadedLogoFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class TenantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async getMe(tenantId: string): Promise<TenantOverviewDto> {
    const [tenant, activeTicketsCount] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: {
          id: true,
          name: true,
          logoUrl: true,
          whatsappNumber: true,
          plan: true,
        },
      }),
      this.prisma.ticket.count({
        where: {
          tenantId,
          status: { not: TicketStatus.ARCHIVED },
        },
      }),
    ]);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return this.toTenantOverviewDto(tenant, activeTicketsCount);
  }

  async upgradeToPro(
    user: AuthenticatedUser,
    _dto?: UpgradePlanDto,
  ): Promise<TenantOverviewDto> {
    if (user.role !== 'OWNER') {
      throw new ForbiddenException('Only shop owners can upgrade the subscription plan');
    }

    const { tenant, activeTicketsCount } = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.tenant.findUnique({
        where: { id: user.tenantId },
        select: {
          id: true,
          name: true,
          logoUrl: true,
          whatsappNumber: true,
          plan: true,
        },
      });

      if (!existing) {
        throw new NotFoundException('Tenant not found');
      }

      const upgraded =
        existing.plan === PlanType.PRO
          ? existing
          : await tx.tenant.update({
              where: { id: user.tenantId },
              data: { plan: PlanType.PRO },
              select: {
                id: true,
                name: true,
                logoUrl: true,
                whatsappNumber: true,
                plan: true,
              },
            });

      const activeCount = await tx.ticket.count({
        where: {
          tenantId: user.tenantId,
          status: { not: TicketStatus.ARCHIVED },
        },
      });

      return { tenant: upgraded, activeTicketsCount: activeCount };
    });

    return this.toTenantOverviewDto(tenant, activeTicketsCount);
  }

  async updateSettings(
    tenantId: string,
    dto: UpdateTenantSettingsDto,
    logoFile?: UploadedLogoFile,
  ): Promise<TenantSettingsResponseDto> {
    const existing = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Tenant not found');
    }

    let logoUrl: string | undefined;
    if (logoFile) {
      logoUrl = await this.saveLogoFile(tenantId, logoFile);
    }

    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.whatsappNumber !== undefined ? { whatsappNumber: dto.whatsappNumber } : {}),
        ...(logoUrl !== undefined ? { logoUrl } : {}),
      },
      select: {
        id: true,
        name: true,
        logoUrl: true,
        whatsappNumber: true,
        plan: true,
      },
    });

    return updated;
  }

  private toTenantOverviewDto(
    tenant: TenantSettingsResponseDto,
    activeTicketsCount: number,
  ): TenantOverviewDto {
    const maxActiveTickets =
      tenant.plan === PlanType.FREE ? FREE_PLAN_MAX_ACTIVE_TICKETS : null;
    const canCreateTicket =
      maxActiveTickets === null || activeTicketsCount < maxActiveTickets;

    return {
      ...tenant,
      quota: {
        activeTicketsCount,
        maxActiveTickets,
        canCreateTicket,
      },
    };
  }

  private async saveLogoFile(tenantId: string, file: UploadedLogoFile): Promise<string> {
    const ext = ALLOWED_LOGO_MIME_TO_EXT[file.mimetype];
    if (!ext) {
      throw new BadRequestException('Unsupported logo format. Allowed: PNG, JPEG, WEBP');
    }
    if (file.size > MAX_LOGO_SIZE_BYTES) {
      throw new BadRequestException('Logo file size must not exceed 2 MB');
    }

    const uploadDir = resolve(this.configService.get<string>('UPLOAD_DIR', './uploads'));
    const logosDir = join(uploadDir, 'logos');
    await mkdir(logosDir, { recursive: true });

    const filename = `${tenantId}-${randomUUID()}${ext}`;
    await writeFile(join(logosDir, filename), file.buffer);

    return `/uploads/logos/${filename}`;
  }
}
