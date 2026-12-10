import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('Public Tracking & Shop Branding (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];
  const createdLogoPaths: string[] = [];
  const runId = Date.now();

  let token: string;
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

    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Initial Shop Name',
        email: `public-e2e-${runId}@example.com`,
        password: 'Password123!',
      })
      .expect(201);

    token = reg.body.accessToken;
    createdTenantIds.push(reg.body.tenant.id);

    const ticketRes = await request(app.getHttpServer())
      .post('/tickets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clientName: 'Youssef Client',
        clientPhone: '0699887766',
        deviceType: 'MacBook Air M2',
        issueDescription: 'Keyboard replacement',
        estimatedPrice: 250,
      })
      .expect(201);

    ticketId = ticketRes.body.id;
    trackingCode = ticketRes.body.trackingCode;

    await request(app.getHttpServer())
      .post(`/tickets/${ticketId}/notes`)
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'Pièce commandée, livraison demain' })
      .expect(201);
  });

  afterAll(async () => {
    for (const filePath of createdLogoPaths) {
      await rm(filePath, { force: true });
    }
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('returns 404 Commande introuvable for unknown tracking code without auth', async () => {
    const res = await request(app.getHttpServer())
      .get('/public/tickets/SRV-99999999')
      .expect(404);

    expect(res.body.message).toBe('Commande introuvable');
  });

  it('returns sanitized TicketPublicDto without auth (case-insensitive lookup)', async () => {
    const res = await request(app.getHttpServer())
      .get(`/public/tickets/${trackingCode.toLowerCase()}`)
      .expect(200);

    expect(res.body.trackingCode).toBe(trackingCode);
    expect(res.body.status).toBe('RECEIVED');
    expect(res.body.estimatedPrice).toBe('250.00');
    expect(res.body.shop).toEqual({
      name: 'Initial Shop Name',
      logoUrl: null,
      whatsappNumber: null,
    });
    expect(res.body.history).toHaveLength(1);
    expect(res.body.notes).toHaveLength(1);
    expect(res.body.clientPhone).toBeUndefined();
  });

  it('updates shop settings + logo via PATCH /tenant/settings and reflects them in public tracking', async () => {
    await request(app.getHttpServer())
      .patch('/tenant/settings')
      .send({ name: 'Unauthorized' })
      .expect(401);

    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const patchRes = await request(app.getHttpServer())
      .patch('/tenant/settings')
      .set('Authorization', `Bearer ${token}`)
      .field('name', 'TechFix Pro')
      .field('whatsappNumber', '+212 600-00-00-00')
      .attach('logo', pngHeader, { filename: 'logo.png', contentType: 'image/png' })
      .expect(200);

    expect(patchRes.body.name).toBe('TechFix Pro');
    expect(patchRes.body.whatsappNumber).toBe('212600000000');
    expect(patchRes.body.logoUrl).toMatch(/^\/uploads\/logos\/.+\.png$/);

    const uploadDir = resolve(app.get(ConfigService).get<string>('UPLOAD_DIR', './uploads'));
    const relativeLogo = (patchRes.body.logoUrl as string).replace(/^\/uploads\//, '');
    createdLogoPaths.push(resolve(uploadDir, relativeLogo));

    const publicRes = await request(app.getHttpServer())
      .get(`/public/tickets/${trackingCode}`)
      .expect(200);

    expect(publicRes.body.shop).toEqual({
      name: 'TechFix Pro',
      logoUrl: patchRes.body.logoUrl,
      whatsappNumber: '212600000000',
    });
  });
});
