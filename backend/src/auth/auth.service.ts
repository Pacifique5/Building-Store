import { Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { PrismaService } from '../prisma/prisma.service';

const scrypt = promisify(scryptCallback);
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

type TokenPayload = {
  sub: string;
  username: string;
  exp: number;
};

@Injectable()
export class AuthService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    const username = process.env.AUTH_USERNAME?.trim();
    const password = process.env.AUTH_PASSWORD;
    const secret = process.env.JWT_SECRET?.trim();
    if (!username || !password || !secret) {
      throw new Error('AUTH_USERNAME, AUTH_PASSWORD, and JWT_SECRET must be set');
    }

    const existing = await this.prisma.user.findUnique({ where: { username } });
    if (!existing) {
      await this.prisma.user.create({
        data: { username, passwordHash: await this.hashPassword(password) },
      });
      return;
    }

    const matches = await this.verifyPassword(password, existing.passwordHash);
    if (!matches) {
      await this.prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash: await this.hashPassword(password) },
      });
    }
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username: username.trim() } });
    if (!user || !(await this.verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException('Username or password is incorrect');
    }
    return {
      token: this.sign({ sub: user.id, username: user.username, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS }),
      username: user.username,
    };
  }

  readToken(token: string): TokenPayload {
    const [body, signature] = token.split('.');
    if (!body || !signature) {
      throw new UnauthorizedException('Sign in to open the shop');
    }
    const expected = this.signature(body);
    const given = Buffer.from(signature);
    const wanted = Buffer.from(expected);
    if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
      throw new UnauthorizedException('Sign in to open the shop');
    }
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.sub || !payload.username || payload.exp < Math.floor(Date.now() / 1000)) {
      throw new UnauthorizedException('Sign in to open the shop');
    }
    return payload;
  }

  private sign(payload: TokenPayload) {
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${body}.${this.signature(body)}`;
  }

  private signature(body: string) {
    return createHmac('sha256', process.env.JWT_SECRET ?? '').update(body).digest('base64url');
  }

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const hash = ((await scrypt(password, salt, 64)) as Buffer).toString('hex');
    return `${salt}:${hash}`;
  }

  private async verifyPassword(password: string, stored: string) {
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const given = (await scrypt(password, salt, 64)) as Buffer;
    const wanted = Buffer.from(hash, 'hex');
    return given.length === wanted.length && timingSafeEqual(given, wanted);
  }
}
