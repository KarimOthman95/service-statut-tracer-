import { type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('Tickets & Tracking (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];
  const runId = Date.now();

  let shopAToken: string;
  let shopBToken: string;
  let ticketId: string;
  let trackingCode: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const regA = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Tickets Shop A',
        email: `tickets-a-${runId}@example.com`,
        password: 'Password123!',
      })
      .expect(201);
    shopAToken = regA.body.accessToken;
    createdTenantIds.push(regA.body.tenant.id);

    const regB = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Tickets Shop B',
        email: `tickets-b-${runId}@example.com`,
        password: 'Password123!',
      })
      .expect(201);
    shopBToken = regB.body.accessToken;
    createdTenantIds.push(regB.body.tenant.id);
  });

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer()).get('/tickets').expect(401);
    await request(app.getHttpServer()).post('/tickets').send({}).expect(401);
  });

  it('creates a ticket (201) with SRV-* code and initial RECEIVED history, then lists/searches it (200)', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${shopAToken}`)
      .send({
        clientName: 'Karim Client',
        clientPhone: '0612345678',
        deviceType: 'Samsung S23',
        issueDescription: 'Battery replacement needed',
        estimatedPrice: 85.5,
      })
      .expect(201);

    expect(createRes.body.status).toBe('RECEIVED');
    expect(createRes.body.trackingCode).toMatch(/^SRV-\d+$/);
    expect(createRes.body.estimatedPrice).toBe('85.50');
    expect(createRes.body.history).toHaveLength(1);
    expect(createRes.body.history[0].status).toBe('RECEIVED');

    ticketId = createRes.body.id;
    trackingCode = createRes.body.trackingCode;

    const listRes = await request(app.getHttpServer())
      .get(`/tickets?search=${encodeURIComponent(trackingCode)}&status=RECEIVED`)
      .set('Authorization', `Bearer ${shopAToken}`)
      .expect(200);

    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.items[0].id).toBe(ticketId);
    expect(listRes.body.meta).toMatchObject({
      total: 1,
      activeCount: 1,
      plan: 'FREE',
      maxActiveTickets: 10,
    });
  });

  it('enforces multi-tenant isolation: Shop B receives 404 on Shop A ticket routes', async () => {
    await request(app.getHttpServer())
      .get(`/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${shopBToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${shopBToken}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(404);

    await request(app.getHttpServer())
      .post(`/tickets/${ticketId}/notes`)
      .set('Authorization', `Bearer ${shopBToken}`)
      .send({ content: 'Unauthorized note' })
      .expect(404);
  });

  it('updates status RECEIVED -> IN_PROGRESS -> READY with 3 ordered history rows and adds public notes', async () => {
    await request(app.getHttpServer())
      .patch(`/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${shopAToken}`)
      .send({ status: 'IN_PROGRESS' })
      .expect(200);

    const readyRes = await request(app.getHttpServer())
      .patch(`/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${shopAToken}`)
      .send({ status: 'READY' })
      .expect(200);

    expect(readyRes.body.status).toBe('READY');
    expect(readyRes.body.history.map((h: { status: string }) => h.status)).toEqual([
      'RECEIVED',
      'IN_PROGRESS',
      'READY',
    ]);

    // Redundant transition -> 400
    await request(app.getHttpServer())
      .patch(`/tickets/${ticketId}/status`)
      .set('Authorization', `Bearer ${shopAToken}`)
      .send({ status: 'READY' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/tickets/${ticketId}/notes`)
      .set('Authorization', `Bearer ${shopAToken}`)
      .send({ content: 'Batterie remplacée avec succès' })
      .expect(201);

    const detailRes = await request(app.getHttpServer())
      .get(`/tickets/${ticketId}`)
      .set('Authorization', `Bearer ${shopAToken}`)
      .expect(200);

    expect(detailRes.body.notes).toHaveLength(1);
    expect(detailRes.body.notes[0].content).toBe('Batterie remplacée avec succès');
  });
});
