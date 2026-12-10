import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import prisma from '@/lib/prisma';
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
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.vaiTro = (user as any).vaiTro;
        token.sessionToken = (user as any).sessionToken;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        (session.user as any).vaiTro = token.vaiTro;
        (session.user as any).sessionToken = token.sessionToken;
      }
      return session;
    }
  }
});
