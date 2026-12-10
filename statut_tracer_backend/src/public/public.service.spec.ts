import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Prisma, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { PublicService } from './public.service.js';

describe('PublicService', () => {
  let service: PublicService;
  let prismaMock: {
    ticket: {
      findUnique: ReturnType<typeof vi.fn>;
    };
  };

  const now = new Date('2026-12-02T19:00:00.000Z');

  beforeEach(async () => {
    prismaMock = {
      ticket: {
        findUnique: vi.fn(),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        PublicService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = moduleRef.get(PublicService);
  });

  it('normalizes code (trim + uppercase) and returns sanitized TicketPublicDto', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue({
      trackingCode: 'SRV-204',
      status: TicketStatus.IN_PROGRESS,
      deviceType: 'iPhone 13',
      issueDescription: 'Écran fissuré',
      estimatedPrice: new Prisma.Decimal('120.00'),
      createdAt: now,
      updatedAt: now,
      tenant: {
        name: 'TechFix Pro',
        logoUrl: '/uploads/logos/logo.png',
        whatsappNumber: '212600000000',
      },
      history: [{ status: TicketStatus.RECEIVED, changedAt: now }],
      notes: [{ content: 'Pièce commandée', createdAt: now }],
    });

    const result = await service.getTicketByCode('  srv-204 ');

    expect(prismaMock.ticket.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { trackingCode: 'SRV-204' },
      }),
    );
    expect(result).toEqual({
      trackingCode: 'SRV-204',
      status: TicketStatus.IN_PROGRESS,
      deviceType: 'iPhone 13',
      issueDescription: 'Écran fissuré',
      estimatedPrice: '120.00',
      createdAt: now,
      updatedAt: now,
      shop: {
        name: 'TechFix Pro',
        logoUrl: '/uploads/logos/logo.png',
        whatsappNumber: '212600000000',
      },
      history: [{ status: TicketStatus.RECEIVED, changedAt: now }],
      notes: [{ content: 'Pièce commandée', createdAt: now }],
    });
    expect((result as unknown as Record<string, unknown>).clientPhone).toBeUndefined();
    expect((result as unknown as Record<string, unknown>).tenantId).toBeUndefined();
  });

  it('throws NotFoundException with "Commande introuvable" when code does not exist', async () => {
    prismaMock.ticket.findUnique.mockResolvedValue(null);

    await expect(service.getTicketByCode('SRV-999999')).rejects.toThrow(
      new NotFoundException('Commande introuvable'),
    );
  });
});
