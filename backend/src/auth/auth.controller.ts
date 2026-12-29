import { Body, Controller, Get, Post, Request, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LocalAuthGuard } from './guards/local-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  login(@Body() _body: LoginDto, @Request() req: { user: Parameters<AuthService['login']>[0] }) {
    return this.auth.login(req.user);
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(
    @Request()
    req: {
      user: {
        id: string;
        email: string;
        displayName: string;
        role: string;
      };
    },
  ) {
    return { user: req.user };
  }
}