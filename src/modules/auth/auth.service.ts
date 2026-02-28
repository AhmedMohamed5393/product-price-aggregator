import {
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { comparePasswords, hashPassword } from '@shared/util';
import { AuthUserPayloadInterface } from '@shared/interfaces';
import { LoginDto } from './dto';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);
  private authEmail: string;
  private authPasswordHash: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {}

  async onModuleInit() {
    this.authEmail =
      this.configService.getOrThrow<string>('AUTH_EMAIL')?.toLowerCase()
      ?? 'admin@example.com';

    const configuredHash = this.configService.get<string>('AUTH_PASSWORD_HASH');
    const configuredPassword = this.configService.getOrThrow<string>('AUTH_PASSWORD')
      ?? 'admin123';

    this.authPasswordHash = configuredHash
      ?? (await hashPassword(configuredPassword));

    if (!configuredHash) {
      this.logger.warn(
        'AUTH_PASSWORD_HASH is not set; using runtime-generated hash from AUTH_PASSWORD.',
      );
    }
  }

  public async login(input: LoginDto) {
    const isValid = await this.validateCredentials(input.email, input.password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: AuthUserPayloadInterface = {
      sub: 'local-admin',
      email: input.email.toLowerCase(),
    };

    return {
      accessToken: this.jwtService.sign(payload),
      tokenType: 'Bearer',
    };
  }

  private async validateCredentials(email: string, password: string) {
    if (email.toLowerCase() !== this.authEmail) {
      return false;
    }

    return comparePasswords(password, this.authPasswordHash);
  }
}
