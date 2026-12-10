import { type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('SaaS Plans & Quotas (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];
  const runId = Date.now();
  let token: string;
  let firstTicketId: string;

  const ticketPayload = (idx: number) => ({
    clientName: `Customer ${idx}`,
    clientPhone: '0612345678',
    deviceType: 'iPhone 14',
    issueDescription: `Repair item #${idx}`,
    estimatedPrice: 99,
  });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Quota Shop',
        email: `quota-e2e-${runId}@example.com`,
        password: 'Password123!',
      })
      .expect(201);

    token = reg.body.accessToken;
    createdTenantIds.push(reg.body.tenant.id);
  });

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('enforces 10 active tickets on FREE plan (403 on 11th), frees slot on archive, and lifts limit on PRO upgrade', async () => {
    // Create 10 active tickets on FREE plan
    for (let i = 1; i <= 10; i++) {
      const res = await request(app.getHttpServer())
        .post('/tickets')
        .set('Authorization', `Bearer ${token}`)
        .send(ticketPayload(i))
        .expect(201);

      if (i === 1) {
        firstTicketId = res.body.id;
      }
    }

    const meAtLimit = await request(app.getHttpServer())
      .get('/tenant/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(meAtLimit.body.plan).toBe('FREE');
    expect(meAtLimit.body.quota).toEqual({
      activeTicketsCount: 10,
      maxActiveTickets: 10,
      canCreateTicket: false,
    });

    // 11th active ticket -> 403 Forbidden
    const blockedRes = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${token}`)
      .send(ticketPayload(11))
      .expect(403);

    expect(blockedRes.body.message).toContain('Limite de 10 tickets actifs');

    // Archive 1 ticket -> frees 1 slot -> 201 Created
    await request(app.getHttpServer())
      .patch(`/tickets/${firstTicketId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ARCHIVED' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${token}`)
      .send(ticketPayload(11))
      .expect(201);

    // Back at 10 active -> upgrade to PRO (200) -> 11th active succeeds (201)
    const upgradeRes = await request(app.getHttpServer())
      .post('/tenant/upgrade')
      .set('Authorization', `Bearer ${token}`)
      .send({ paymentMethod: 'simulated-card' })
      .expect(200);

    expect(upgradeRes.body.plan).toBe('PRO');
    expect(upgradeRes.body.quota).toEqual({
      activeTicketsCount: 10,
      maxActiveTickets: null,
      canCreateTicket: true,
    });

    await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${token}`)
      .send(ticketPayload(12))
      .expect(201);
  });
});
