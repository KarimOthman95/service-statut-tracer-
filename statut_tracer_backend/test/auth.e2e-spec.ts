import { type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { type App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('Auth & Multi-Tenant Isolation (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];
  const runId = Date.now();
  const shop1Email = `e2e-shop1-${runId}@example.com`;
  const shop2Email = `e2e-shop2-${runId}@example.com`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('allows public liveness check without JWT', async () => {
    await request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect({
        status: 'ok',
        service: 'service-status-tracker-backend',
      });
  });

  it('rejects invalid registration payloads with 400 Bad Request', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'A',
        email: 'not-an-email',
        password: 'short',
        extraField: 'should-be-rejected',
      })
      .expect(400);
  });

  it('registers Shop 1 and Shop 2 with isolated tenants (201) and rejects duplicate email (409)', async () => {
    const res1 = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Atelier Alpha',
        email: `  ${shop1Email.toUpperCase()}  `,
        password: 'Password123!',
      })
      .expect(201);

    expect(res1.body.accessToken).toEqual(expect.any(String));
    expect(res1.body.user.email).toBe(shop1Email);
    expect(res1.body.user.role).toBe('OWNER');
    expect(res1.body.user.passwordHash).toBeUndefined();
    expect(res1.body.tenant).toMatchObject({
      name: 'Atelier Alpha',
      plan: 'FREE',
    });
    createdTenantIds.push(res1.body.tenant.id);

    // Duplicate email -> 409 Conflict
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Atelier Duplicate',
        email: shop1Email,
        password: 'Password123!',
      })
      .expect(409);

    // Second isolated tenant
    const res2 = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        shopName: 'Atelier Beta',
        email: shop2Email,
        password: 'Password123!',
      })
      .expect(201);

    createdTenantIds.push(res2.body.tenant.id);
    expect(res2.body.tenant.id).not.toBe(res1.body.tenant.id);
  });

  it('logs in with valid credentials (200) and rejects invalid credentials (401)', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: shop1Email,
        password: 'Password123!',
      })
      .expect(200);

    expect(loginRes.body.accessToken).toEqual(expect.any(String));
    expect(loginRes.body.user.email).toBe(shop1Email);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: shop1Email,
        password: 'WrongPassword!',
      })
      .expect(401);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: `nonexistent-${runId}@example.com`,
        password: 'Password123!',
      })
      .expect(401);
  });

  it('protects GET /auth/me (401 without valid JWT) and returns isolated tenant context per token', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .expect(401);

    const login1 = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: shop1Email, password: 'Password123!' })
      .expect(200);

    const login2 = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: shop2Email, password: 'Password123!' })
      .expect(200);

    const me1 = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login1.body.accessToken}`)
      .expect(200);

    const me2 = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login2.body.accessToken}`)
      .expect(200);

    expect(me1.body.tenant.name).toBe('Atelier Alpha');
    expect(me2.body.tenant.name).toBe('Atelier Beta');
    expect(me1.body.user.tenantId).not.toBe(me2.body.user.tenantId);
  });
});
