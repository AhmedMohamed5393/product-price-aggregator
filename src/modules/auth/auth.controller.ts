import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SuccessClass } from '@shared/classes';
import { AuthenticatedUser } from '@shared/decorators';
import { JwtAuthGuard } from '@shared/guards';
import { AuthService } from './auth.service';
import { LoginDto } from './dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'Login with email/password and get a JWT token' })
  public async login(@Body() body: LoginDto) {
    const data = await this.authService.login(body);
    return new SuccessClass(data, 'Login successful');
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('jwt')
  @ApiOperation({ summary: 'Get current authenticated user payload' })
  public me(@AuthenticatedUser() user: { id: string }) {
    return new SuccessClass(user);
  }
}
