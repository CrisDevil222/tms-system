import NextAuth from 'next-auth';
import { headers } from 'next/headers';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import prisma from '@/lib/prisma';
import { extractClientIp } from '@/lib/accessMonitor';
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
            where: { email: credentials.email as string } 
          });
          
          if (!user || user.trangThai === 'khoa') return null;
          
          const passwordsMatch = await bcrypt.compare(
            credentials.password as string, 
            user.matKhauHash
          );
          
          if (passwordsMatch) {
            const sessionToken = crypto.randomUUID();
            await prisma.user.update({
              where: { id: user.id },
              data: { activeSessionToken: sessionToken },
            });

            // Non-priority login access log (never blocks authentication)
            try {
              const reqHeaders = await headers();
              const ipAddress = extractClientIp(reqHeaders);
              const userAgent = reqHeaders.get('user-agent')?.slice(0, 300) ?? null;
              void prisma.accessLog
                .create({
                  data: {
                    userId: user.id,
                    userEmail: user.email,
                    userName: user.hoTen,
                    ipAddress,
                    path: '/login',
                    userAgent,
                    method: 'POST',
                    eventType: 'login',
                  },
                })
                .catch(() => {});
            } catch {
              // Ignore header/logging failures during auth
            }

            return { 
              id: user.id.toString(), 
              email: user.email, 
              name: user.hoTen, 
              vaiTro: user.vaiTro,
              sessionToken,
            };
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
  }
});
