import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { RegisterDto, LoginDto } from './dto';
import { GoogleUser } from './strategies/google.strategy';
import { User, TokenType } from '@prisma/client';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: Omit<User, 'passwordHash'>;
  tokens: TokenPair;
  sessionId: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {}

  async register(dto: RegisterDto): Promise<{ message: string }> {
    const existingUser = await this.usersService.findByEmail(dto.email);
    if (existingUser) {
      throw new ConflictException('משתמש עם אימייל זה כבר קיים');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      emailVerified: false,
    });

    // Create verification token
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        token,
        type: TokenType.EMAIL_VERIFICATION,
        expiresAt,
      },
    });

    // Send verification email
    await this.emailService.sendVerificationEmail(dto.email, token);

    return { message: 'נשלח אימייל אימות לכתובת שהזנת' };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('אימייל או סיסמה שגויים');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('אימייל או סיסמה שגויים');
    }

    if (!user.emailVerified) {
      throw new UnauthorizedException('יש לאמת את כתובת האימייל לפני ההתחברות');
    }

    return this.createSession(user);
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const verificationToken = await this.prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verificationToken) {
      throw new BadRequestException('טוקן לא תקין');
    }

    if (verificationToken.type !== TokenType.EMAIL_VERIFICATION) {
      throw new BadRequestException('טוקן לא תקין');
    }

    if (verificationToken.expiresAt < new Date()) {
      await this.prisma.verificationToken.delete({
        where: { id: verificationToken.id },
      });
      throw new BadRequestException('הטוקן פג תוקף. בקש טוקן חדש');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: verificationToken.userId },
        data: { emailVerified: true },
      }),
      this.prisma.verificationToken.delete({
        where: { id: verificationToken.id },
      }),
    ]);

    return { message: 'האימייל אומת בהצלחה' };
  }

  async resendVerification(email: string): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(email);
    if (!user) {
      // Don't reveal if user exists or not
      return { message: 'אם האימייל קיים במערכת, נשלח אליו קישור אימות' };
    }

    if (user.emailVerified) {
      return { message: 'האימייל כבר אומת' };
    }

    // Delete existing verification tokens
    await this.prisma.verificationToken.deleteMany({
      where: {
        userId: user.id,
        type: TokenType.EMAIL_VERIFICATION,
      },
    });

    // Create new token
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.verificationToken.create({
      data: {
        userId: user.id,
        token,
        type: TokenType.EMAIL_VERIFICATION,
        expiresAt,
      },
    });

    await this.emailService.sendVerificationEmail(email, token);

    return { message: 'אם האימייל קיים במערכת, נשלח אליו קישור אימות' };
  }

  async googleLogin(googleUser: GoogleUser): Promise<AuthResult> {
    let user = await this.usersService.findByGoogleId(googleUser.googleId);

    if (!user) {
      // Check if user exists with same email
      const existingUser = await this.usersService.findByEmail(googleUser.email);

      if (existingUser) {
        // Link Google account to existing user
        user = await this.usersService.update(existingUser.id, {
          googleId: googleUser.googleId,
          emailVerified: true, // Google emails are verified
        });
      } else {
        // Create new user
        user = await this.usersService.create({
          email: googleUser.email,
          googleId: googleUser.googleId,
          emailVerified: true,
        });
      }
    }

    return this.createSession(user);
  }

  async refresh(
    userId: string,
    sessionId: string,
  ): Promise<{ accessToken: string }> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }

    const accessToken = this.generateAccessToken(user);

    return { accessToken };
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.session.delete({
      where: { id: sessionId },
    }).catch(() => {
      // Session might already be deleted
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { userId },
    });
  }

  async getMe(userId: string) {
    const user = await this.usersService.findWithProfile(userId);
    if (!user) {
      throw new UnauthorizedException();
    }

    const { passwordHash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  private async createSession(user: User): Promise<AuthResult> {
    const accessToken = this.generateAccessToken(user);
    const refreshToken = randomBytes(64).toString('hex');

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshToken,
        expiresAt,
      },
    });

    const refreshJwt = this.jwtService.sign(
      { sub: user.id, sessionId: session.id },
      { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' },
    );

    const { passwordHash, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      tokens: {
        accessToken,
        refreshToken: refreshJwt,
      },
      sessionId: session.id,
    };
  }

  private generateAccessToken(user: User): string {
    return this.jwtService.sign(
      { sub: user.id, email: user.email },
      { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' },
    );
  }
}
