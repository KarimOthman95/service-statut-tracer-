import type { PlanType } from '@prisma/client';

export interface TenantSettingsResponseDto {
  id: string;
  name: string;
  logoUrl: string | null;
  whatsappNumber: string | null;
  plan: PlanType;
}

export interface TenantQuotaDto {
  activeTicketsCount: number;
  maxActiveTickets: number | null;
  canCreateTicket: boolean;
}

export interface TenantOverviewDto extends TenantSettingsResponseDto {
  quota: TenantQuotaDto;
}
