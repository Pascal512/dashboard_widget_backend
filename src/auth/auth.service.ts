import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleUser } from './strategies/google.strategy';
import { Role } from './enums/role.enum';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private mailService: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) throw new ConflictException('This email is already in use');

    const hashed = await bcrypt.hash(dto.password, 10);

    // Générer un token de vérification
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiry = new Date();
    tokenExpiry.setHours(tokenExpiry.getHours() + 24); // Expire dans 24h

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashed,
        username: dto.username,
        picture: dto.picture,
        authProvider: 'local',
        isConfirmed: false, // Non confirmé par défaut pour les inscriptions locales
        verificationToken,
        tokenExpiry,
      },
    });

    // Envoyer l'email de vérification
    try {
      await this.mailService.sendVerificationEmail(
        user.email,
        verificationToken,
        user.username || 'User',
      );
    } catch (error) {
      console.error('Failed to send verification email:', error);
      // On ne bloque pas l'inscription si l'email échoue
    }

    return {
      statusCode: 201,
      message: 'Registration successful! Please check your email to verify your account.',
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !user.password)
      throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    // Vérifier si l'email est confirmé (seulement pour les inscriptions locales)
    if (user.authProvider === 'local' && !user.isConfirmed) {
      throw new UnauthorizedException('Please verify your email before logging in');
    }

    const access_token = this.signToken(user.id, user.email);
    user.password = "";
    return {
      access_token,
      user,
    };
  }

  async oauthLogin(profile: GoogleUser, provider: string) {
    let user = await this.prisma.user.findUnique({
      where: { email: profile.email },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: profile.email,
          username: profile.username,
          picture: profile.picture,
          authProvider: provider,
          isConfirmed: true,
          oauthConnections: {
            create: {
              provider,
              providerId: profile.id,
              accessToken: profile.accessToken,
              refreshToken: profile.refreshToken,
            },
          },
        },
      });
    }

    const access_token = this.signToken(user.id, user.email);
    user.password = "";
    return {
      access_token,
      user,
      googleProfile: profile,
    };
  }

  async verifyEmail(token: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        verificationToken: token,
        tokenExpiry: {
          gte: new Date(), // Token non expiré
        },
      },
    });

    if (!user) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    // Mettre à jour l'utilisateur
    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isConfirmed: true,
        verificationToken: null,
        tokenExpiry: null,
      },
    });

    // Envoyer un email de bienvenue
    try {
      await this.mailService.sendWelcomeEmail(
        updatedUser.email,
        updatedUser.username || 'User',
      );
    } catch (error) {
      console.error('Failed to send welcome email:', error);
    }

    // Générer un token JWT pour connecter automatiquement l'utilisateur
    const access_token = this.signToken(updatedUser.id, updatedUser.email);
    updatedUser.password = '';

    return {
      message: 'Email verified successfully',
      access_token,
      user: updatedUser,
    };
  }

  private signToken(userId: string, email: string) {
    const payload = { sub: userId, email };
    return this.jwt.sign(payload);
  }
}
