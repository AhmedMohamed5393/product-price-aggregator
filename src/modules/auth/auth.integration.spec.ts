import { INestApplication, ExecutionContext } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { JwtAuthGuard } from '@shared/guards';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController (integration)', () => {
  let app: INestApplication;
  let canActivateSpy: jest.SpyInstance;
  const authServiceMock = {
    login: jest.fn().mockResolvedValue({
      accessToken: 'jwt-token',
      tokenType: 'Bearer',
    }),
  };

  beforeAll(async () => {
    canActivateSpy = jest
      .spyOn(JwtAuthGuard.prototype, 'canActivate')
      .mockImplementation((context: ExecutionContext) => {
        const req = context.switchToHttp().getRequest();
        req.user = { id: 'local-admin', email: 'admin@example.com' };
        return true as any;
      });

    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    canActivateSpy.mockRestore();
    await app.close();
  });

  it('POST /auth/login returns access token', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'admin123' })
      .expect(201);

    expect(response.body.status).toBe(true);
    expect(response.body.data.accessToken).toBe('jwt-token');
  });

  it('GET /auth/me returns current user', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .expect(200);

    expect(response.body.status).toBe(true);
    expect(response.body.data.id).toBe('local-admin');
  });
});
