import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { hashPassword, hashToken, verifyPassword } from './credentials.js';
import { PrismaService } from './prisma.service.js';

const publicUserFields = { id: true, email: true, createdAt: true } as const;
type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserFields }>;
const sessionDurationMs = 24 * 60 * 60 * 1000;
const fallbackHash = `${'0'.repeat(32)}:${'0'.repeat(128)}`;

function readCredentials(body: unknown) {
  const input = body as { email?: unknown; password?: unknown } | null | undefined;
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new BadRequestException('Enter a valid email address.');
  }

  const password = input?.password;
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new BadRequestException('Password must have between 8 and 128 characters.');
  }
  return { email, password };
}

function readTokenHash(authorization?: string): string {
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(authorization ?? '')?.[1];
  if (!token) throw new UnauthorizedException('A valid bearer token is required.');
  return hashToken(token);
}

function newSession() {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + sessionDurationMs);
  return { token, expiresAt, tokenHash: hashToken(token) };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(body: unknown) {
    const { email, password } = readCredentials(body);
    const passwordHash = await hashPassword(password);
    const { token, tokenHash, expiresAt } = newSession();
    try {
      const user = await this.prisma.user.create({
        data: { email, passwordHash, sessions: { create: { tokenHash, expiresAt } } },
        select: publicUserFields,
      });
      return { user, token, expiresAt };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  async login(body: unknown) {
    const { email, password } = readCredentials(body);
    const account = await this.prisma.user.findUnique({
      where: { email },
      select: { ...publicUserFields, passwordHash: true },
    });
    const valid = await verifyPassword(password, account?.passwordHash ?? fallbackHash);
    if (!account || !valid) throw new UnauthorizedException('Invalid email or password.');

    const { token, tokenHash, expiresAt } = newSession();
    const user: PublicUser = { id: account.id, email: account.email, createdAt: account.createdAt };
    await this.prisma.session.create({ data: { userId: user.id, tokenHash, expiresAt } });
    return { user, token, expiresAt };
  }

  async me(authorization?: string) {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: readTokenHash(authorization) },
      select: { expiresAt: true, user: { select: publicUserFields } },
    });
    if (!session || session.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Session is invalid or expired.');
    }
    return session.user;
  }

  async logout(authorization?: string) {
    await this.prisma.session.deleteMany({ where: { tokenHash: readTokenHash(authorization) } });
  }
}
