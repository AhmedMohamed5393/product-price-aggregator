import { Test } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: jest.Mocked<AuthService>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = moduleRef.get(AuthController);
    authService = moduleRef.get(AuthService);
  });

  it('returns wrapped login response', async () => {
    authService.login.mockResolvedValue({
      accessToken: 'abc',
      tokenType: 'Bearer',
    });

    const result = await controller.login({
      email: 'admin@example.com',
      password: 'admin123',
    });

    expect(result.status).toBe(true);
    expect(result.data).toEqual({ accessToken: 'abc', tokenType: 'Bearer' });
    expect(authService.login).toHaveBeenCalledTimes(1);
  });

  it('returns wrapped current user', () => {
    const result = controller.me({ id: 'u1' });

    expect(result.status).toBe(true);
    expect(result.data).toEqual({ id: 'u1' });
  });
});
