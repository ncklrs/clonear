import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Credentials from 'next-auth/providers/credentials';

// Demo users for credentials authentication (avoiding Edge runtime issues with SQLite)
const DEMO_USERS = [
  { id: 'user-1', name: 'Alex Chen', email: 'alex@example.com' },
  { id: 'user-2', name: 'Sarah Miller', email: 'sarah@example.com' },
  { id: 'user-3', name: 'James Wilson', email: 'james@example.com' },
];

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
    }),
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // Use hardcoded demo users to avoid Edge runtime issues with SQLite
        const user = DEMO_USERS.find(u => u.email === credentials.email);

        if (!user) {
          return null;
        }

        // For demo purposes, accept any password for existing users
        return {
          id: user.id,
          name: user.name,
          email: user.email,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
});
