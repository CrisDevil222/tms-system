import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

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
            return { 
              id: user.id.toString(), 
              email: user.email, 
              name: user.hoTen, 
              vaiTro: user.vaiTro 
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
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        (session.user as any).vaiTro = token.vaiTro;
      }
      return session;
    }
  }
});
