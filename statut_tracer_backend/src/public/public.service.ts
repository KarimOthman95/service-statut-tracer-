import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { TicketPublicDto } from './dto/ticket-public.dto.js';

@Injectable()
export class PublicService {
  constructor(private readonly prisma: PrismaService) {}

  async getTicketByCode(code: string): Promise<TicketPublicDto> {
    const normalizedCode = code.trim().toUpperCase();

    const ticket = await this.prisma.ticket.findUnique({
      where: { trackingCode: normalizedCode },
      select: {
        trackingCode: true,
        status: true,
        deviceType: true,
        issueDescription: true,
        estimatedPrice: true,
        createdAt: true,
        updatedAt: true,
        tenant: {
          select: {
            name: true,
            logoUrl: true,
            whatsappNumber: true,
          },
        },
        history: {
          orderBy: { changedAt: 'asc' },
          select: {
            status: true,
            changedAt: true,
          },
        },
        notes: {
          orderBy: { createdAt: 'asc' },
          select: {
            content: true,
            createdAt: true,
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Commande introuvable');
    }

    return {
      trackingCode: ticket.trackingCode,
      status: ticket.status,
      deviceType: ticket.deviceType,
      issueDescription: ticket.issueDescription,
      estimatedPrice: ticket.estimatedPrice.toFixed(2),
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
      shop: {
        name: ticket.tenant.name,
        logoUrl: ticket.tenant.logoUrl,
        whatsappNumber: ticket.tenant.whatsappNumber,
      },
      history: ticket.history,
      notes: ticket.notes,
    };
  }
}
