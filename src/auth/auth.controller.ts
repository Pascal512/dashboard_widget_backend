import { Controller, Post, Body, Get, UseGuards, Req, Res, Query } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from '@nestjs/passport';
import { GoogleUser } from './strategies/google.strategy';
import type { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get('google')
  @UseGuards(AuthGuard('google'))
  async googleAuth() {
    return { msg: 'Redirecting to Google...' };
  }

  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleAuthRedirect(@Req() req: Request, @Res() res: Response) {
    const user = req.user as GoogleUser;
    const result = await this.authService.oauthLogin(user, 'google');
    
    // Rediriger vers le frontend avec le token et les données utilisateur
    const frontendUrl = process.env.VITE_FRONTEND_URL || 'http://localhost:5173';
    const userData = encodeURIComponent(JSON.stringify(result.user));
    
    res.redirect(
      `${frontendUrl}/auth/google/callback?token=${result.access_token}&user=${userData}`
    );
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    try {
      const result = await this.authService.verifyEmail(token);
      
      // Rediriger vers le frontend avec le token et les données utilisateur
      const frontendUrl = process.env.VITE_FRONTEND_URL || 'http://localhost:5173';
      const userData = encodeURIComponent(JSON.stringify(result.user));
      
      res.redirect(
        `${frontendUrl}/verify-email?success=true&token=${result.access_token}&user=${userData}`
      );
    } catch (error) {
      const frontendUrl = process.env.VITE_FRONTEND_URL || 'http://localhost:5173';
      res.redirect(`${frontendUrl}/verify-email?success=false&error=${encodeURIComponent(error.message)}`);
    }
  }
}
