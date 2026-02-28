import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

jest.mock('@shared/util', () => ({
  hashPassword: jest.fn(async (password: string) => `hashed-${password}`),
  comparePasswords: jest.fn(async (plain: string, hashed: string) =>
    hashed === `hashed-${plain}`,
  ),
}));

describe('AuthService', () => {
  let service: AuthService;
  let configService: jest.Mocked<ConfigService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(() => {
    configService = {
      get: jest.fn(),
      getOrThrow: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    jwtService = {
      sign: jest.fn().mockReturnValue('token-value'),
    } as unknown as jest.Mocked<JwtService>;

    configService.getOrThrow.mockImplementation((key: string) => {
      if (key === 'AUTH_EMAIL') return 'admin@example.com' as never;
      if (key === 'AUTH_PASSWORD') return 'admin123' as never;
      throw new Error('unexpected key');
    });

    configService.get.mockReturnValue(undefined);

    service = new AuthService(configService, jwtService);
  });

  it('logs in with valid credentials', async () => {
    await service.onModuleInit();

    const result = await service.login({
      email: 'admin@example.com',
      password: 'admin123',
    });

    expect(result.tokenType).toBe('Bearer');
    expect(result.accessToken).toBe('token-value');
    expect(jwtService.sign).toHaveBeenCalledTimes(1);
  });

  it('throws unauthorized on invalid credentials', async () => {
    await service.onModuleInit();

    await expect(
      service.login({
        email: 'admin@example.com',
        password: 'wrong-pass',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
