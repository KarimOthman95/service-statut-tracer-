import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PlanType, TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { MAX_LOGO_SIZE_BYTES, TenantsService } from './tenants.service.js';

describe('TenantsService', () => {
  let service: TenantsService;
  let tempUploadDir: string;
  let prismaMock: {
    $transaction: ReturnType<typeof vi.fn>;
    tenant: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    ticket: {
      count: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    tempUploadDir = await mkdtemp(join(tmpdir(), 'sst-uploads-'));
    prismaMock = {
      $transaction: vi.fn(),
      tenant: {
        findUnique: vi.fn().mockResolvedValue({ id: 'tenant-1' }),
        update: vi.fn(),
      },
      ticket: {
        count: vi.fn().mockResolvedValue(0),
      },
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        TenantsService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: ConfigService,
          useValue: { get: vi.fn().mockReturnValue(tempUploadDir) },
        },
      ],
    }).compile();

    service = moduleRef.get(TenantsService);
  });

  afterEach(async () => {
    await rm(tempUploadDir, { recursive: true, force: true });
  });

  it('updates shop name, whatsappNumber, and saves valid PNG logo', async () => {
    prismaMock.tenant.update.mockImplementation(async ({ data }) => ({
      id: 'tenant-1',
      name: data.name ?? 'Old Shop',
      logoUrl: data.logoUrl ?? null,
      whatsappNumber: data.whatsappNumber ?? null,
      plan: PlanType.FREE,
    }));

    const result = await service.updateSettings(
      'tenant-1',
      { name: 'TechFix Pro', whatsappNumber: '212600000000' },
      { mimetype: 'image/png', size: 128, buffer: Buffer.from('fake-png') },
    );

    expect(result.name).toBe('TechFix Pro');
    expect(result.whatsappNumber).toBe('212600000000');
    expect(result.logoUrl).toMatch(/^\/uploads\/logos\/tenant-1-.*\.png$/);
  });

  it('rejects unsupported logo MIME types and oversized files', async () => {
    await expect(
      service.updateSettings(
        'tenant-1',
        {},
        { mimetype: 'image/svg+xml', size: 100, buffer: Buffer.from('<svg/>') },
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.updateSettings(
        'tenant-1',
        {},
        {
          mimetype: 'image/png',
          size: MAX_LOGO_SIZE_BYTES + 1,
          buffer: Buffer.alloc(10),
        },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when tenant does not exist', async () => {
    prismaMock.tenant.findUnique.mockResolvedValue(null);

    await expect(
      service.updateSettings('missing-tenant', { name: 'TechFix' }),
    ).rejects.toThrow(NotFoundException);
  });

  describe('getMe', () => {
    it('returns FREE plan quota excluding ARCHIVED tickets', async () => {
      prismaMock.tenant.findUnique.mockResolvedValue({
        id: 'tenant-1',
        name: 'Atelier Central',
        logoUrl: null,
        whatsappNumber: '212600000000',
        plan: PlanType.FREE,
      });
      prismaMock.ticket.count.mockResolvedValue(7);

      const res = await service.getMe('tenant-1');

      expect(prismaMock.ticket.count).toHaveBeenCalledWith({
        where: { tenantId: 'tenant-1', status: { not: TicketStatus.ARCHIVED } },
      });
      expect(res.quota).toEqual({
        activeTicketsCount: 7,
        maxActiveTickets: 10,
        canCreateTicket: true,
      });
    });

    it('reports canCreateTicket false when FREE plan reaches 10 active tickets', async () => {
      prismaMock.tenant.findUnique.mockResolvedValue({
        id: 'tenant-1',
        name: 'Atelier Central',
        logoUrl: null,
        whatsappNumber: null,
        plan: PlanType.FREE,
      });
      prismaMock.ticket.count.mockResolvedValue(10);

      const res = await service.getMe('tenant-1');
      expect(res.quota.canCreateTicket).toBe(false);
    });
  });

  describe('upgradeToPro', () => {
    const ownerUser = {
      userId: 'user-1',
      tenantId: 'tenant-1',
      email: 'owner@shop.com',
      role: 'OWNER',
    };

    it('upgrades FREE tenant to PRO and removes active ticket cap', async () => {
      const txMock = {
        tenant: {
          findUnique: vi.fn().mockResolvedValue({
            id: 'tenant-1',
            name: 'Atelier Central',
            logoUrl: null,
            whatsappNumber: null,
            plan: PlanType.FREE,
          }),
          update: vi.fn().mockResolvedValue({
            id: 'tenant-1',
            name: 'Atelier Central',
            logoUrl: null,
            whatsappNumber: null,
            plan: PlanType.PRO,
          }),
        },
        ticket: { count: vi.fn().mockResolvedValue(10) },
      };

      prismaMock.$transaction.mockImplementation(async (cb) => cb(txMock));

      const res = await service.upgradeToPro(ownerUser, { paymentMethod: 'card' });

      expect(res.plan).toBe(PlanType.PRO);
      expect(res.quota).toEqual({
        activeTicketsCount: 10,
        maxActiveTickets: null,
        canCreateTicket: true,
      });
    });

    it('rejects non-OWNER users with ForbiddenException', async () => {
      await expect(
        service.upgradeToPro({ ...ownerUser, role: 'TECHNICIAN' }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
