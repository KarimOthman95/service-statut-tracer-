import type { PlanType, TicketStatus } from '@prisma/client';

export interface TicketHistoryItemDto {
  id: string;
  status: TicketStatus;
  changedAt: Date;
}

export interface TicketNoteDto {
  id: string;
  content: string;
  createdAt: Date;
}

export interface TicketResponseDto {
  id: string;
  tenantId: string;
  trackingCode: string;
  clientName: string;
  clientPhone: string;
  deviceType: string;
  issueDescription: string;
  estimatedPrice: string;
  status: TicketStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface TicketDetailDto extends TicketResponseDto {
  history: TicketHistoryItemDto[];
  notes: TicketNoteDto[];
}

export interface TicketListMetaDto {
  total: number;
  activeCount: number;
  plan: PlanType;
  maxActiveTickets: number | null;
}

export interface TicketListResponseDto {
  items: TicketResponseDto[];
  meta: TicketListMetaDto;
}
