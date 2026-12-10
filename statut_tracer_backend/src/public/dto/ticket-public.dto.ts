import type { TicketStatus } from '@prisma/client';

export interface PublicShopDto {
  name: string;
  logoUrl: string | null;
  whatsappNumber: string | null;
}

export interface PublicHistoryItemDto {
  status: TicketStatus;
  changedAt: Date;
}

export interface PublicNoteDto {
  content: string;
  createdAt: Date;
}

export interface TicketPublicDto {
  trackingCode: string;
  status: TicketStatus;
  deviceType: string;
  issueDescription: string;
  estimatedPrice: string;
  createdAt: Date;
  updatedAt: Date;
  shop: PublicShopDto;
  history: PublicHistoryItemDto[];
  notes: PublicNoteDto[];
}
