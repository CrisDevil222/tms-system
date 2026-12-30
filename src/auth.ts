import NextAuth from 'next-auth';
import { headers } from 'next/headers';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import prisma from '@/lib/prisma';
import { extractClientIp } from '@/lib/accessMonitor';
import {
  getMaxConcurrentSessions,
  registerSessionToken,
  removeSessionToken,
} from '@/lib/sessionTokens';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export const { auth, signIn, signOut, handlers: { GET, POST } } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        
        try {
          const user = await prisma.user.findUnique({ 
            where: { email: credentials.email as string },
            include: { vaiTroRef: { select: { laHeThong: true, tenVaiTro: true } } },
          });
          
          const logAuthEvent = async (
            eventType: 'login' | 'login_failed',
            payload: { userId?: number | null; email: string; name?: string | null }
          ) => {
            try {
              const reqHeaders = await headers();
              const ipAddress = extractClientIp(reqHeaders);
              const userAgent = reqHeaders.get('user-agent')?.slice(0, 300) ?? null;
              void prisma.accessLog
                .create({
                  data: {
                    userId: payload.userId ?? null,
                    userEmail: payload.email.slice(0, 120),
                    userName: payload.name ?? null,
                    ipAddress,
                    path: '/login',
                    userAgent,
                    method: 'POST',
                    eventType,
                  },
                })
                .catch(() => {});
            } catch {
              // Non-priority: ignore logging failures during auth
            }
          };

          if (!user || user.trangThai === 'khoa') {
            await logAuthEvent('login_failed', {
              userId: user?.id ?? null,
              email: String(credentials.email),
              name: user ? `${user.hoTen} (đã khóa)` : 'Khách / Email không tồn tại',
            });
            return null;
          }
          
          const passwordsMatch = await bcrypt.compare(
            credentials.password as string, 
            user.matKhauHash
          );
          
          if (passwordsMatch) {
            const sessionToken = crypto.randomUUID();
            const maxSessions = getMaxConcurrentSessions(user);
            const nextActiveSessionToken = registerSessionToken(
              user.activeSessionToken,
              sessionToken,
              maxSessions
            );
            await prisma.user.update({
              where: { id: user.id },
              data: { activeSessionToken: nextActiveSessionToken },
            });

            await logAuthEvent('login', {
              userId: user.id,
              email: user.email,
              name: user.hoTen,
            });

            return { 
              id: user.id.toString(), 
              email: user.email, 
              name: user.hoTen, 
              vaiTro: user.vaiTro,
              sessionToken,
            };
          } else {
            await logAuthEvent('login_failed', {
              userId: user.id,
              email: user.email,
              name: `${user.hoTen} (sai mật khẩu)`,
            });
          }
        } catch (error) {
          console.error('Auth error:', error);
        }
        
        return null;
      },
    }),
  ],
  session: { strategy: 'jwt' },
  trustHost: true,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.vaiTro = (user as any).vaiTro;
        token.sessionToken = (user as any).sessionToken;
        return token;
      }

      if (trigger === 'update' && token.id) {
        try {
          const userId = parseInt(token.id as string, 10);
          if (!Number.isNaN(userId)) {
            const dbUser = await prisma.user.findUnique({
              where: { id: userId },
              select: { email: true, hoTen: true, vaiTro: true },
            });
            if (dbUser) {
              token.email = dbUser.email;
              token.name = dbUser.hoTen;
              token.vaiTro = dbUser.vaiTro;
            }
          }
        } catch (err) {
          console.error('JWT refresh error:', err);
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        if (token.email) session.user.email = token.email as string;
        if (token.name) session.user.name = token.name as string;
        (session.user as any).vaiTro = token.vaiTro;
        (session.user as any).sessionToken = token.sessionToken;
      }
      return session;
    }
  },
  events: {
    async signOut(message) {
      if (!('token' in message) || !message.token) return;
      const userIdStr = message.token.id as string | undefined;
      const tokenToRemove = message.token.sessionToken as string | undefined;
      if (!userIdStr || !tokenToRemove) return;

      const userId = parseInt(userIdStr, 10);
      if (Number.isNaN(userId)) return;

      try {
        const dbUser = await prisma.user.findUnique({
          where: { id: userId },
          select: { activeSessionToken: true },
        });
        if (!dbUser?.activeSessionToken) return;

        const nextRaw = removeSessionToken(dbUser.activeSessionToken, tokenToRemove);
        if (nextRaw !== dbUser.activeSessionToken) {
          await prisma.user.update({
            where: { id: userId },
            data: { activeSessionToken: nextRaw },
          });
        }
      } catch (err) {
        console.error('SignOut session cleanup error:', err);
      }
    },
  },
});
