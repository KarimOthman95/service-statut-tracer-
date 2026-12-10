import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { PlanType, Prisma, TicketStatus, type Ticket, type TicketHistory, type TicketNote } from '@prisma/client';
import { isPrismaUniqueConstraintError } from '../common/utils/prisma-errors.util.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateTicketNoteDto } from './dto/create-ticket-note.dto.js';
import type { CreateTicketDto } from './dto/create-ticket.dto.js';
import type { ListTicketsQueryDto } from './dto/list-tickets-query.dto.js';
import type {
  TicketDetailDto,
  TicketListResponseDto,
  TicketNoteDto,
  TicketResponseDto,
} from './dto/ticket-response.dto.js';
import type { UpdateTicketStatusDto } from './dto/update-ticket-status.dto.js';

export const FREE_PLAN_MAX_ACTIVE_TICKETS = 10;
const MAX_TRACKING_CODE_ATTEMPTS = 5;

type TicketWithRelations = Ticket & {
  history: TicketHistory[];
  notes: TicketNote[];
};

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(tenantId: string, dto: CreateTicketDto): Promise<TicketDetailDto> {
    for (let attempt = 0; attempt < MAX_TRACKING_CODE_ATTEMPTS; attempt++) {
      const trackingCode = this.generateTrackingCode();

      try {
        const created = await this.prisma.$transaction(async (tx) => {
          const tenant = await tx.tenant.findUnique({
            where: { id: tenantId },
            select: { plan: true },
          });

          if (!tenant) {
            throw new NotFoundException('Tenant not found');
          }

          const activeCount = await tx.ticket.count({
            where: {
              tenantId,
              status: { not: TicketStatus.ARCHIVED },
            },
          });

          if (tenant.plan === PlanType.FREE && activeCount >= FREE_PLAN_MAX_ACTIVE_TICKETS) {
            throw new ForbiddenException(
              'Limite de 10 tickets actifs atteinte - Passez au plan Pro',
            );
          }

          const ticket = await tx.ticket.create({
            data: {
              tenantId,
              trackingCode,
              clientName: dto.clientName,
              clientPhone: dto.clientPhone,
              deviceType: dto.deviceType,
              issueDescription: dto.issueDescription,
              estimatedPrice: dto.estimatedPrice,
              status: TicketStatus.RECEIVED,
            },
          });

          const initialHistory = await tx.ticketHistory.create({
            data: {
              ticketId: ticket.id,
              status: TicketStatus.RECEIVED,
            },
          });

          return {
            ...ticket,
            history: [initialHistory],
            notes: [] as TicketNote[],
          };
        });

        return this.toTicketDetailDto(created);
      } catch (error: unknown) {
        if (isPrismaUniqueConstraintError(error) && attempt < MAX_TRACKING_CODE_ATTEMPTS - 1) {
          continue;
        }
        if (isPrismaUniqueConstraintError(error)) {
          throw new InternalServerErrorException('Could not generate unique tracking code');
        }
        throw error;
      }
    }

    throw new InternalServerErrorException('Could not generate unique tracking code');
  }

  async findAll(tenantId: string, query: ListTicketsQueryDto): Promise<TicketListResponseDto> {
    const where: Prisma.TicketWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { trackingCode: { contains: query.search } },
              { clientName: { contains: query.search } },
            ],
          }
        : {}),
    };

    const [tenant, activeCount, tickets] = await Promise.all([
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { plan: true },
      }),
      this.prisma.ticket.count({
        where: {
          tenantId,
          status: { not: TicketStatus.ARCHIVED },
        },
      }),
      this.prisma.ticket.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return {
      items: tickets.map((ticket) => this.toTicketResponseDto(ticket)),
      meta: {
        total: tickets.length,
        activeCount,
        plan: tenant.plan,
        maxActiveTickets: tenant.plan === PlanType.FREE ? FREE_PLAN_MAX_ACTIVE_TICKETS : null,
      },
    };
  }

  async findOne(tenantId: string, ticketId: string): Promise<TicketDetailDto> {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id: ticketId, tenantId },
      include: {
        history: { orderBy: { changedAt: 'asc' } },
        notes: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    return this.toTicketDetailDto(ticket);
  }

  async updateStatus(
    tenantId: string,
    ticketId: string,
    dto: UpdateTicketStatusDto,
  ): Promise<TicketDetailDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: { id: ticketId, tenantId },
      });

      if (!ticket) {
        throw new NotFoundException('Ticket not found');
      }

      if (ticket.status === dto.status) {
        throw new BadRequestException('Ticket is already in this status');
      }

      if (ticket.status === TicketStatus.ARCHIVED && dto.status !== TicketStatus.ARCHIVED) {
        const [tenant, activeCount] = await Promise.all([
          tx.tenant.findUnique({
            where: { id: tenantId },
            select: { plan: true },
          }),
          tx.ticket.count({
            where: {
              tenantId,
              status: { not: TicketStatus.ARCHIVED },
            },
          }),
        ]);

        if (tenant?.plan === PlanType.FREE && activeCount >= FREE_PLAN_MAX_ACTIVE_TICKETS) {
          throw new ForbiddenException('Free plan active ticket limit reached');
        }
      }

      await tx.ticket.update({
        where: { id: ticket.id },
        data: { status: dto.status },
      });

      await tx.ticketHistory.create({
        data: {
          ticketId: ticket.id,
          status: dto.status,
        },
      });

      return tx.ticket.findFirstOrThrow({
        where: { id: ticket.id, tenantId },
        include: {
          history: { orderBy: { changedAt: 'asc' } },
          notes: { orderBy: { createdAt: 'asc' } },
        },
      });
    });

    return this.toTicketDetailDto(updated);
  }

  async addNote(
    tenantId: string,
    ticketId: string,
    dto: CreateTicketNoteDto,
  ): Promise<TicketNoteDto> {
    const note = await this.prisma.$transaction(async (tx) => {
      const ticket = await tx.ticket.findFirst({
        where: { id: ticketId, tenantId },
        select: { id: true },
      });

      if (!ticket) {
        throw new NotFoundException('Ticket not found');
      }

      return tx.ticketNote.create({
        data: {
          ticketId: ticket.id,
          content: dto.content,
        },
      });
    });

    return {
      id: note.id,
      content: note.content,
      createdAt: note.createdAt,
    };
  }

  private generateTrackingCode(): string {
    return `SRV-${randomInt(1000, 100000)}`;
  }

  private toTicketResponseDto(ticket: Ticket): TicketResponseDto {
    return {
      id: ticket.id,
      tenantId: ticket.tenantId,
      trackingCode: ticket.trackingCode,
      clientName: ticket.clientName,
      clientPhone: ticket.clientPhone,
      deviceType: ticket.deviceType,
      issueDescription: ticket.issueDescription,
      estimatedPrice: ticket.estimatedPrice.toFixed(2),
      status: ticket.status,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  private toTicketDetailDto(ticket: TicketWithRelations): TicketDetailDto {
    return {
      ...this.toTicketResponseDto(ticket),
      history: ticket.history.map((item) => ({
        id: item.id,
        status: item.status,
        changedAt: item.changedAt,
      })),
      notes: ticket.notes.map((note) => ({
        id: note.id,
        content: note.content,
        createdAt: note.createdAt,
      })),
    };
  }
}
