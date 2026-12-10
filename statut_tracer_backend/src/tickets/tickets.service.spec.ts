import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PlanType, Prisma, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { FREE_PLAN_MAX_ACTIVE_TICKETS, TicketsService } from './tickets.service.js';

describe('TicketsService', () => {
  let service: TicketsService;
  let prismaMock: {
    $transaction: ReturnType<typeof vi.fn>;
    tenant: { findUnique: ReturnType<typeof vi.fn> };
    ticket: {
      count: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
    };
  };

  const now = new Date('2026-12-02T19:00:00.000Z');
  const makeTicket = (overrides: Record<string, unknown> = {}) => ({
    id: 'ticket-1',
    tenantId: 'tenant-1',
    trackingCode: 'SRV-2045',
    clientName: 'Alice Martin',
    clientPhone: '0600000000',
    deviceType: 'iPhone 13',
    issueDescription: 'Cracked screen',
    estimatedPrice: new Prisma.Decimal('120.00'),
    status: TicketStatus.RECEIVED,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });

  beforeEach(async () => {
    prismaMock = {
      $transaction: vi.fn(),
      tenant: { findUnique: vi.fn() },
      ticket: {
        count: vi.fn(),
        findMany: vi.fn(),
        findFirst: vi.fn(),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get(TicketsService);
  });

  describe('create', () => {
    const createDto = {
      clientName: 'Alice Martin',
      clientPhone: '0600000000',
      deviceType: 'iPhone 13',
      issueDescription: 'Cracked screen',
      estimatedPrice: 120,
    };

    it('forces status RECEIVED, generates SRV-* code, and writes initial TicketHistory atomically', async () => {
      const txMock = {
        tenant: { findUnique: vi.fn().mockResolvedValue({ plan: PlanType.FREE }) },
        ticket: {
          count: vi.fn().mockResolvedValue(2),
          create: vi.fn().mockImplementation(async ({ data }) =>
            makeTicket({ trackingCode: data.trackingCode, status: data.status }),
          ),
        },
        ticketHistory: {
          create: vi.fn().mockResolvedValue({
            id: 'hist-1',
            ticketId: 'ticket-1',
            status: TicketStatus.RECEIVED,
            changedAt: now,
          }),
        },
      };

      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      const result = await service.create('tenant-1', createDto);

      expect(result.status).toBe(TicketStatus.RECEIVED);
      expect(result.trackingCode).toMatch(/^SRV-\d+$/);
      expect(result.estimatedPrice).toBe('120.00');
      expect(result.history).toHaveLength(1);
      expect(result.history[0].status).toBe(TicketStatus.RECEIVED);
      expect(txMock.ticketHistory.create).toHaveBeenCalledWith({
        data: { ticketId: 'ticket-1', status: TicketStatus.RECEIVED },
      });
    });

    it('retries code generation when P2002 unique constraint occurs on trackingCode', async () => {
      const txMock = {
        tenant: { findUnique: vi.fn().mockResolvedValue({ plan: PlanType.FREE }) },
        ticket: {
          count: vi.fn().mockResolvedValue(0),
          create: vi.fn().mockResolvedValue(makeTicket({ trackingCode: 'SRV-9999' })),
        },
        ticketHistory: {
          create: vi.fn().mockResolvedValue({
            id: 'hist-1',
            ticketId: 'ticket-1',
            status: TicketStatus.RECEIVED,
            changedAt: now,
          }),
        },
      };

      prismaMock.$transaction
        .mockRejectedValueOnce({ code: 'P2002' })
        .mockImplementationOnce(async (cb) => cb(txMock));

      const result = await service.create('tenant-1', createDto);

      expect(prismaMock.$transaction).toHaveBeenCalledTimes(2);
      expect(result.trackingCode).toBe('SRV-9999');
    });

    it('throws ForbiddenException when FREE tenant has reached 10 active tickets', async () => {
      const txMock = {
        tenant: { findUnique: vi.fn().mockResolvedValue({ plan: PlanType.FREE }) },
        ticket: { count: vi.fn().mockResolvedValue(FREE_PLAN_MAX_ACTIVE_TICKETS) },
      };

      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      await expect(service.create('tenant-1', createDto)).rejects.toThrow(ForbiddenException);
    });

    it('allows PRO tenant to create more than 10 active tickets', async () => {
      const txMock = {
        tenant: { findUnique: vi.fn().mockResolvedValue({ plan: PlanType.PRO }) },
        ticket: {
          count: vi.fn().mockResolvedValue(25),
          create: vi.fn().mockResolvedValue(makeTicket()),
        },
        ticketHistory: {
          create: vi.fn().mockResolvedValue({
            id: 'hist-1',
            ticketId: 'ticket-1',
            status: TicketStatus.RECEIVED,
            changedAt: now,
          }),
        },
      };

      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      const result = await service.create('tenant-1', createDto);
      expect(result.id).toBe('ticket-1');
    });
  });

  describe('findAll', () => {
    it('filters by tenantId, search, and status and returns quota metadata', async () => {
      prismaMock.tenant.findUnique.mockResolvedValue({ plan: PlanType.FREE });
      prismaMock.ticket.count.mockResolvedValue(4);
      prismaMock.ticket.findMany.mockResolvedValue([makeTicket()]);

      const res = await service.findAll('tenant-1', {
        search: 'Alice',
        status: TicketStatus.RECEIVED,
      });

      expect(prismaMock.ticket.findMany).toHaveBeenCalledWith({
        where: {
          tenantId: 'tenant-1',
          status: TicketStatus.RECEIVED,
          OR: [
            { trackingCode: { contains: 'Alice' } },
            { clientName: { contains: 'Alice' } },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(res.items).toHaveLength(1);
      expect(res.meta).toEqual({
        total: 1,
        activeCount: 4,
        plan: PlanType.FREE,
        maxActiveTickets: 10,
      });
    });
  });

  describe('findOne', () => {
    it('throws NotFoundException when ticket is missing or belongs to another tenant', async () => {
      prismaMock.ticket.findFirst.mockResolvedValue(null);

      await expect(service.findOne('tenant-2', 'ticket-1')).rejects.toThrow(NotFoundException);
      expect(prismaMock.ticket.findFirst).toHaveBeenCalledWith({
        where: { id: 'ticket-1', tenantId: 'tenant-2' },
        include: {
          history: { orderBy: { changedAt: 'asc' } },
          notes: { orderBy: { createdAt: 'asc' } },
        },
      });
    });
  });

  describe('updateStatus', () => {
    it('updates status and appends TicketHistory atomically', async () => {
      const txMock = {
        ticket: {
          findFirst: vi.fn().mockResolvedValue(makeTicket({ status: TicketStatus.RECEIVED })),
          update: vi.fn().mockResolvedValue(makeTicket({ status: TicketStatus.IN_PROGRESS })),
          findFirstOrThrow: vi.fn().mockResolvedValue({
            ...makeTicket({ status: TicketStatus.IN_PROGRESS }),
            history: [
              { id: 'h1', ticketId: 'ticket-1', status: TicketStatus.RECEIVED, changedAt: now },
              { id: 'h2', ticketId: 'ticket-1', status: TicketStatus.IN_PROGRESS, changedAt: now },
            ],
            notes: [],
          }),
        },
        ticketHistory: {
          create: vi.fn().mockResolvedValue({
            id: 'h2',
            ticketId: 'ticket-1',
            status: TicketStatus.IN_PROGRESS,
            changedAt: now,
          }),
        },
      };

      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      const result = await service.updateStatus('tenant-1', 'ticket-1', {
        status: TicketStatus.IN_PROGRESS,
      });

      expect(result.status).toBe(TicketStatus.IN_PROGRESS);
      expect(result.history).toHaveLength(2);
      expect(txMock.ticketHistory.create).toHaveBeenCalledWith({
        data: { ticketId: 'ticket-1', status: TicketStatus.IN_PROGRESS },
      });
    });

    it('rejects redundant or archived status transitions with BadRequestException', async () => {
      const txSame = {
        ticket: {
          findFirst: vi.fn().mockResolvedValue(makeTicket({ status: TicketStatus.READY })),
        },
      };
      prismaMock.$transaction.mockImplementationOnce(async (cb) => cb(txSame));

      await expect(
        service.updateStatus('tenant-1', 'ticket-1', { status: TicketStatus.READY }),
      ).rejects.toThrow(BadRequestException);

      const txArchived = {
        ticket: {
          findFirst: vi.fn().mockResolvedValue(makeTicket({ status: TicketStatus.ARCHIVED })),
        },
      };
      prismaMock.$transaction.mockImplementationOnce(async (cb) => cb(txArchived));

      await expect(
        service.updateStatus('tenant-1', 'ticket-1', { status: TicketStatus.READY }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when ticket does not belong to caller tenant', async () => {
      const txMock = {
        ticket: { findFirst: vi.fn().mockResolvedValue(null) },
      };
      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      await expect(
        service.updateStatus('tenant-2', 'ticket-1', { status: TicketStatus.IN_PROGRESS }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('addNote', () => {
    it('creates a note when ticket belongs to tenant and rejects cross-tenant access', async () => {
      const txValid = {
        ticket: { findFirst: vi.fn().mockResolvedValue({ id: 'ticket-1' }) },
        ticketNote: {
          create: vi.fn().mockResolvedValue({
            id: 'note-1',
            ticketId: 'ticket-1',
            content: 'Part ordered',
            createdAt: now,
          }),
        },
      };
      prismaMock.$transaction.mockImplementationOnce(async (cb) => cb(txValid));

      const note = await service.addNote('tenant-1', 'ticket-1', { content: 'Part ordered' });
      expect(note).toEqual({ id: 'note-1', content: 'Part ordered', createdAt: now });

      const txCrossTenant = {
        ticket: { findFirst: vi.fn().mockResolvedValue(null) },
      };
      prismaMock.$transaction.mockImplementationOnce(async (cb) => cb(txCrossTenant));

      await expect(
        service.addNote('tenant-2', 'ticket-1', { content: 'Part ordered' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
